<?php
declare(strict_types=1);
ini_set('display_errors','0');
umask(0077);
header('Cache-Control: private, no-store, max-age=0');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
require_once __DIR__.'/bootstrap.php';
function cdl_reply(array $response,int $code=200):void {
    if (session_status()===PHP_SESSION_ACTIVE) session_write_close();
    http_response_code($code);
    echo json_encode($response,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_INVALID_UTF8_SUBSTITUTE);
}
function cdl_flags(bool $detail):array {
    $m=member();
    return ['enabled'=>true,'stage'=>cdl_stage(),'member'=>$detail?$m:($m?['active'=>true]:null),
        'news_admin'=>cdl_can('news'),'members_admin'=>cdl_can('members')]+($detail?['csrf'=>cdl_csrf()]:[]);
}
try {
    $base=config('base_url');
    if(!config('enabled')){cdl_reply(['enabled'=>false,'member'=>null,'error'=>'Inscrições indisponíveis no momento.'],$_SERVER['REQUEST_METHOD']==='GET'?200:503);exit;}
    $host=$_SERVER['HTTP_HOST']??'';
    $isLocal=cdl_stage()&&PHP_SAPI==='cli-server'&&in_array($_SERVER['REMOTE_ADDR'],['127.0.0.1','::1'],true);
    if ((!$isLocal && (empty($_SERVER['HTTPS'])||$_SERVER['HTTPS']==='off')) || ($isLocal?'http://':'https://').$host!==$base) issue('Endereço não autorizado.',403);
    if($_SERVER['REQUEST_METHOD']==='GET'){
        db();
        cdl_reply(cdl_flags(false));exit;
    }
    if($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_ORIGIN']??'')!==$base||strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json') issue('Origem inválida.',403);
    $raw=file_get_contents('php://input',false,null,0,65537);
    if(strlen($raw)>65536)issue('Reduza o tamanho dos dados.',413);
    $data=json_decode($raw,true,12);
    if(!is_array($data)||!is_string($data['action']??null))issue('Solicitação incompleta.');
    $action=$data['action'];unset($data['action']);
    if($action==='session'){cdl_reply(cdl_flags(true));exit;}
    if(!cdl_csrf_valid($_SERVER['HTTP_X_CDL_CSRF']??''))issue('A sessão mudou. Recarregue a página.',403);
    $ip=$_SERVER['REMOTE_ADDR']??'';
    cdl_limit('requests|'.$ip,240,300);
    if(in_array($action,['login','create','reset','finish','news.subscribe','news.request','news.resend','news.preferences','news.confirm'],true)){
        cdl_limit($ip.'|'.$action,cdl_stage()?60:18);
        if(is_string($data['email']??null))cdl_limit('address|'.$action.'|'.strtolower(trim($data['email'])),8);
    }
    if(str_starts_with($action,'sso.')&&in_array($action,['sso.intent','sso.link','sso.open'],true)){
        cdl_limit('federation|'.cdl_session_id().'|'.$ip,30,300);
    }
    if(str_starts_with($action,'news.')||in_array($action,['login','logout','finish'],true)){
        ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');
        session_name($isLocal?'CDL_PREF':'__Host-CDL_PREF');
        session_set_cookie_params(['path'=>'/','secure'=>!$isLocal,'httponly'=>true,'samesite'=>'Lax']);
        session_cache_limiter('');
        session_start();
        if(($_SESSION['auth_context']??'')!==cdl_sid_hash()||(!empty($_SESSION['had_member'])&&!member())){
            unset($_SESSION['cdl_news']);$_SESSION['auth_context']=cdl_sid_hash();$_SESSION['had_member']=(bool)member();
        }
    }
    if(str_starts_with($action,'news.')||str_starts_with($action,'admin.news.')){
        require_once __DIR__.'/news.php';
        if(str_starts_with($action,'admin.')){
            need_admin('news');
            require_once __DIR__.'/admin-news.php';
            $out=admin_news_api($action,$data);
        }else $out=news_api($action,$data);
    }else{
        require_once __DIR__.'/members.php';
        $out=cdl_members($action,$data);
    }
    cdl_reply($out);
    if(function_exists('news_work')&&str_starts_with($action,'news.')){
        if(function_exists('fastcgi_finish_request'))fastcgi_finish_request();
        try{news_work(1,true);}catch(Throwable $e){error_log('CDL: revisar fila pendente.');}
    }
}catch(Throwable $e){
    try{if(config('enabled')&&db()->inTransaction())db()->rollBack();}catch(Throwable $ignore){}
    if($e instanceof CdlError)cdl_reply(['error'=>$e->getMessage()],$e->getCode());
    else{error_log('CDL: '.get_class($e).' em '.basename($e->getFile()).':'.$e->getLine());cdl_reply(['error'=>'Serviço temporariamente indisponível. Tente novamente.'],503);}
}
