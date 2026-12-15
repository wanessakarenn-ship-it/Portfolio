<?php
declare(strict_types=1);
// Called only after the personal session, origin and CSRF checks.
if(!defined('MOS_ACCOUNT')){http_response_code(404);exit;}
const SOCIAL_HOME='https://creativedigitallab.com.br/studio-visual/pessoal/';
const FB_ROOT='https://graph.facebook.com/v27.0/';
const LI_ROOT='https://api.linkedin.com/rest/';
const LI_VERSION='202609';
const SOCIAL_NETWORKS=['facebook','instagram','linkedin'];

final class PlatformError extends RuntimeException {}
function socialChannel(array $input): string {
    $channel=getString($input,'channel',24);
    if(!in_array($channel,SOCIAL_NETWORKS,true))fail('Escolha uma rede social.');
    return $channel;
}
function socialKey(string $dir): string {
    $file=$dir.'/social.key';
    if(!is_file($file)){
        if(is_file($dir.'/social.enc')) throw new RuntimeException();
        persist($file,['key'=>ticket()]);
    }
    $key=hex2bin(loadFile($file)['key']);
    if(!$key || strlen($key)!==32)throw new RuntimeException();
    return $key;
}
function loadSocial(string $dir): array {
    $box=loadFile($dir.'/social.enc');
    if(!$box)return ['apps'=>[],'accounts'=>[]];
    $clear=openssl_decrypt(base64_decode($box['value'],true),'aes-256-gcm',socialKey($dir),OPENSSL_RAW_DATA,hex2bin($box['iv']),hex2bin($box['tag']),'mos-social-v1');
    if($clear===false)throw new RuntimeException();
    return json_decode($clear,true,12,JSON_THROW_ON_ERROR);
}
function storeSocial(string $dir,array $data): void {
    $iv=random_bytes(12);
    $sealed=openssl_encrypt(json_encode($data,JSON_THROW_ON_ERROR),'aes-256-gcm',socialKey($dir),OPENSSL_RAW_DATA,$iv,$tag,'mos-social-v1');
    if($sealed===false)throw new RuntimeException();
    persist($dir.'/social.enc',['iv'=>bin2hex($iv),'tag'=>bin2hex($tag),'value'=>base64_encode($sealed)],2*MIB);
}
function socialView(string $dir,array $data): array {
    $apps=[];
    foreach($data['apps'] as $platform=>$app)$apps[$platform]=['id'=>$app['id'],'config'=>$app['config']];
    $accounts=[];
    foreach($data['accounts'] as $channel=>$collection)
        foreach($collection as $entry)
            $accounts[]=['channel'=>$channel,'id'=>$entry['id'],'label'=>$entry['label'],'expires'=>$entry['expires']];
    $sent=[];
    $log=loadFile($dir.'/social-posts.json');
    foreach(array_reverse($log,true) as $job){
        if(isset($job['receipt']))$sent[]=$job['receipt'];
        if(count($sent)>=12)break;
    }
    return ['apps'=>(object)$apps,'accounts'=>$accounts,'callback'=>SOCIAL_HOME,'sent'=>$sent];
}
// No provider response body, token, temporary code or raw provider error is sent to the client.
function socialHttp(string $method,string $url,array $headers=[],string $body=''): array {
    $host=parse_url($url,PHP_URL_HOST);
    if(parse_url($url,PHP_URL_SCHEME)!=='https'||parse_url($url,PHP_URL_USER)!==null||parse_url($url,PHP_URL_PORT)!==null||
       !in_array($host,['www.linkedin.com','api.linkedin.com','graph.facebook.com'],true)||preg_match('/[\x00-\x20]/',$url))
        throw new RuntimeException();
    $headers[]='Accept: application/json';
    $out=[];
    if(function_exists('curl_init')){
        $handle=curl_init($url);
        $opts=[CURLOPT_HTTPHEADER=>$headers,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_RETURNTRANSFER=>true,CURLOPT_SSL_VERIFYPEER=>true,
            CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>14,CURLOPT_CUSTOMREQUEST=>$method,
            CURLOPT_HEADERFUNCTION=>function($h,$line)use(&$out){$out[]=$line;return strlen($line);}];
        if($method!=='GET')$opts[CURLOPT_POSTFIELDS]=$body;
        curl_setopt_array($handle,$opts);
        $raw=curl_exec($handle);
        $code=(int)curl_getinfo($handle,CURLINFO_RESPONSE_CODE);
        unset($handle);
    }else{
        $ctx=stream_context_create(['http'=>['method'=>$method,'timeout'=>14,'follow_location'=>0,'max_redirects'=>0,
            'ignore_errors'=>true,'header'=>implode("\r\n",$headers),'content'=>$body],
            'ssl'=>['verify_peer'=>true,'verify_peer_name'=>true]]);
        $raw=@file_get_contents($url,false,$ctx,0,2*MIB);
        $out=$http_response_header??[];
        $code=(int)(explode(' ',$out[0]??'')[1]??0);
    }
    if($raw===false||$code<200||$code>=500||$code>=300&&$code<400)throw new RuntimeException();
    $res=json_decode($raw,true,32);
    if($code>=400||isset($res['error'])){
        $reason=$res['error']['code']??0;
        if($reason===190||$code===401)throw new PlatformError('Autorização inválida ou expirada. Reconecte a conta.');
        if($code===429)throw new PlatformError('A rede limitou as solicitações. Aguarde e tente mais tarde.');
        if($code===403||in_array($reason,[10,200],true))throw new PlatformError('A rede recusou a permissão. Revise o aplicativo e as permissões da conta.');
        throw new PlatformError('A rede recusou a solicitação. Confira os dados do aplicativo, a conta e os requisitos da publicação.');
    }
    if($method==='PUT')return [];
    $res=is_array($res)?$res:[];
    foreach($out as $line) if(stripos($line,'x-restli-id:')===0)$res['id']=rawurldecode(trim(substr($line,12)));
    return $res;
}
function socialForm(string $url,array $form,array $headers=[]): array {
    $headers[]='Content-Type: application/x-www-form-urlencoded';
    return socialHttp('POST',$url,$headers,http_build_query($form,'','&',PHP_QUERY_RFC3986));
}
function liPost(string $endpoint,array $payload,string $token): array {
    return socialHttp('POST',LI_ROOT.$endpoint,['Authorization: Bearer '.$token,'Content-Type: application/json',
        'LinkedIn-Version: '.LI_VERSION,'X-Restli-Protocol-Version: 2.0.0'],json_encode($payload,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE));
}
function providerToken(array $result): string {
    $token=$result['access_token']??'';
    if(!is_string($token)||!preg_match('/^[^\s\x00-\x20]{6,10000}$/D',$token))throw new PlatformError('A rede não concedeu acesso. Confira as permissões e autorize novamente.');
    return $token;
}
function authorizeSocial(string $channel,array $app,string $state):string {
    $li=$channel==='linkedin';
    $url=$li?'https://www.linkedin.com/oauth/v2/authorization':'https://www.facebook.com/v27.0/dialog/oauth';
    $query=['client_id'=>$app['id'],'redirect_uri'=>SOCIAL_HOME,'response_type'=>'code','state'=>$state];
    if(!$li&&$app['config']!=='')$query['config_id']=$app['config'];
    else $query['scope']=$li?'openid profile w_member_social':($channel==='facebook'?'pages_show_list,pages_read_engagement,pages_manage_posts':'pages_show_list,pages_read_engagement,instagram_basic,instagram_content_publish');
    return $url.'?'.http_build_query($query,'','&',PHP_QUERY_RFC3986);
}
function authorizedAccounts(string $channel,array $app,string $code):array {
    $li=$channel==='linkedin';
    $query=['client_id'=>$app['id'],'client_secret'=>$app['secret'],'redirect_uri'=>SOCIAL_HOME,'code'=>$code];
    if($li){
        $r=socialForm('https://www.linkedin.com/oauth/v2/accessToken',$query+['grant_type'=>'authorization_code']);
        $token=providerToken($r);
        $profile=socialHttp('GET','https://api.linkedin.com/v2/userinfo',['Authorization: Bearer '.$token]);
        $id=$profile['sub']??'';
        if(!preg_match('/^[a-zA-Z0-9_-]{1,128}$/D',$id))throw new PlatformError('Ative o login com OpenID Connect e autorize o acesso ao perfil.');
        return [['id'=>$id,'label'=>trim($profile['name']??'')?:'Perfil do LinkedIn','token'=>$token,'expires'=>time()+(int)($r['expires_in']??3600)]];
    }
    $temp=providerToken(socialForm(FB_ROOT.'oauth/access_token',$query));
    $r=socialForm(FB_ROOT.'oauth/access_token',['grant_type'=>'fb_exchange_token','client_id'=>$app['id'],'client_secret'=>$app['secret'],'fb_exchange_token'=>$temp]);
    $user=providerToken($r);
    $fields='id,name,access_token,tasks'.($channel==='instagram'?',instagram_business_account{id,username}':'');
    $targets=[];
    $params=['fields'=>$fields,'limit'=>100,'appsecret_proof'=>hash_hmac('sha256',$user,$app['secret'])];
    for($i=0;$i<5;$i++){
        $result=socialHttp('GET',FB_ROOT.'me/accounts?'.http_build_query($params),['Authorization: Bearer '.$user]);
        foreach($result['data']??[] as $page){
            if(!empty($page['tasks'])&&!array_intersect($page['tasks'],['CREATE_CONTENT','MANAGE','PROFILE_PLUS_CREATE_CONTENT','PROFILE_PLUS_FULL_CONTROL']))continue;
            $ig=$page['instagram_business_account']??[];
            $id=$channel==='instagram'?($ig['id']??''):($page['id']??'');
            if(!preg_match('/^[0-9]{1,40}$/D',$id)||empty($page['access_token']))continue;
            $name=$channel==='instagram'?'@'.($ig['username']??$id):$page['name'];
            $targets[]=['id'=>(string)$id,'label'=>$name,'token'=>providerToken($page),'expires'=>time()+(int)($r['expires_in']??5184000)];
        }
        if(empty($result['paging']['next'])||empty($result['paging']['cursors']['after']))break;
        $params['after']=$result['paging']['cursors']['after'];
    }
    if(!$targets)throw new PlatformError($channel==='instagram'?'Nenhuma conta profissional do Instagram vinculada a uma página autorizada. Confira os vínculos e as permissões na Meta.':'Nenhuma página com permissão de criação de conteúdo foi autorizada.');
    return $targets;
}

