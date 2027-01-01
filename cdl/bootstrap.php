<?php
declare(strict_types=1);
final class CdlError extends RuntimeException {}
function issue(string $msg,int $status=422):never {throw new CdlError($msg,$status);}
function html_escape(string $s):string {return htmlspecialchars($s, ENT_QUOTES|ENT_SUBSTITUTE, 'UTF-8');}
function config(string $key):mixed {
    static $cfg;
    if (!isset($cfg)) {
        $root=realpath($_SERVER['DOCUMENT_ROOT']??'')?:dirname(__DIR__);
        $file=dirname($root).'/.cdl-private/config.php';
        if(!is_file($file))$file=dirname(__DIR__,2).'/.cdl-private/config.php';
        if (in_array(PHP_SAPI,['cli','cli-server'],true) && getenv('CDL_CONFIG')) $file=getenv('CDL_CONFIG');
        $cfg=is_file($file) && !is_link($file) ? require $file : [];
    }
    return $cfg[$key]??null;
}
function cdl_stage():bool {return config('mode')==='stage';}
function db():PDO {
    static $conn;
    if (!$conn) {
        if (!in_array(config('mode'),['live','stage'],true) || strlen((string)config('secret'))<32) issue('A área está em configuração.',503);
        $connection=new PDO(config('dsn'),config('user'),config('password'),[
          PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,
          PDO::ATTR_EMULATE_PREPARES=>false,PDO::MYSQL_ATTR_MULTI_STATEMENTS=>false]);
        $connection->exec("SET time_zone = '+00:00'");
        if(config('setup')==='cdl_principal-v1'){
            try{$connection->query('SELECT s.id FROM subscribers s, cdl_members m, cdl_privacy_requests r, admin_audit_logs a, cdl_product_grants g, cdl_product_sessions l, cdl_product_intents i LIMIT 0');}
            catch(PDOException $e){
                if($e->getCode()!=='42S02')throw $e;
                require_once __DIR__.'/schema.php';
                cdl_schema($connection);
            }
        }
        $conn=$connection;
    }
    return $conn;
}
function cdl_q(string $sql,array $args=[]):PDOStatement {
    $q=db()->prepare($sql); $q->execute($args); return $q;
}
function cdl_one(string $sql,array $args=[]):?array {return cdl_q($sql,$args)->fetch()?:null;}
function cdl_cookie(string $key,?string $value=null):string {
    $secure=!(cdl_stage() && PHP_SAPI==='cli-server' && str_starts_with((string)config('base_url'),'http://127.0.0.1:'));
    $n=($secure?'__Host-':'').'CDL_'.$key;
    if ($value!==null) {
        setcookie($n,$value,['httponly'=>true,'secure'=>$secure,'path'=>'/','samesite'=>'Lax','expires'=>$value===''?1:0]);
        $_COOKIE[$n]=$value;
    }
    return (string)($_COOKIE[$n]??'');
}
function cdl_sid_hash():string {return hash('sha256',cdl_cookie('SESSION'));}
function cdl_csrf():string {
    $v=cdl_cookie('CSRF');
    if (!preg_match('/^[a-f0-9]{64}$/D',$v)) $v=cdl_cookie('CSRF',bin2hex(random_bytes(32)));
    return hash_hmac('sha256',$v.cdl_sid_hash(),config('secret'));
}
function cdl_csrf_valid(string $csrf):bool {return cdl_cookie('CSRF')!=='' && hash_equals(cdl_csrf(),$csrf);}
function cdl_current():?array {
    if (!cdl_cookie('SESSION')) return null;
    return cdl_one("SELECT m.id,m.name,m.email,m.role,s.id AS sid FROM cdl_sessions s JOIN cdl_members m ON m.id=s.member_id
      WHERE s.digest=? AND s.revoked_at IS NULL AND s.expires_at>NOW() AND m.status='active'",[cdl_sid_hash()]);
}
function cdl_session_id():int {return (int)(cdl_current()['sid']??0);}
function member():?array {$m=cdl_current(); if ($m) unset($m['sid']); return $m;}
function cdl_need():array {return member()??issue('Entre novamente para continuar.',401);}
function cdl_can(string $scope):bool {
    $role=member()['role']??'';
    return in_array($role,['owner','admin'],true)||($scope==='news' && $role==='editor');
}
function need_admin(string $scope):array { $m=cdl_need(); if (!cdl_can($scope)) issue('Acesso restrito.',403); return $m; }
function audit(string $action,string $target,string $reason):void {
    cdl_q("INSERT INTO admin_audit_logs(actor_id,action,target,reason) VALUES(?,?,?,?)",[member()['id']??null,$action,$target,$reason]);
}
function cdl_limit(string $tag,int $limit,int $interval=900):void {
    $key=hash_hmac('sha256',$tag.'|'.intdiv(time(),$interval),config('secret'));
    cdl_q('INSERT INTO cdl_limits(bucket,hits,expires_at) VALUES(?,1,FROM_UNIXTIME(?)) ON DUPLICATE KEY UPDATE hits=hits+1',[$key,time()+$interval]);
    if ((int)cdl_one('SELECT hits FROM cdl_limits WHERE bucket=?',[$key])['hits']>$limit) issue('Aguarde antes de tentar novamente.',429);
}
function send_cdl(string $to,string $subject,string $html):bool {
    if (!filter_var($to,FILTER_VALIDATE_EMAIL)||preg_match('/[\r\n]/',$to.$subject)) return false;
    if (cdl_stage()) {
        $dir=config('capture');
        if (!is_dir($dir)||!preg_match('/@(?:[a-z0-9.-]+\.test|example\.(?:com|net|org))$/iD',$to))return false;
        return file_put_contents($dir.'/'.bin2hex(random_bytes(14)).'.json',json_encode(compact('to','subject','html'),JSON_THROW_ON_ERROR),LOCK_EX)!==false;
    }
    if (config('mode')!=='live' || config('mail')!==true || !function_exists('mail')) return false;
    return @mail($to,'=?UTF-8?B?'.base64_encode($subject).'?=',chunk_split(base64_encode($html)),[
      'From'=>'Creative Digital Lab <acesso@creativedigitallab.com.br>', 'MIME-Version'=>'1.0',
      'Content-Type'=>'text/html; charset=UTF-8','Content-Transfer-Encoding'=>'base64']);
}
function cdl_bind_mos(string $subject,string $version,?int $expiresAt,?int $startedAt=null):void {
    $m=cdl_need();
    if($subject!=='owner'&&!preg_match('/^[a-f0-9]{16}$/D',$subject)) issue('Identidade inválida.',403);
    $proof=hash('sha256',$version);
    $end=$expiresAt!==null?gmdate('Y-m-d H:i:s',$expiresAt):null;
    db()->beginTransaction();
    try{
        $row=cdl_one("SELECT * FROM cdl_access WHERE project='mos' AND org_id=1 AND (member_id=? OR subject_ref=?) FOR UPDATE",[$m['id'],$subject]);
        if($row&&((int)$row['member_id']!==(int)$m['id']||($row['subject_ref']!==null&&$row['subject_ref']!==$subject)||in_array($row['status'],['revoked','suspended'],true))) issue('Vínculo indisponível. Consulte a administração.',409);
        $profile=$subject==='owner'?'Titular':($end?'Teste':'Pessoal');
        if($row) cdl_q("UPDATE cdl_access SET status='active',subject_ref=?,proof=?,expires_at=?,profile=? WHERE id=?",[$subject,$proof,$end,$profile,$row['id']]);
        else cdl_q("INSERT INTO cdl_access(member_id,org_id,project,subject_ref,proof,expires_at,profile,status) VALUES(?,1,'mos',?,?,?,?,'active')",[$m['id'],$subject,$proof,$end,$profile]);
        cdl_q("UPDATE cdl_access SET starts_at=FROM_UNIXTIME(?) WHERE member_id=? AND project='mos' AND org_id=1",
            [$subject!=='owner' && $expiresAt && $startedAt && $expiresAt-$startedAt===360*3600 ? $startedAt : null,$m['id']]);
        if($subject==='owner' && config('owner_from_verified_mos')===true){
            $owner=cdl_one("SELECT id FROM cdl_members WHERE role='owner' LIMIT 1 FOR UPDATE");
            if(!$owner){
                cdl_q("UPDATE cdl_members SET role='owner' WHERE id=?",[$m['id']]);
                cdl_q('UPDATE cdl_sessions SET revoked_at=NOW() WHERE member_id=? AND id<>?',[$m['id'],cdl_session_id()]);
                audit('owner.verified','member:'.$m['id'],'Titular verificada em ambas as contas');
            }
        }
        audit('mos.link','member:'.$m['id'],'Conta verificada nas duas sessões');
        db()->commit();
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
}
function cdl_mos_subject():?string {
    $m=cdl_need();
    return cdl_one("SELECT subject_ref FROM cdl_access WHERE member_id=? AND org_id=1 AND project='mos' AND status='active'",[$m['id']])['subject_ref']??null;
}
function cdl_mos_valid(string $subject,string $version,int $sessionId):bool {
    $m=cdl_current();
    if(!$m||$sessionId!==(int)$m['sid'])return false;
    $r=cdl_one("SELECT proof FROM cdl_access WHERE member_id=? AND org_id=1 AND project='mos' AND subject_ref=? AND status='active'",[$m['id'],$subject]);
    return $r&&hash_equals((string)$r['proof'],hash('sha256',$version));
}
