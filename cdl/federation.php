<?php
declare(strict_types=1);
if(!function_exists('cdl_need')){http_response_code(404);exit;}
require_once __DIR__.'/products.php';

function cdl_binding(array $r):string{
    return implode('|',[$r['member_id'],$r['org_id'],$r['project'],$r['id'],$r['proof'],$r['mode']]);
}
function cdl_seal(array $auth,array $row):string{
    $nonce=random_bytes(12);
    $data=openssl_encrypt(json_encode($auth,JSON_THROW_ON_ERROR),'aes-256-gcm',
        hash_hkdf('sha256',config('secret'),32,'CDL/product-grant/v1'),OPENSSL_RAW_DATA,$nonce,$tag,cdl_binding($row));
    if($data===false||strlen($tag)!==16)issue('Não foi possível concluir o vínculo.',503);
    return $nonce.$tag.$data;
}
function cdl_unseal(array $row):array{
    $in=$row['envelope'];
    $data=strlen($in)>28?openssl_decrypt(substr($in,28),'aes-256-gcm',
        hash_hkdf('sha256',config('secret'),32,'CDL/product-grant/v1'),OPENSSL_RAW_DATA,substr($in,0,12),
        substr($in,12,16),cdl_binding($row)):false;
    $auth=$data===false?null:json_decode($data,true);
    if(!$auth||$auth['project']!==$row['project']||$auth['mode']!==$row['mode']||
        !hash_equals($auth['subject'],$row['subject_ref'])||$auth['email']!==$row['email'])issue('Vincule novamente a sua conta.',403);
    return $auth;
}
function cdl_sso_intent(array $m,array $d):array{
    $p=cdl_text($d,'project',8);$mode=cdl_text($d,'mode',8);
    cdl_service($p,$mode);
    if(!cdl_one('SELECT id FROM cdl_sessions WHERE id=? AND created_at>NOW()-INTERVAL 15 MINUTE',[cdl_session_id()]))
        issue('Saia e entre novamente na área de membros para autorizar um novo vínculo.',403);
    $code=bin2hex(random_bytes(32));
    cdl_q("INSERT INTO cdl_product_intents(digest,session_id,project,expires_at) VALUES(?,?,?,NOW()+INTERVAL 10 MINUTE)",
        [hash('sha256',cdl_sid_hash().$code.$mode),cdl_session_id(),$p]);
    return ['intent'=>$code];
}
function cdl_link_account(array $m,array $d):array{
    $p=cdl_text($d,'project',8);$mode=cdl_text($d,'mode',8);$code=cdl_text($d,'intent',64);
    $persona=cdl_text($d,'persona',16,false);
    cdl_service($p,$mode);
    if(($d['confirm']??null)!==true||!preg_match('/^[a-f0-9]{64}$/D',$code))issue('Confirme a autorização de acesso.',403);
    $changed=cdl_q("DELETE FROM cdl_product_intents WHERE session_id=? AND project=? AND digest=? AND expires_at>NOW()",
        [cdl_session_id(),$p,hash('sha256',cdl_sid_hash().$code.$mode)])->rowCount();
    if(!$changed)issue('Inicie um novo vínculo na área de membros.',410);
    $auth=cdl_validate_identity(cdl_firebase($p,$mode,cdl_text($d,'refresh',8192),$m['email'],true),$persona);
    return cdl_in_tx(function()use($m,$auth,$p,$mode){
        $mid=(int)$m['id'];
        cdl_q('SELECT id FROM cdl_members WHERE id=? FOR UPDATE',[$mid]);
        if(!cdl_session_id())issue('Entre novamente.',401);
        $org=1;
        if($mode==='trial'||$p==='lead'){
            $title=$mode==='trial'?'Testes de 15 dias':'Lead · '.substr(hash_hmac('sha256',$auth['tenant_id'],config('secret')),0,16);
            cdl_q('INSERT INTO cdl_organizations(name) VALUES(?) ON DUPLICATE KEY UPDATE id=id',[$title]);
            $org=(int)cdl_one('SELECT id FROM cdl_organizations WHERE name=?',[$title])['id'];
        }
        $blocked=cdl_one("SELECT id FROM cdl_access WHERE member_id=? AND project=? AND org_id IN(1,?) AND status IN ('suspended','revoked') FOR UPDATE",[$mid,$p,$org]);
        if($blocked)issue('O acesso foi suspenso ou revogado. Procure a administração.',403);
        $match=cdl_one('SELECT id,member_id,org_id FROM cdl_access WHERE project=? AND subject_ref=? FOR UPDATE',[$p,$auth['subject']]);
        if($match&&((int)$match['member_id']!==$mid||(int)$match['org_id']!==$org))issue('Este vínculo precisa de revisão.',409);
        $r=cdl_one("SELECT id,subject_ref FROM cdl_access WHERE member_id=? AND project=? AND org_id=? FOR UPDATE",[$mid,$p,$org]);
        if($r&&$r['subject_ref']&&!hash_equals($auth['subject'],$r['subject_ref']))issue('Há outra conta neste projeto. Solicite uma revisão.',409);
        $proof=bin2hex(random_bytes(32));
        $profile=$mode==='trial'?'Teste':ucfirst(strtolower($auth['role']));
        if(!$r){
            cdl_q("INSERT INTO cdl_access(member_id,project,org_id) VALUES(?,?,?)",[$mid,$p,$org]);
            $aid=(int)db()->lastInsertId();
        }else $aid=(int)$r['id'];
        cdl_q('DELETE FROM cdl_product_grants WHERE access_id=?',[$aid]);
        cdl_q("UPDATE cdl_access SET profile=?,status='active',proof=?,subject_ref=?,starts_at=FROM_UNIXTIME(?),expires_at=FROM_UNIXTIME(?) WHERE id=?",
            [$profile,$proof,$auth['subject'],$auth['start'],$auth['end'],$aid]);
        $row=['member_id'=>$mid,'project'=>$p,'org_id'=>$org,'id'=>$aid,'proof'=>$proof,'mode'=>$mode];
        $expires=min(time()+30*86400,$auth['end']??PHP_INT_MAX);
        cdl_q('INSERT INTO cdl_product_grants(access_id,mode,envelope,expires_at) VALUES(?,?,?,FROM_UNIXTIME(?))',
            [$aid,$mode,cdl_seal($auth,$row),$expires]);
        audit('sso.link','access:'.$aid,'Autorização explícita. '.$p.' / '.$mode.' · v1');
        return ['message'=>'Conta vinculada. Abra o projeto pela sua área de membros.','org_id'=>$org];
    });
}
// Every check uses the current member and session. A browser-supplied reference is never sufficient.
function cdl_grant(string $p,int $id,bool $launch):array{
    $sid=cdl_session_id();
    if(!$sid)issue('A sessão da área de membros terminou.',401);
    $query="SELECT a.id,a.member_id,a.org_id,a.project,a.subject_ref,a.proof,m.email,g.mode,g.envelope,o.name AS organization
        FROM cdl_product_grants g JOIN cdl_access a ON a.id=g.access_id JOIN cdl_members m ON m.id=a.member_id
        JOIN cdl_organizations o ON o.id=a.org_id JOIN cdl_sessions s ON s.member_id=m.id ".
        ($launch?' JOIN cdl_product_sessions l ON l.session_id=s.id AND l.access_id=a.id ':' ').
        "WHERE s.id=? AND a.project=? AND a.status='active' AND m.status='active' AND g.expires_at>NOW()
        AND s.expires_at>NOW() AND s.revoked_at IS NULL AND a.subject_ref IS NOT NULL AND a.proof IS NOT NULL
        AND (a.expires_at IS NULL OR a.expires_at>NOW()) AND ".($launch?'l.id':'a.id').'=?';
    return cdl_one($query,[$sid,$p,$id])??issue('Acesso encerrado ou indisponível. Volte à área de membros.',403);
}
function cdl_live_grant(string $p,int $id,bool $launch,bool $force=false):array{
    $row=cdl_grant($p,$id,$launch);
    $auth=cdl_unseal($row);
    if($force||$auth['expires']<=time()+90||$auth['checked']<time()-300){
        // Serialize refreshes so a late response cannot restore a removed authorization.
        $key='cdl-sso-'.$row['id'];
        if(!(int)cdl_q('SELECT GET_LOCK(?,10)',[$key])->fetchColumn())issue('Tente novamente.',503);
        try{
            $row=cdl_grant($p,$id,$launch);$auth=cdl_unseal($row);
            if($force||$auth['expires']<=time()+90||$auth['checked']<time()-300){
                try{
                    $new=cdl_validate_identity(cdl_firebase($p,$row['mode'],$auth['refresh'],$row['email'],false),$auth['persona']);
                    if(!hash_equals($auth['subject'],$new['subject'])||$auth['role']!==$new['role']||
                        $new['end']!==$auth['end']||$auth['uid']!==$new['uid'])issue('O perfil mudou. Vincule novamente.',403);
                }catch(CdlError $e){
                    if($e->getCode()===403)cdl_q('DELETE g FROM cdl_product_grants g JOIN cdl_access a ON a.id=g.access_id WHERE a.id=? AND a.proof=?',[$row['id'],$row['proof']]);
                    throw $e;
                }
                $auth=$new;
                cdl_q('UPDATE cdl_product_grants g JOIN cdl_access a ON a.id=g.access_id SET g.envelope=? WHERE g.access_id=? AND a.proof=?',
                    [cdl_seal($auth,$row),$row['id'],$row['proof']]);
                if(cdl_grant($p,$id,$launch)['proof']!==$row['proof'])issue('O vínculo mudou. Abra o projeto novamente.',403);
            }
        }finally{cdl_q('SELECT RELEASE_LOCK(?)',[$key]);}
    }
    return [$row,$auth];
}
function cdl_public_profile(array $row,array $auth):array{
    return ['organization'=>$row['organization']]+array_intersect_key($auth,array_flip(['uid','email','tenant_id','role','persona','mode','project']));
}
function cdl_federation(string $action,array $m,array $d):array{
    if(config('sso_enabled')===false)issue('Use o acesso direto do produto.',503);
    if($action==='sso.intent')return cdl_sso_intent($m,$d);
    if($action==='sso.link')return cdl_link_account($m,$d);
    $p=cdl_text($d,'project',8);$id=(int)($d['id']??0);
    if(!in_array($p,['cda','lead'],true)||$id<1)issue('Selecione o acesso.');
    if($action==='sso.unlink'){
        if(($d['confirm']??null)!==true)issue('Confirme a desvinculação.');
        return cdl_in_tx(function()use($id,$p,$m){
            $r=cdl_one('SELECT id FROM cdl_access WHERE id=? AND project=? AND member_id=? FOR UPDATE',[$id,$p,$m['id']]);
            if(!$r)issue('Acesso indisponível.',403);
            cdl_q('DELETE FROM cdl_product_grants WHERE access_id=?',[$id]);
            cdl_q('UPDATE cdl_access SET proof=NULL WHERE id=?',[$id]);
            audit('sso.unlink','access:'.$id,'Vínculo encerrado pelo membro.');
            return ['message'=>'Acesso unificado desativado. A conta original foi preservada.'];
        });
    }
    if($action==='sso.open'){
        [$row,$auth]=cdl_live_grant($p,$id,false,true);
        return cdl_in_tx(function()use($row,$auth,$p,$id){
            cdl_q('SELECT id FROM cdl_access WHERE id=? FOR UPDATE',[$id]);
            if(cdl_grant($p,$id,false)['proof']!==$row['proof'])issue('O vínculo mudou. Abra o projeto novamente.',403);
            $sid=cdl_session_id();
            cdl_q('INSERT INTO cdl_product_sessions(session_id,access_id) VALUES(?,?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)',[$sid,$id]);
            $launch=(int)db()->lastInsertId();
            return ['id'=>$launch]+cdl_public_profile($row,$auth);
        });
    }
    if($action==='sso.identity'){
        $row=cdl_grant($p,$id,true);
        return cdl_public_profile($row,cdl_unseal($row));
    }
    if($action==='sso.close'){
        cdl_q('DELETE l FROM cdl_product_sessions l JOIN cdl_access a ON a.id=l.access_id WHERE l.id=? AND l.session_id=? AND a.project=?',[$id,cdl_session_id(),$p]);
        return ['ok'=>true];
    }
    issue('Ação inválida.');
}