function jpegForPost(string $dir,string $id):string {
    $asset=loadFile(imagePath($dir,$id));
    if(($asset['mime']??'')!=='image/jpeg')fail('Substitua a imagem que está indisponível.',422);
    $raw=base64_decode($asset['data'],true);
    $size=$raw?@getimagesizefromstring($raw):null;
    if(!$size || $size[2]!==IMAGETYPE_JPEG || strlen($raw)>5*MIB || max($size[0],$size[1])>2048)
        fail('A imagem precisa ser preparada novamente.',422);
    return $raw;
}
// Meta must be able to fetch Instagram JPEGs without a logged-in session.
// Grant temporary access to one approved JPEG only, never to the workspace.
function instagramURL(string $dir,string $id):string {
    $key=mosSpaceToken($dir,32);
    $file=$dir.'/grant-'.hash('sha256',$key).'.json';
    persist($file,['image'=>$id,'until'=>time()+900]);
    foreach(glob($dir.'/grant-*.json')?:[] as $path)if(filemtime($path)<time()-910)@unlink($path);
    return SOCIAL_HOME.'foto-rede.php?k='.$key;
}
function graphId(array $result):string {
    $id=(string)($result['id']??'');
    if(!preg_match('/^[0-9_]{1,100}$/D',$id))throw new RuntimeException();
    return $id;
}
function sendPhoto(string $dir,string $channel,array $entry,array $photo,string $proof,string $caption,bool $multi):string {
    $raw=jpegForPost($dir,$photo['id']);
    $id=$entry['id'];$token=$entry['token'];
    $auth=['Authorization: Bearer '.$token];
    if($channel==='linkedin'){
        $r=liPost('images?action=initializeUpload',['initializeUploadRequest'=>['owner'=>'urn:li:person:'.$id]],$token);
        $link=$r['value']['uploadUrl']??'';
        $ref=$r['value']['image']??'';
        if(!str_starts_with($link,'https://www.linkedin.com/dms-uploads/')||!preg_match('/^urn:li:image:[a-zA-Z0-9_-]+$/D',$ref))
            throw new PlatformError('O LinkedIn não forneceu um destino de imagem compatível.');
        socialHttp('PUT',$link,[...$auth,'Content-Type: application/octet-stream'],$raw);
        return $ref;
    }
    if($channel==='facebook'){
        $boundary='MOS'.bin2hex(random_bytes(20));
        $body='';
        $fields=['published'=>'false','appsecret_proof'=>$proof];
        if($photo['alt']!=='')$fields['alt_text_custom']=$photo['alt'];
        foreach($fields as $k=>$v)$body.="--$boundary\r\nContent-Disposition: form-data; name=\"$k\"\r\n\r\n$v\r\n";
        $body.="--$boundary\r\nContent-Disposition: form-data; name=\"source\"; filename=\"post.jpg\"\r\nContent-Type: image/jpeg\r\n\r\n".$raw."\r\n--$boundary--\r\n";
        return graphId(socialHttp('POST',FB_ROOT.$id.'/photos',[...$auth,'Content-Type: multipart/form-data; boundary='.$boundary],$body));
    }
    $values=['image_url'=>instagramURL($dir,$photo['id']),'appsecret_proof'=>$proof];
    if($photo['alt']!=='')$values['alt_text']=$photo['alt'];
    if($multi)$values['is_carousel_item']='true';
    else $values['caption']=$caption;
    return graphId(socialForm(FB_ROOT.$id.'/media',$values,$auth));
}
function finalPost(string $channel,array $entry,string $caption,array $photos,array $job,string $proof):string {
    $id=$entry['id'];$token=$entry['token'];$auth=['Authorization: Bearer '.$token];
    if($channel==='linkedin'){
        $content=[];
        foreach($job['ids'] as $i=>$urn){
            $media=['id'=>$urn];
            if($photos[$i]['alt']!=='')$media['altText']=$photos[$i]['alt'];
            $content[]=$media;
        }
        $payload=['author'=>'urn:li:person:'.$id,'commentary'=>addcslashes($caption,'\\|{}@[]()<>#*_~'),
            'visibility'=>'PUBLIC','distribution'=>['feedDistribution'=>'MAIN_FEED','targetEntities'=>[],'thirdPartyDistributionChannels'=>[]],
            'lifecycleState'=>'PUBLISHED','isReshareDisabledByAuthor'=>false];
        if($content)$payload['content']=count($content)===1?['media'=>$content[0]]:['multiImage'=>['images'=>$content]];
        $res=liPost('posts',$payload,$token);
        $urn=$res['id']??'';
        if(!preg_match('/^urn:li:(share|ugcPost|activity):[0-9]+$/D',$urn))throw new RuntimeException();
        return $urn;
    }
    if($channel==='instagram')
        return graphId(socialForm(FB_ROOT.$id.'/media_publish',['creation_id'=>$job['container'],'appsecret_proof'=>$proof],$auth));
    $params=['message'=>$caption,'appsecret_proof'=>$proof];
    foreach($job['ids'] as $idx=>$ref)$params['attached_media['.$idx.']']=json_encode(['media_fbid'=>$ref],JSON_THROW_ON_ERROR);
    return graphId(socialForm(FB_ROOT.$id.'/feed',$params,$auth));
}
function socialStep(string $dir,array $data,array $in):void {
    if(($in['confirm']??false)!==true)fail('Confirme o destino antes de publicar.');
    $channel=socialChannel($in);$target=getString($in,'target',128);
    $campaign=getString($in,'campaign',36);
    if(!preg_match('/^[0-9a-f-]{36}$/D',$campaign))fail('Confira o rascunho escolhido.');
    $entry=null;
    foreach($data['accounts'][$channel]??[] as $account)if($account['id']===$target)$entry=$account;
    if(!$entry||$entry['expires']<=time())fail('Conecte a conta novamente antes de publicar.',422);
    $text=trim(getString($in,'caption',250000));
    $max=['facebook'=>60000,'linkedin'=>3000,'instagram'=>2200][$channel];
    if($text===''||preg_match_all('/./us',$text)>$max)fail('Confira o tamanho do texto antes do envio.',422);
    $images=$in['photos']??[];
    if(!is_array($images)||count($images)>10||($channel==='instagram'&&!$images))fail('Confira a quantidade de imagens.',422);
    $photos=[];
    foreach($images as $img){
        if(!is_array($img))fail('Imagem inválida.');
        $photo=['id'=>getString($img,'id',36),'alt'=>getString($img,'alt',2000)];
        if(!is_file(imagePath($dir,$photo['id'])))fail('A imagem não está mais na biblioteca.',422);
        $photos[]=$photo;
    }
    $proof=$channel==='linkedin'?'':hash_hmac('sha256',$entry['token'],$data['apps']['meta']['secret']);
    $finger=hash('sha256',json_encode([$channel,$target,$campaign,$text,$photos],JSON_THROW_ON_ERROR));
    $file=$dir.'/social-posts.json';
    $jobs=loadFile($file);
    $job=$jobs[$finger]??[];
    if(isset($job['receipt']))result(['done'=>true,'receipt'=>$job['receipt'],'repeated'=>true]);
    if(!empty($job['sending']))fail('A rede ainda não confirmou o envio. Verifique o perfil antes de criar outra publicação. O reenvio desta versão está bloqueado para evitar duplicidade.',409);
    if(!$job||$job['created']<time()-3600)$job=['ids'=>[],'created'=>time(),'checked'=>0];
    $more=function(string $message,int $delay=0)use(&$jobs,&$job,$finger,$file):void{
        $jobs[$finger]=$job;
        persist($file,$jobs);
        result(['done'=>false,'message'=>$message,'delay'=>$delay]);
    };
    $i=count($job['ids']);$n=count($photos);
    $base=FB_ROOT.$entry['id'].'/';
    $auth=['Authorization: Bearer '.$entry['token']];
    if($channel==='instagram' && !empty($job['checking'])){
        $r=socialHttp('GET',FB_ROOT.$job['checking'].'?fields=status_code&appsecret_proof='.$proof,$auth);
        $state=$r['status_code']??'';
        if($state==='IN_PROGRESS')$more('O Instagram está preparando a imagem. Aguarde…',3500);
        if($state!=='FINISHED'){
            unset($jobs[$finger]);persist($file,$jobs);
            fail('O Instagram não concluiu o processamento. Verifique as imagens antes de tentar novamente.',422);
        }
        unset($job['checking']);
    }
    if($i<$n){
        $ref=sendPhoto($dir,$channel,$entry,$photos[$i],$proof,$text,$n>1);
        $job['ids'][]=$ref;
        if($channel==='instagram'){
            $job['checking']=$ref;
            if($n===1)$job['container']=$ref;
        }
        $more('Imagem '.($i+1).' de '.$n.' enviada para processamento.',$channel==='instagram'?1500:0);
    }
    if($channel==='instagram'&&empty($job['container'])){
        $job['container']=graphId(socialForm($base.'media',['media_type'=>'CAROUSEL','children'=>implode(',',$job['ids']),'caption'=>$text,'appsecret_proof'=>$proof],$auth));
        $job['checking']=$job['container'];
        $more('O Instagram está preparando o carrossel…',2000);
    }
    // Persist the attempt before crossing the irreversible publish boundary.
    $job['sending']=true;
    $jobs[$finger]=$job;
    persist($file,$jobs);
    try{
        $remoteId=finalPost($channel,$entry,$text,$photos,$job,$proof);
    }catch(PlatformError $e){
        unset($jobs[$finger]);persist($file,$jobs);
        throw $e;
    }catch(Throwable){
        fail('Sem confirmação da rede. Confira o perfil antes de tentar novamente. Esta versão foi bloqueada para não duplicar a publicação.',502);
    }
    $receipt=['id'=>$remoteId,'channel'=>$channel,'label'=>$entry['label'],'campaign'=>$campaign,'at'=>time()];
    $jobs[$finger]=['receipt'=>$receipt];
    persist($file,$jobs);
    result(['done'=>true,'receipt'=>$receipt]);
}


