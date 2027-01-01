<?php
declare(strict_types=1);
if(!function_exists('db')){http_response_code(404);exit;}

// The user never supplies a host, an API key, a Firebase project or a service URL.
function cdl_service(string $p,string $mode):array{
    if(!in_array($mode,['trial','team'],true))issue('Tipo de acesso inválido.');
    return match($p){
        'cda'=>['https://projeto-cda.vercel.app/api','desempenho-e-avaliacao','/auth/firebase-config'],
        'lead'=>[$mode==='trial'?'https://lead-intelligence-trial-15-1018731261.us-central1.run.app/api':
            'https://lead-intelligence-api-prod-1018731261.us-central1.run.app/api','prime-amulet-439718-e3','/web-config'],
        default=>issue('Projeto inválido.'),
    };
}
function cdl_remote(string $url,string $verb='GET',string $bearer='',string|array|null $payload=null,
                    string $type='application/json'):array{
    $stage=cdl_stage() && PHP_SAPI==='cli-server' && config('local_fixture')===true;
    if($stage)$url='http://127.0.0.1:38931/'.substr($url,8);
    elseif(cdl_stage())issue('Serviço externo desativado neste ambiente.',503);
    $headers=['Accept: application/json','Expect:'];
    if($bearer!=='')$headers[]='Authorization: Bearer '.$bearer;
    if(is_string($payload))$headers[]='Content-Type: '.$type;
    $body='';
    $h=curl_init($url);
    curl_setopt_array($h,[
        CURLOPT_CUSTOMREQUEST=>$verb, CURLOPT_HTTPHEADER=>$headers,
        CURLOPT_RETURNTRANSFER=>false,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_PROTOCOLS=>$stage?CURLPROTO_HTTP:CURLPROTO_HTTPS,
        CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_CONNECTTIMEOUT=>6,CURLOPT_TIMEOUT=>45,
        CURLOPT_WRITEFUNCTION=>static function($h,string $data)use(&$body):int{
            if(strlen($body)+strlen($data)>12*1024*1024)return 0;
            $body.=$data;return strlen($data);
        }
    ]);
    if($payload!==null)curl_setopt($h,CURLOPT_POSTFIELDS,$payload);
    $ok=curl_exec($h);$status=(int)curl_getinfo($h,CURLINFO_HTTP_CODE);
    $responseType=strtolower((string)curl_getinfo($h,CURLINFO_CONTENT_TYPE));
    curl_close($h);
    if(!$ok||!$status||($status>=300&&$status<400)||($body!==''&&!str_contains($responseType,'json')))
        issue('O serviço do projeto não respondeu. Tente novamente.',502);
    return [$status,$body];
}
function cdl_read(array $res):array{
    [$status,$body]=$res;
    if($status===429)issue('O projeto limitou as tentativas. Aguarde um pouco.',429);
    if($status>=500)issue('O serviço do projeto está indisponível. Tente novamente.',503);
    if($status!==200)issue('O produto não autorizou esta conta. Entre diretamente no produto e confira o seu acesso.',403);
    $data=json_decode($body,true);
    if(!is_array($data))issue('O projeto enviou uma resposta inválida.',502);
    return $data;
}
function cdl_firebase(string $p,string $mode,string $refresh,string $email,bool $fresh):array{
    [$base,$project,$configPath]=cdl_service($p,$mode);
    if(!preg_match('~^[A-Za-z0-9._/+\\-=]{32,8192}$~D',$refresh))issue('Entre novamente no produto.',403);
    $options=cdl_read(cdl_remote($base.$configPath));
    if(($options['projectId']??null)!==$project||!preg_match('/^[a-zA-Z0-9_-]{25,100}$/D',$options['apiKey']??''))issue('O provedor não corresponde ao projeto.',503);
    // Parse only a fresh response obtained directly from the configured issuer over verified TLS.
    // No ID token or claims sent by the browser are accepted as proof.
    $response=cdl_read(cdl_remote('https://securetoken.googleapis.com/v1/token?key='.$options['apiKey'],'POST','',
        http_build_query(['grant_type'=>'refresh_token','refresh_token'=>$refresh]),'application/x-www-form-urlencoded'));
    $id=$response['id_token']??'';
    if(!preg_match('~^[\w-]+\.([\w-]+)\.[\w-]+$~D',$id,$parts))issue('Identidade indisponível.',403);
    $claims=json_decode((string)base64_decode(strtr($parts[1],'-_','+/'),true),true);
    $uid=$claims['sub']??'';$now=time();
    if(!is_string($uid)||$uid===''||strlen($uid)>128||($response['user_id']??null)!==$uid||
        ($claims['iss']??null)!=='https://securetoken.google.com/'.$project||($claims['aud']??null)!==$project||
        ($claims['email_verified']??null)!==true||strtolower($claims['email']??'')!==$email||
        ($claims['exp']??0)<$now+30||($claims['iat']??0)<$now-300||$claims['iat']>$now+60||
        isset($claims['firebase']['tenant']))issue('Confirme o mesmo e-mail nas duas contas e entre novamente.',403);
    if($fresh&&(($claims['auth_time']??0)<$now-600||$claims['auth_time']>$now+60))issue('Entre novamente no produto para confirmar o vínculo.',403);
    if($mode==='trial'&&($claims['firebase']['sign_in_provider']??null)!=='password')issue('Use a conta do teste já ativo.',403);
    $role=$claims['role']??'';$tenant=$claims['tenant_id']??'';
    if($p==='lead'){
        if($mode==='team'&&(!in_array($role,['admin','gestor','auditor'],true)||!is_string($tenant)||trim($tenant)===''||
           $tenant!==trim($tenant)||strlen($tenant)>128||preg_match('/[[:cntrl:]]/u',$tenant)))issue('A equipe ainda não autorizou esse perfil.',403);
        if($mode==='trial'&&(isset($claims['role'])||isset($claims['tenant_id'])||isset($claims['admin'])))issue('Use o acesso da sua equipe.',403);
    }else{$role='';$tenant='';}
    return ['token'=>$id,'refresh'=>$response['refresh_token']??$refresh,'expires'=>(int)$claims['exp'],
        'checked'=>$now,'uid'=>$uid,'role'=>$role,'tenant_id'=>$tenant,'email'=>$email,'mode'=>$mode,'project'=>$p];
}
function cdl_bearer(array $auth,string $persona=''):string{
    if($auth['project']==='cda'&&$auth['mode']==='trial'){
        if($persona==='')$persona=$auth['persona']??'';
        if(!in_array($persona,['gestor','admin','colaborador','rh'],true))issue('Perfil do teste inválido.',403);
        return 'teste.'.$persona.'.'.$auth['token'];
    }
    if($persona!=='')issue('O perfil pertence a outro ambiente.',403);
    return $auth['token'];
}
function cdl_validate_identity(array $auth,string $persona):array{
    $p=$auth['project'];$mode=$auth['mode'];$trial=$mode==='trial';$base=cdl_service($p,$mode)[0];
    $target=$p==='cda'?'/usuarios/me':($trial?'/trial':($auth['role']==='auditor'?'/reasons':'/dashboard'));
    $profile=cdl_read(cdl_remote($base.$target,'GET',cdl_bearer($auth,$persona)));
    $end=null;$start=null;$authority=$auth['tenant_id'];
    if($p==='cda'){
        if($trial){
            if(($profile['teste']['perfil']??null)!==$persona)issue('Confira o perfil do teste.',403);
            $end=strtotime($profile['teste']['fim']??'')?:0;$start=$end-360*3600;
        }else{
            if(empty($profile['id'])||($profile['ativo']??false)!==true||($profile['firebaseVinculado']??false)!==true||
                strtolower($profile['email']??'')!==$auth['email']||isset($profile['teste'])||
                !in_array($profile['perfil']??null,['ADMIN','GESTOR','COLABORADOR'],true))issue('Vincule o Firebase ao perfil ativo no CDA antes de prosseguir.',403);
            $authority=(string)$profile['id'];
        }
        $auth['role']=$profile['perfil']??'';
    }elseif($trial){
        if(($profile['status']??'')!=='active')issue('Apenas um teste já ativo pode ser vinculado.',403);
        $start=strtotime($profile['started_at']??'')?:0;$end=strtotime($profile['expires_at']??'')?:0;
    }
    if($trial&&($start>time()+60||$end<=time()||$end-$start!==360*3600))issue('O período de teste não está ativo.',403);
    $auth['persona']=$persona;
    $auth['start']=$start;$auth['end']=$end;
    $auth['subject']=hash_hmac('sha256',json_encode([$p,$mode,$auth['uid'],$authority],JSON_THROW_ON_ERROR),config('secret'));
    return $auth;
}
