<?php
declare(strict_types=1);
// Time-limited, single-image grants for the Instagram media importer.
ini_set('display_errors','0');
header('Cache-Control: private, no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; sandbox");
http_response_code(404);
try{
    if(!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true))exit;
    if(PHP_SAPI!=='cli-server'&& (empty($_SERVER['HTTPS'])||$_SERVER['HTTPS']==='off'||$_SERVER['HTTP_HOST']!=='creativedigitallab.com.br'))exit;
    $key=$_GET['k']??'';
    if(!is_string($key)||!preg_match('/^[a-f0-9]{64}$/D',$key))exit;
    $root=realpath($_SERVER['DOCUMENT_ROOT']);
    if(!$root||dirname($root)==='/')exit;
    define('MOS_SPACE_CONTEXT',true);
    require_once __DIR__.'/teste.php';
    $dir=mosPublicSpace(dirname($root).'/.mos-space-v1',$key);
    if(!$dir)exit;
    $grant=$dir.'/grant-'.hash('sha256',$key).'.json';
    if(!is_file($grant))exit;
    $data=json_decode(file_get_contents($grant),true,4,JSON_THROW_ON_ERROR);
    if(($data['until']??0)<=time()||!preg_match('/^[a-fA-F0-9-]{36}$/D',$data['image']??''))exit;
    $asset=json_decode(file_get_contents($dir.'/img-'.$data['image'].'.json'),true,4,JSON_THROW_ON_ERROR);
    if($asset['mime']!=='image/jpeg')exit;
    $jpeg=base64_decode($asset['data'],true);
    if(!$jpeg||(@getimagesizefromstring($jpeg)[2]??null)!==IMAGETYPE_JPEG)exit;
    http_response_code(200);
    header('Content-Type: image/jpeg');
    header('Content-Length: '.strlen($jpeg));
    if($_SERVER['REQUEST_METHOD']==='GET')echo $jpeg;
}catch(Throwable){exit;}