function runSocial(string $dir,string $action,array $in,array $owner,$lock):void {
    if(!function_exists('openssl_encrypt')||(!function_exists('curl_init')&&!ini_get('allow_url_fopen')))
        fail('A hospedagem precisa de OpenSSL e acesso HTTPS de saída.',503);
    $guard=fopen($dir.'/social.lock','c');
    if(!$guard||!flock($guard,LOCK_EX|LOCK_NB))fail('Uma operação de redes sociais está em andamento. Aguarde um momento.',409);
    // Avoid holding the project lock during external HTTP calls.
    $session=hash('sha256',$_SESSION['csrf']);
    session_write_close();
    flock($lock,LOCK_UN);
    $data=loadSocial($dir);
    if($action==='socialStatus')result(socialView($dir,$data));
    if($action==='socialPublish')socialStep($dir,$data,$in);
    if($action==='socialFinish'){
        $file=$dir.'/social-login-'.$session.'.json';
        $pending=loadFile($file);
        if(!$pending||$pending['until']<time()||!hash_equals($pending['state'],getString($in,'state',96)))
            fail('Autorização expirada ou inválida. Inicie uma nova conexão.',422);
        if(!unlink($file))throw new RuntimeException();
        $channel=$pending['channel'];
        $platform=$channel==='linkedin'?'linkedin':'meta';
        $code=getString($in,'code',8192);
        $app=$data['apps'][$platform]??null;
        if(!$code||!$app||$app['id']!==$pending['client'])fail('Conexão cancelada. Nenhuma conta foi alterada.',422);
        $accounts=authorizedAccounts($channel,$app,$code);
        $data['accounts'][$channel]=$accounts;
        storeSocial($dir,$data);
        result(['channel'=>$channel,'total'=>count($accounts)]);
    }
    $channel=socialChannel($in);
    $platform=$channel==='linkedin'?'linkedin':'meta';
    $app=$data['apps'][$platform]??null;
    if($action==='socialBegin'){
        if(!$app)fail('Configure o aplicativo antes de conectar a conta.',422);
        $state=ticket();
        $file=$dir.'/social-login-'.$session.'.json';
        persist($file,['state'=>$state,'client'=>$app['id'],'channel'=>$channel,'until'=>time()+600]);
        foreach(glob($dir.'/social-login-*.json')?:[] as $path)if(filemtime($path)<time()-660)@unlink($path);
        result(['url'=>authorizeSocial($channel,$app,$state)]);
    }
    if($action==='socialDisconnect'){
        unset($data['accounts'][$channel]);
        @unlink($dir.'/social-login-'.$session.'.json');
    }elseif(in_array($action,['socialConfigure','socialForget'],true)){
        $rate=$dir.'/social-attempts.json';
        blockAttempts($rate,false);
        if(!password_verify(hash('sha256',getString($in,'password',512)),$owner['password'])){
            blockAttempts($rate,true);fail('Confira sua senha da área pessoal.',422);
        }
        if($action==='socialConfigure'){
            $id=trim(getString($in,'client',128));
            $secret=trim(getString($in,'secret',512));
            $config=$platform==='meta'?trim(getString($in,'config',60)):'';
            if(!preg_match($platform==='meta'?'/^\d{5,40}$/D':'/^[A-Za-z0-9_-]{5,128}$/D',$id)||
                !preg_match('/^[!-~]{8,512}$/D',$secret)||($config!==''&&!preg_match('/^\d{5,40}$/D',$config)))
                fail('Confira o identificador e o segredo do aplicativo.',422);
            $data['apps'][$platform]=['id'=>$id,'secret'=>$secret,'config'=>$config];
        }else unset($data['apps'][$platform]);
        foreach($platform==='meta'?['facebook','instagram']:['linkedin'] as $k)unset($data['accounts'][$k]);
        foreach(glob($dir.'/social-login-*.json')?:[] as $path)@unlink($path);
    }else fail('Ação indisponível.',404);
    storeSocial($dir,$data);
    result(socialView($dir,$data));
}
try{
    runSocial($dir,$action,$in,$user,$lock);
}catch(PlatformError $e){
    fail($e->getMessage(),422);
}catch(Throwable){
    fail('Sem confirmação do serviço. Verifique o destino antes de repetir a operação.',502);
}
