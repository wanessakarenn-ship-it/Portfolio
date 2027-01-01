<?php
declare(strict_types=1);
ini_set('display_errors','0');
umask(0077);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow');
header('Content-Security-Policy: default-src \'none\'; frame-ancestors \'none\'');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
require_once __DIR__.'/bootstrap.php';
require_once __DIR__.'/federation.php';
require_once __DIR__.'/cda-allow.php';
require_once __DIR__.'/lead-allow.php';
function cdl_product_input(string $p,string $verb,string $path):string|array|null{
    $type=strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]));
    if($type==='multipart/form-data'){
        if($p!=='lead'||$verb!=='POST'||!in_array($path,['/imports/preview','/knowledge/files'],true)||
           array_keys($_FILES)!==['file'])issue('Arquivo não autorizado.',415);
        $upload=$_FILES['file'];
        if($upload['error']!==UPLOAD_ERR_OK||$upload['size']>20*1024*1024||
           !is_uploaded_file($upload['tmp_name']))issue('Não foi possível ler o arquivo. Confira o tamanho permitido.',413);
        $name=basename($upload['name']);
        if(!preg_match('/^[^"\\x00-\\x1F\\\\]{1,240}$/uD',$name))issue('Confira o nome do arquivo.');
        $fields=['file'=>new CURLFile($upload['tmp_name'],mime_content_type($upload['tmp_name'])?:'application/octet-stream',$name)];
        foreach($_POST as $k=>$v){
            if($path!=='/knowledge/files'||!in_array($k,['category','origin','title','agent_ids'],true)||
               !is_string($v)||strlen($v)>8192)issue('Campo de arquivo inválido.');
            $fields[$k]=$v;
        }
        return $fields;
    }
    if($type!==''&&$type!=='application/json')issue('Formato inválido.',415);
    $max=$p==='cda'?262144:2097152;
    $data=file_get_contents('php://input',false,null,0,$max+1);
    if($data==='')return null;
    if($data===false||strlen($data)>$max)issue('Pedido muito grande.',413);
    if($verb==='GET'||$type!=='application/json')issue('Conteúdo inválido.',400);
    json_decode($data,true,64);
    if(json_last_error()!==JSON_ERROR_NONE)issue('Envie dados válidos.',400);
    return $data;
}
try{
    if(!config('enabled')||config('sso_enabled')===false)issue('Use o login do produto.',503);
    $local=cdl_stage()&&PHP_SAPI==='cli-server'&&in_array($_SERVER['REMOTE_ADDR']??'', ['127.0.0.1','::1'],true);
    $base=config('base_url');
    if((!$local&&(empty($_SERVER['HTTPS'])||$_SERVER['HTTPS']==='off'))||
       ($local?'http://':'https://').($_SERVER['HTTP_HOST']??'')!==$base||($_SERVER['HTTP_ORIGIN']??null)!==$base||
       $_SERVER['REQUEST_METHOD']!=='POST'||!empty($_SERVER['QUERY_STRING'])||
       !cdl_csrf_valid($_SERVER['HTTP_X_CDL_CSRF']??''))issue('Origem ou sessão inválida.',403);
    $m=cdl_need();cdl_limit('product|'.$m['id'],300,60);
    $p=$_SERVER['HTTP_X_CDL_PRODUCT']??'';
    $id=(int)($_SERVER['HTTP_X_CDL_LAUNCH']??0);
    $verb=$_SERVER['HTTP_X_CDL_VERB']??'';
    $path=rawurldecode($_SERVER['HTTP_X_CDL_PATH']??'');
    $persona=$_SERVER['HTTP_X_CDL_PERSONA']??'';
    if(!in_array($p,['cda','lead'],true)||$id<1)issue('Acesso inválido.',403);
    $grant=cdl_grant($p,$id,true);
    if(!($p==='cda'?cdl_cda_allow($verb,$path):cdl_lead_allow($verb,$path,$grant['mode'])))issue('Recurso indisponível neste modo.',403);
    $input=cdl_product_input($p,$verb,$path);
    [$r,$auth]=cdl_live_grant($p,$id,true);
    $token=cdl_bearer($auth,$persona);
    $server=cdl_service($p,$r['mode'])[0];
    [$status,$body]=cdl_remote($server.$path,$verb,$token,$input);
    if($status===401||($status===410&&$r['mode']==='trial')){
        cdl_q('DELETE g FROM cdl_product_grants g JOIN cdl_access a ON a.id=g.access_id WHERE a.id=? AND a.proof=?',[$r['id'],$r['proof']]);
        issue('A autorização do produto terminou. Entre novamente.',401);
    }
    // Never forward redirects, cookies, credentials or a response to a session since revoked.
    if(cdl_grant($p,$id,true)['proof']!==$r['proof'])issue('Sessão encerrada.',403);
    if(str_contains($body,$auth['token'])||str_contains($body,$auth['refresh']))issue('Resposta indisponível.',502);
    http_response_code($status);echo $body;
}catch(Throwable $e){
    $known=$e instanceof CdlError;
    http_response_code($known?$e->getCode():503);
    $msg=$known?$e->getMessage():'A comunicação com o projeto está indisponível.';
    header('X-CDL-Session: check');
    echo json_encode(['message'=>$msg,'detail'=>$msg,'error'=>$msg],JSON_UNESCAPED_UNICODE);
}
