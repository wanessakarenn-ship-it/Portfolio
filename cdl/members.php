<?php
declare(strict_types=1);
if(!function_exists('db')){http_response_code(404);exit;}
function cdl_text(array $data,string $key,int $limit=120,bool $required=true):string{
    $v=$data[$key]??'';
    if(!is_string($v)||preg_match('/[\x00-\x1f\x7f<>]/u',$v)||strlen($v)>$limit||($required&&trim($v)==='')) issue('Confira os campos indicados.');
    return trim($v);
}
function cdl_email(array $d):string {
    $value=strtolower(cdl_text($d,'email',254));
    if(!filter_var($value,FILTER_VALIDATE_EMAIL))issue('Confira o seu e-mail.');
    return $value;
}
function cdl_password(array $d):string{
    $v=$d['password']??'';
    if(!is_string($v)||!preg_match('/^.{12,128}$/usD',$v)||!trim($v))issue('Use uma senha de 12 a 128 caracteres.');
    return hash('sha256',$v);
}
function cdl_in_tx(callable $callback):array{
    db()->beginTransaction();
    try{$data=$callback();db()->commit();return $data;}
    catch(Throwable $ex){if(db()->inTransaction())db()->rollBack();throw $ex;}
}
function cdl_mail_action(string $email,string $type,?int $org=null,?string $project=null):array{
    $response=['message'=>'Se o endereço puder receber esta solicitação, o link chegará por e-mail. Verifique também a pasta de spam.'];
    $exists=cdl_one('SELECT id FROM cdl_members WHERE email=?',[$email]);
    if(($type==='create'&&$exists)||($type==='reset'&&!$exists))return $response;
    require_once __DIR__.'/member-mail.php';
    $code=bin2hex(random_bytes(32));
    $subject=['create'=>'Complete seu cadastro','reset'=>'Redefina sua senha','invite'=>'Convite para um projeto'][$type];
    $hint=['create'=>'Confirme seu e-mail e crie uma senha. Seus testes e preferências de comunicação continuarão como estão.',
      'reset'=>'Escolha uma nova senha. Ao salvá-la, todas as sessões da conta serão encerradas.',
      'invite'=>'Acesse a área de membros com o e-mail que recebeu este convite. A autorização final permanece no projeto.'][$type];
    $url=html_escape(config('base_url').'/membros/#'.$type.'='.$code);
    $html='<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width"><body style="background:#100e17;color:#ede7df;font:16px/1.6 Arial;padding:6%"><div style="max-width:550px;margin:auto"><p style="color:#d9b999">CREATIVE DIGITAL LAB</p><h1 style="font:35px Georgia">'.$subject.'</h1><p>'.$hint.'</p><p style="margin:32px 0"><a href="'.$url.'" style="display:inline-block;border-radius:22px;padding:13px 20px;color:#100e17;background:#ede7df;text-decoration:none">'.$subject.'</a></p><p>Este link vale por 30 minutos e só pode ser usado uma vez. Se você não fez o pedido, ignore esta mensagem.</p></div></body></html>';
    // Serialize the cooldown check and reservation. Never hold a SQL lock during delivery.
    [$id]=cdl_in_tx(function()use($email,$type,$org,$project,$code):array{
        $key=hash_hmac('sha256','mail-reserve|'.$email,config('secret'));
        cdl_q('INSERT INTO cdl_limits(bucket,hits,expires_at) VALUES(?,1,DATE_ADD(NOW(),INTERVAL 2 MINUTE))
               ON DUPLICATE KEY UPDATE expires_at=VALUES(expires_at)',[$key]);
        if(cdl_one('SELECT id FROM cdl_challenges WHERE email=? AND purpose=? AND org_id <=> ? AND project <=> ? AND created_at>DATE_SUB(NOW(),INTERVAL 60 SECOND) AND consumed_at IS NULL',[$email,$type,$org,$project]))return [null];
        cdl_q('INSERT INTO cdl_challenges(digest,email,purpose,org_id,project,expires_at) VALUES(?,?,?,?,?,DATE_ADD(NOW(),INTERVAL 30 MINUTE))',[hash('sha256',$code),$email,$type,$org,$project]);
        return [db()->lastInsertId()];
    });
    if($id===null)return $response;
    // Keep the link valid if the server disconnected after reading the message.
    if(cdl_member_delivery($email,$subject,$html)===false){
        cdl_q('DELETE FROM cdl_challenges WHERE id=?',[$id]);
        // A public delivery failure must not disclose whether this account exists.
        error_log('CDL: envio de membros não aceito.');
        if($type==='invite'||cdl_stage())issue('Não foi possível processar o e-mail. Tente novamente mais tarde.',503);
    }
    return $response;
}
function cdl_revoke(int $id):void{
    cdl_q('UPDATE cdl_sessions SET revoked_at=NOW() WHERE member_id=? AND revoked_at IS NULL',[$id]);
}
function cdl_clear():void{
    cdl_cookie('SESSION','');cdl_cookie('CSRF','');
    if(session_status()===PHP_SESSION_ACTIVE){$_SESSION=[];session_destroy();}
}
function cdl_claim(array $d):array{
    $purpose=cdl_text($d,'purpose',10);
    $token=cdl_text($d,'token',64);
    if(!in_array($purpose,['create','reset','invite'],true)||!preg_match('/^[a-f0-9]{64}$/D',$token))issue('Link inválido.');
    $out=cdl_in_tx(function()use($d,$purpose,$token){
        $t=cdl_one('SELECT * FROM cdl_challenges WHERE digest=? AND purpose=? AND consumed_at IS NULL AND expires_at>NOW() FOR UPDATE',[hash('sha256',$token),$purpose]);
        if(!$t)issue('Este link expirou ou já foi usado. Solicite outro.',410);
        $email=$t['email'];
        if($purpose==='invite'){
            $m=cdl_need();
            if(!hash_equals($email,$m['email']))issue('Entre com o e-mail convidado.',403);
            cdl_q("INSERT INTO cdl_access(member_id,project,org_id) VALUES(?,?,?) ON DUPLICATE KEY UPDATE id=id",[$m['id'],$t['project'],$t['org_id']]);
            cdl_q('UPDATE cdl_challenges SET consumed_at=NOW() WHERE id=?',[$t['id']]);
            audit('invite.accept','access:'.$m['id'],'Aceite pelo membro');
            return ['message'=>'Convite aceito. Confira a situação do acesso no projeto.'];
        }
        $hash=password_hash(cdl_password($d),PASSWORD_DEFAULT);
        $m=cdl_one('SELECT id FROM cdl_members WHERE email=? FOR UPDATE',[$email]);
        if($purpose==='create'){
            if($m)issue('Use a opção Entrar para continuar.',409);
            cdl_q('INSERT INTO cdl_members(name,email,password_hash) VALUES(?,?,?)',[cdl_text($d,'name'),$email,$hash]);
        }else{
            if(!$m)issue('Solicitação indisponível.',410);
            cdl_q('UPDATE cdl_members SET password_hash=? WHERE id=?',[$hash,$m['id']]);
            cdl_revoke((int)$m['id']);
            cdl_q('DELETE g FROM cdl_product_grants g JOIN cdl_access a ON g.access_id=a.id WHERE a.member_id=?',[$m['id']]);
        }
        cdl_q("UPDATE cdl_challenges SET consumed_at=NOW() WHERE email=? AND purpose IN ('create','reset') AND consumed_at IS NULL",[$email]);
        return ['message'=>($purpose==='reset'?'Senha atualizada.':'Cadastro confirmado.').' Entre com seu e-mail e senha.'];
    });
    if($purpose!=='invite')cdl_clear();
    return $out;
}
function cdl_access(int $id):array{
    return cdl_q("SELECT a.id,a.org_id,a.project,a.status,a.profile,g.mode,UNIX_TIMESTAMP(g.expires_at) AS renewal,o.name AS organization,p.name,UNIX_TIMESTAMP(a.starts_at) AS starts,UNIX_TIMESTAMP(a.expires_at) AS expires,
      IF(a.subject_ref IS NOT NULL AND a.proof IS NOT NULL AND (a.project='mos' OR g.expires_at>NOW()),1,0) AS linked
      FROM cdl_access a LEFT JOIN cdl_product_grants g ON g.access_id=a.id JOIN cdl_organizations o ON a.org_id=o.id JOIN cdl_projects p ON a.project=p.code WHERE a.member_id=? ORDER BY o.name,p.name",[$id])->fetchAll();
}
function cdl_members(string $action,array $d):array{
    if(in_array($action,['create','reset'],true)){
        if(!empty($d['website']))issue('Solicitação inválida.');
        return cdl_mail_action(cdl_email($d),$action);
    }
    if($action==='finish')return cdl_claim($d);
    if($action==='login'){
        $email=cdl_email($d);
        $user=cdl_one("SELECT id,password_hash FROM cdl_members WHERE email=? AND status='active'",[$email]);
        $pw=cdl_password($d);
        if(!password_verify($pw,$user['password_hash']??'$2y$12$7EqJtq98hPqEX7fNZaFWoOEuvh2xJjW6kSTq9ixs36qdlyCwzLz1u')||!$user)issue('Confira o e-mail, a senha e a confirmação da conta.',401);
        $cookie=bin2hex(random_bytes(32));
        cdl_in_tx(function()use($user,$cookie){
            $fresh=cdl_one("SELECT password_hash FROM cdl_members WHERE id=? AND status='active' FOR UPDATE",[$user['id']]);
            if(!$fresh||!hash_equals($user['password_hash'],$fresh['password_hash']))issue('Entre novamente.',401);
            if(cdl_session_id())cdl_q('UPDATE cdl_sessions SET revoked_at=NOW() WHERE id=?',[cdl_session_id()]);
            $dev=preg_match('/Android|Mobile|iPhone/i',$_SERVER['HTTP_USER_AGENT']??'')?'Celular ou tablet':'Computador';
            cdl_q('INSERT INTO cdl_sessions(member_id,digest,device,expires_at) VALUES(?,?,?,DATE_ADD(NOW(),INTERVAL 12 HOUR))',[$user['id'],hash('sha256',$cookie),$dev]);
            return [];
        });
        cdl_clear();cdl_cookie('SESSION',$cookie);
        return ['ok'=>true];
    }
    $m=cdl_need();$id=(int)$m['id'];
    if(str_starts_with($action,'sso.')){
        require_once __DIR__.'/federation.php';
        return cdl_federation($action,$m,$d);
    }
    switch($action){
        case 'trial.attribution':
            require_once __DIR__.'/news.php';
            news_trial_attribution($id,$d);
            return ['ok'=>true];
        case 'dashboard':
            return ['access'=>cdl_access($id),'sessions'=>cdl_q('SELECT id,device,UNIX_TIMESTAMP(created_at) AS started,UNIX_TIMESTAMP(expires_at) AS expires,id=? AS current FROM cdl_sessions WHERE member_id=? AND revoked_at IS NULL AND expires_at>NOW() ORDER BY created_at DESC',[cdl_session_id(),$id])->fetchAll(),
            'deletion'=>(bool)cdl_one("SELECT id FROM cdl_privacy_requests WHERE member_id=? AND status='pending'",[$id])];
        case 'profile':
            cdl_q('UPDATE cdl_members SET name=? WHERE id=?',[cdl_text($d,'name'),$id]);return ['message'=>'Nome atualizado.'];
        case 'export':
            return ['profile'=>$m,'projects'=>cdl_access($id),'requests'=>cdl_q('SELECT status,created_at,updated_at FROM cdl_privacy_requests WHERE member_id=?',[$id])->fetchAll()];
        case 'privacy':
            $usr=cdl_one('SELECT password_hash FROM cdl_members WHERE id=?',[$id]);
            if(!password_verify(cdl_password($d),$usr['password_hash']))issue('Confira sua senha.',403);
            if(($d['cancel']??false)===true){
                cdl_q("UPDATE cdl_privacy_requests SET status='cancelled' WHERE member_id=? AND status='pending'",[$id]);
                return ['message'=>'Solicitação cancelada.'];
            }
            if(!cdl_one("SELECT id FROM cdl_privacy_requests WHERE member_id=? AND status='pending'",[$id]))cdl_q('INSERT INTO cdl_privacy_requests(member_id) VALUES(?)',[$id]);
            return ['message'=>'Pedido de exclusão registrado. A administração fará a conferência.'];
        case 'request':
            $p=cdl_text($d,'project',12);
            if(!in_array($p,['mos','cda','lead'],true))issue('Projeto inválido.');
            cdl_q('INSERT INTO cdl_access(member_id,project,org_id) VALUES(?,?,1) ON DUPLICATE KEY UPDATE id=id',[$id,$p]);
            return ['message'=>'Consulte o andamento em Meus projetos.'];
        case 'revoke':
            cdl_q('UPDATE cdl_sessions SET revoked_at=NOW() WHERE member_id=? AND id=? AND id<>?',[$id,(int)($d['id']??0),cdl_session_id()]);
            return ['ok'=>true];
        case 'logout':
            cdl_revoke($id);cdl_clear();return ['ok'=>true];
    }
    need_admin('members');
    if($action==='admin.list'){
        $needle='%'.cdl_text($d,'search',100,false).'%';
        $page=max(0,min((int)($d['page']??0),10000));$offset=$page*30;
        $rows=cdl_q("SELECT id,name,email,role,status,created_at FROM cdl_members WHERE email LIKE ? OR name LIKE ? ORDER BY id DESC LIMIT 31 OFFSET $offset",[$needle,$needle])->fetchAll();
        $more=count($rows)>30;$rows=array_slice($rows,0,30);
        foreach($rows as &$r)$r['access']=cdl_access($r['id']);
        return ['rows'=>$rows,'more'=>$more,
          'invites'=>cdl_q("SELECT email,project,expires_at FROM cdl_challenges WHERE purpose='invite' AND consumed_at IS NULL AND expires_at>NOW() ORDER BY id DESC LIMIT 50")->fetchAll(),
          'deletions'=>cdl_q("SELECT r.id,m.email,r.created_at FROM cdl_privacy_requests r JOIN cdl_members m ON m.id=r.member_id WHERE r.status='pending' ORDER BY r.created_at LIMIT 100")->fetchAll()];
    }
    $reason=cdl_text($d,'reason',500);
    if($action==='admin.invite'){
        $p=cdl_text($d,'project',12);
        if(!in_array($p,['mos','lead','cda'],true))issue('Escolha um projeto.');
        $org=cdl_text($d,'org',150);
        cdl_q('INSERT INTO cdl_organizations(name) VALUES (?) ON DUPLICATE KEY UPDATE id=id',[$org]);
        $orgid=(int)cdl_one('SELECT id FROM cdl_organizations WHERE name=?',[$org])['id'];
        $reply=cdl_mail_action(cdl_email($d),'invite',$orgid,$p);
        audit('invite.request',"$orgid/$p",$reason);return $reply;
    }
    return cdl_in_tx(function()use($action,$d,$m,$reason){
        $target=(int)($d['id']??0);
        if($action==='admin.erase'){
            $r=cdl_one("SELECT m.id,m.role,m.email FROM cdl_privacy_requests r JOIN cdl_members m ON m.id=r.member_id WHERE r.id=? AND r.status='pending' FOR UPDATE",[$target]);
            if(!$r||$m['role']!=='owner'||$r['role']!=='member'||($d['confirm']??false)!==true)issue('Necessária conferência da titular.',403);
            cdl_q('UPDATE subscribers SET member_id=NULL,generation=generation+1 WHERE member_id=?',[$r['id']]);
            cdl_q('DELETE FROM cdl_challenges WHERE email=?',[$r['email']]);
            cdl_q('DELETE FROM cdl_members WHERE id=?',[$r['id']]);
            audit('member.erase','request:'.$target,$reason);return ['message'=>'Conta central excluída. As inscrições e os produtos são independentes.'];
        }
        $status=cdl_text($d,'status',16);
        if($action==='admin.access'&&in_array($status,['active','suspended','revoked'],true)){
            $r=cdl_one('SELECT a.member_id,m.role FROM cdl_access a JOIN cdl_members m ON m.id=a.member_id WHERE a.id=? FOR UPDATE',[$target]);
            if(!$r||$r['role']==='owner'||$r['member_id']===$m['id']||($m['role']!=='owner'&&$r['role']!=='member'))issue('Operação não permitida.',403);
            if($status!=='active')cdl_q('DELETE FROM cdl_product_grants WHERE access_id=?',[$target]);
            cdl_q("UPDATE cdl_access SET status=?,proof=IF(?='revoked',NULL,proof),subject_ref=IF(?='revoked',NULL,subject_ref) WHERE id=?",[$status,$status,$status,$target]);
        }elseif($action==='admin.role'&&$m['role']==='owner'&&in_array($status,['admin','editor','member'],true)){
            $r=cdl_one("SELECT id FROM cdl_members WHERE id=? AND role<>'owner' FOR UPDATE",[$target]);
            if(!$r)issue('Conta não encontrada.',404);
            cdl_q('UPDATE cdl_members SET role=? WHERE id=?',[$status,$target]);cdl_revoke($target);
        }elseif($action==='admin.status'&&in_array($status,['active','suspended'],true)){
            $r=cdl_one("SELECT id,role FROM cdl_members WHERE id=? AND role<>'owner' FOR UPDATE",[$target]);
            if(!$r||$target===$m['id']||($m['role']!=='owner'&&$r['role']!=='member'))issue('Operação não permitida.',403);
            if($status==='suspended')cdl_q('DELETE g FROM cdl_product_grants g JOIN cdl_access a ON g.access_id=a.id WHERE a.member_id=?',[$target]);
            cdl_q('UPDATE cdl_members SET status=? WHERE id=?',[$status,$target]);cdl_revoke($target);
        }else issue('Operação inválida.',403);
        audit($action.'.'.$status,(string)$target,$reason);
        return ['message'=>'Alteração registrada na área central. As permissões internas continuam sob controle do produto.'];
    });
}
