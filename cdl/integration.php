<?php
declare(strict_types=1);

// Canal privado entre servidores. Não usa os cookies do portal nem cria identidades.
ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
require_once __DIR__.'/bootstrap.php';

function cdl_event_time(mixed $value): DateTimeImmutable {
    if (!is_string($value) || !preg_match('/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\dZ$/D',$value)) issue('Data UTC inválida.');
    $dt=DateTimeImmutable::createFromFormat('!Y-m-d\TH:i:s\Z',$value,new DateTimeZone('UTC'));
    if (!$dt || $dt->format('Y-m-d\TH:i:s\Z')!==$value) issue('Data UTC inválida.');
    return $dt;
}

function cdl_project_event(array $data): void {
    $project=$data['project']??null;
    $keys=config('integration_keys');
    $auth=$_SERVER['HTTP_AUTHORIZATION']??$_SERVER['REDIRECT_HTTP_AUTHORIZATION']??'';
    $key=is_array($keys) && in_array($project,['lead','cda'],true) ? ($keys[$project]??null):null;
    if (!is_string($key) || !preg_match('/^[0-9a-f]{64}$/D',$key) ||
        count(array_unique(str_split($key)))<8 || count(array_keys($keys,$key,true))!==1 ||
        hash_equals((string)config('secret'),$key) || !hash_equals('Bearer '.$key,$auth)) issue('Integração não autorizada.',401);
    cdl_limit('integration|'.$project,300,60);

    $event=$data['event']??null;
    $subject=$data['subject_ref']??null;
    $org=$data['org_id']??null;
    if (!in_array($event,['activation','access_update','revoke'],true) ||
        !is_int($org)||$org<1 || !is_string($subject)||!preg_match('/^[A-Za-z0-9_.:-]{1,160}$/D',$subject)) {
        issue('Referência ou evento inválido.');
    }
    $names=['event','project','org_id','subject_ref'];
    if ($event!=='revoke') {
        $names[]='starts_at'; $names[]='expires_at';
        $starts=cdl_event_time($data['starts_at']??null);
        $ends=cdl_event_time($data['expires_at']??null);
        $duration=$ends->getTimestamp()-$starts->getTimestamp();
        if ($duration<=0 || $starts->getTimestamp()>time() || ($event==='activation' && $duration!==360*3600)) {
            issue('Intervalo inválido.');
        }
        $start=$starts->format('Y-m-d H:i:s');
        $end=$ends->format('Y-m-d H:i:s');
    }
    if ($event==='access_update') {
        $names[]='previous_expires_at';
        $previous=cdl_event_time($data['previous_expires_at']??null)->format('Y-m-d H:i:s');
    }
    if (array_diff(array_keys($data),$names)) issue('Envie somente os campos previstos.');

    db()->beginTransaction();
    $row=cdl_one("SELECT a.id,a.status,a.proof,a.profile,a.member_id,a.starts_at,a.expires_at,m.status AS member_status
        FROM cdl_access a JOIN cdl_members m ON m.id=a.member_id
        WHERE a.org_id=? AND a.project=? AND a.subject_ref=? FOR UPDATE",[$org,$project,$subject]);
    if (!$row || !preg_match('/^[0-9a-f]{64}$/D',(string)$row['proof'])) issue('Vínculo indisponível.',409);
    $changed=false;
    if ($event==='revoke') {
        if (!in_array($row['status'],['active','suspended','revoked'],true)) issue('Vínculo indisponível.',409);
        if ($row['status']!=='revoked') {
            cdl_q("DELETE FROM cdl_product_grants WHERE access_id=?",[$row['id']]);
            cdl_q("UPDATE cdl_access SET status='revoked' WHERE id=?",[$row['id']]);
            $changed=true;
        }
    } else {
        if ($row['status']!=='active' || $row['member_status']!=='active' || $row['profile']!=='Teste') issue('Vínculo indisponível.',409);
        if ($event==='activation') {
            // Uma repetição nunca substitui a data original nem desfaz extensões autorizadas.
            if ($row['starts_at']===null && $row['expires_at']===null) {
                cdl_q('UPDATE cdl_access SET starts_at=?,expires_at=? WHERE id=?',[$start,$end,$row['id']]);
                require_once __DIR__.'/news.php';
                news_conversion((int)$row['member_id'],$project,implode('|',[$project,$org,$subject,$start]));
                $changed=true;
            } elseif ($start!==$row['starts_at'] || !$row['expires_at']) issue('Prazo divergente.',409);
        } else {
            if ($start!==$row['starts_at'] || !$row['expires_at']) issue('Prazo divergente.',409);
            if ($end!==$row['expires_at']) {
                if ($previous!==$row['expires_at']) issue('Prazo divergente.',409);
                cdl_q('UPDATE cdl_access SET expires_at=? WHERE id=?',[$end,$row['id']]);
                $changed=true;
            }
        }
    }
    if ($changed) {
        cdl_q("INSERT INTO admin_audit_logs(actor_id,action,target,reason) VALUES(NULL,?,?,?)",
            ['integration.'.$project.'.'.$event,'access:'.$row['id'],
            $event==='revoke'?'Revogação confirmada pelo produto':'Referência UTC de '.$start.' até '.$end]);
    }
    db()->commit();
}

try {
    if (config('enabled')!==true || !config('integration_keys')) issue('Recurso indisponível.',404);
    $local=cdl_stage() && PHP_SAPI==='cli-server' && in_array($_SERVER['REMOTE_ADDR']??'', ['127.0.0.1','::1'],true);
    if ((!$local && (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS']==='off')) ||
        ($local?'http://':'https://').($_SERVER['HTTP_HOST']??'')!==config('base_url')) issue('Endereço não autorizado.',403);
    if (($_SERVER['REQUEST_METHOD']??'')!=='POST') { header('Allow: POST'); issue('Use POST.',405); }
    if (isset($_SERVER['HTTP_ORIGIN']) || isset($_SERVER['HTTP_COOKIE']) || !empty($_SERVER['QUERY_STRING'])) issue('Chamada de servidor obrigatória.',403);
    if (strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json') issue('Envie JSON.',415);
    $raw=file_get_contents('php://input',false,null,0,4097);
    if (strlen($raw)>4096) issue('Conteúdo muito grande.',413);
    $body=json_decode($raw,true,3);
    if (!is_array($body)) issue('JSON inválido.',400);
    cdl_project_event($body);
    echo '{"accepted":true}';
} catch (Throwable $error) {
    try { if (isset($body) && db()->inTransaction()) db()->rollBack(); } catch (Throwable $ignored) {}
    $known=$error instanceof CdlError;
    http_response_code($known?$error->getCode():503);
    echo json_encode(['error'=>$known?$error->getMessage():'Serviço indisponível.'],JSON_UNESCAPED_UNICODE);
}
