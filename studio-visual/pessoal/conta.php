<?php
declare(strict_types=1);

// Private workspaces. An invitation creates the owner, registration only creates a timed trial.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
define('MOS_SPACE_CONTEXT',true);
require_once __DIR__.'/teste.php';
require_once __DIR__.'/confirmacao.php';
require_once __DIR__.'/recuperacao.php';
const MIB = 1048576;
const EMPTY_SPACE = ['revision'=>0, 'values'=>[], 'versions'=>[]];

function result(array $data, int $status=200): void {
    $json = json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
    http_response_code($status);
    echo $json;
    exit;
}
function fail(string $detail, int $status=400): void {
    result(['error'=>$detail], $status);
}
function loadFile(string $name, array $default=[]): array {
    if (!file_exists($name)) return $default;
    $content = file_get_contents($name);
    if ($content === false) throw new RuntimeException();
    return json_decode($content, true, 16, JSON_THROW_ON_ERROR);
}
function persist(string $name, array $value, int $limit=0): void {
    $text = json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($limit && strlen($text)>$limit) fail('Limite de armazenamento atingido. Faça uma cópia e reduza o conteúdo.',413);
    $temp = $name.'.'.bin2hex(random_bytes(12));
    if (file_put_contents($temp, $text, LOCK_EX)!==strlen($text) || !rename($temp,$name)) {
        @unlink($temp);
        throw new RuntimeException();
    }
}
function ticket(): string {
    return bin2hex(random_bytes(32));
}
function getString(array $input, string $key, int $max=256): string {
    $s=$input[$key]??'';
    if (!is_string($s) || strlen($s)>$max) fail('Confira os campos preenchidos.');
    return $s;
}
function newPassword(string $password): string {
    if (!preg_match('/^.{12,128}$/usD', $password) || trim($password)==='') fail('Use entre 12 e 128 caracteres na senha.');
    $input=hash('sha256', $password);
    $algo=defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT;
    return password_hash($input, $algo, $algo===PASSWORD_BCRYPT ? ['cost'=>12] : ['memory_cost'=>19456,'time_cost'=>3,'threads'=>1]);
}
function sessionFor(array $user): void {
    if(!session_regenerate_id(true)) throw new RuntimeException();
    $_SESSION=['owner'=>$user['version'],'born'=>time(),'last'=>time(),'csrf'=>ticket()];
    if(isset($user['trialId'])) $_SESSION['trial']=$user['trialId'];
}
function snapshot(array $user, string $file): void {
    $data=loadFile($file,EMPTY_SPACE);
    $reply=['active'=>true,'email'=>$user['email'],'csrf'=>$_SESSION['csrf'],'values'=>(object)$data['values'],'versions'=>(object)$data['versions']];
    if(isset($user['trialId'])){
        if(mosTrialExpired($user))mosExpiryResponse(true);
        $reply['trial']=mosTrialInfo($user,time());
    }
    result($reply);
}
function blockAttempts(string $file, bool $add): void {
    $key=hash('sha256',$_SERVER['REMOTE_ADDR']??'unknown');
    $recent=[];
    foreach(loadFile($file) as $ip=>$row) if($row['since']>time()-900) $recent[$ip]=$row;
    $row=$recent[$key]??['count'=>0,'since'=>time()];
    if($row['count']>=10) fail('Muitas tentativas. Tente novamente em 15 minutos.',429);
    if($add){
        $row['count']++;
        $recent[$key]=$row;
        persist($file,array_slice($recent,-2000,null,true));
    }
}
function imagePath(string $dir,string $id): string {
    if(!preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/iD',$id)) fail('Imagem inválida.');
    return $dir.'/img-'.$id.'.json';
}

// A request is only a contact record. It never creates a session, an owner or an invitation.
function requestLogin(string $dir, array $in): void {
    $email=strtolower(trim(getString($in,'email',254)));
    $name=trim(getString($in,'name',360));
    $interest=getString($in,'interest',20);
    if(getString($in,'website',500)!=='' || !filter_var($email,FILTER_VALIDATE_EMAIL)
        || !preg_match('/^[^\p{C}<>]{2,90}$/uD',$name) || !preg_match('/\p{L}/u',$name)
        || !in_array($interest,['general','download','connect'],true)){
        fail('Confira os dados do pedido.');
    }
    $rate=$dir.'/request-limits.json';
    $key=hash('sha256',$_SERVER['REMOTE_ADDR']??'unknown');
    $recent=[];
    foreach(loadFile($rate) as $k=>$row) if($row['since']>time()-3600) $recent[$k]=$row;
    $row=$recent[$key]??['count'=>0,'since'=>time()];
    if($row['count']>=8) fail('Aguarde antes de tentar novamente.',429);
    $row['count']++;
    $recent[$key]=$row;
    persist($rate,array_slice($recent,-2000,null,true));
    $file=$dir.'/login-requests.json';
    $list=loadFile($file);
    foreach($list as $entry) {
        if($entry['email']===$email && (!$entry['reviewed'] || $entry['created']>time()-86400))
            result(['accepted'=>true],202);
    }
    if(count($list)>=2000)fail('Não foi possível registrar o pedido agora.',503);
    array_unshift($list,['id'=>bin2hex(random_bytes(16)),'name'=>$name,'email'=>$email,'interest'=>$interest,
        'created'=>time(),'reviewed'=>false]);
    persist($file,$list,2*MIB);
    result(['accepted'=>true],202);
}

function ownerRequests(string $dir,string $action,array $in): void {
    $file=$dir.'/login-requests.json';
    $list=loadFile($file);
    if($action!=='loginRequests'){
        $id=getString($in,'id',32);
        $idx=array_search($id,array_column($list,'id'),true);
        if($idx===false)fail('Solicitação indisponível. Atualize a lista.',404);
        if($action==='removeLoginRequest')array_splice($list,$idx,1);
        else {
            if(!is_bool($in['reviewed']??null))fail('Etapa inválida.');
            $list[$idx]['reviewed']=$in['reviewed'];
        }
        persist($file,$list,2*MIB);
    }
    result(['requests'=>$list]);
}

try {
    // The read-only readiness check never resumes a session or serves workspace data.
    $ready=$_SERVER['REQUEST_METHOD']==='GET' && ($_GET['ready']??'')==='1';
    if(!$ready && $_SERVER['REQUEST_METHOD']!=='POST') fail('Use o acesso pessoal do Marketing OS.',405);
    $dev=PHP_SAPI==='cli-server' && in_array($_SERVER['REMOTE_ADDR']??'', ['127.0.0.1','::1'],true);
    $origin='https://creativedigitallab.com.br';
    if($dev && preg_match('/^(localhost|127\.0\.0\.1):[0-9]{1,5}$/D',$_SERVER['HTTP_HOST']??'')) $origin='http://'.$_SERVER['HTTP_HOST'];
    if(!$dev && (($_SERVER['HTTP_HOST']??'')!=='creativedigitallab.com.br'||empty($_SERVER['HTTPS'])||$_SERVER['HTTPS']==='off')) fail('Acesse a versão HTTPS.',403);
    if(!$ready){
        $client=$_SERVER['HTTP_X_MOS_CLIENT']??'';
        if(($_SERVER['HTTP_ORIGIN']??'')!==$origin || !in_array($client,['pessoal','demo'],true) ||
           strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json') fail('Origem inválida.',403);
        $limit=$client==='demo'?4096:12*MIB;
        if((int)($_SERVER['CONTENT_LENGTH']??0)>$limit) fail('Tamanho máximo por envio excedido.',413);
        $body=file_get_contents('php://input',false,null,0,$limit+1);
        if($body===false || strlen($body)>$limit) fail('Requisição muito grande.',413);
        $in=json_decode($body,true,12);
        unset($body);
        if(!is_array($in)) fail('Formato inválido.');
        $action=getString($in,'action',32);
        if(($client==='demo')!==($action==='requestLogin'))fail('Operação indisponível.',403);
    }

    // All state and session files must stay outside the HTTP document root.
    umask(0077);
    $web=realpath($_SERVER['DOCUMENT_ROOT']);
    if(!$web || $web==='/' || dirname($web)==='/') throw new RuntimeException();
    $dir=dirname($web).'/.mos-space-v1';
    if(!is_dir($dir) && !@mkdir($dir,0700) && !is_dir($dir)) throw new RuntimeException();
    if(is_link($dir) || realpath($dir)!==$dir || !is_writable($dir)) throw new RuntimeException();
    $account=$dir.'/owner.json';
    $home=$dir;
    $lock=fopen($dir.'/write.lock','c');
    if(!$lock || !flock($lock, LOCK_EX)) throw new RuntimeException();
    if(!$ready && $action==='requestLogin') requestLogin($dir,$in);
    $user=loadFile($account);
    $verification=__DIR__.'/activation.php';
    $invite=is_file($verification)?require $verification:'';
    $enabled=is_string($invite) && preg_match('/^[a-f0-9]{64}$/D',$invite);
    if($ready){
        if(!is_dir($home.'/trials')||(!is_link($home.'/trials')&&is_writable($home.'/trials')))
            header('X-MOS-Trial-Days: '.intdiv(MOS_TRIAL_SECONDS,86400));
        if(is_readable(__DIR__.'/acessos.php') && function_exists('mosTrialDeadline'))
            header('X-MOS-Trial-Admin: 1');
        header('X-MOS-Trial-Email: '.(mosMailActive($home) ? 'active' : 'pending'));
        result(['ready'=>true,'setup'=>!$user && (bool)$enabled]);
    }
    $cookie='MOS_PERSONAL_V1';
    $cookiePath='/studio-visual/pessoal/';
    $setup=!$user && (bool)$enabled;
    $anonymous=['active'=>false,'setup'=>$setup];
    if($action==='state' && mosMailRequired($home)) $anonymous['verifyEmail']=true;
    if($action==='cdlContext' && !isset($_COOKIE[$cookie]))result(['linked'=>false]);
    if($action==='state' && !isset($_COOKIE[$cookie]))result($anonymous);
    $auth=in_array($action,['activate','login','reset','register','trialCode','recoveryCode','resetByEmail'],true);
    if(!$auth && $action!=='cdlEnter' && !isset($_COOKIE[$cookie])) fail('Entre na sua conta.',401);
    ini_set('session.use_strict_mode','1');
    ini_set('session.use_only_cookies','1');
    ini_set('session.use_trans_sid','0');
    ini_set('session.gc_maxlifetime','43200');
    ini_set('session.gc_probability','1');
    ini_set('session.gc_divisor','100');
    session_save_path($dir);
    session_name($cookie);
    session_set_cookie_params(['lifetime'=>0, 'path'=>$cookiePath,'secure'=>!$dev,'httponly'=>true,'samesite'=>'Strict']);
    session_cache_limiter('');
    if(!session_start()) throw new RuntimeException();

    if($auth){
        $email=strtolower(trim(getString($in,'email',254)));
        if($action==='recoveryCode' || $action==='resetByEmail'){
            if(isset($_SESSION['owner']) && ($_SESSION['last']??0)>time()-3600 && ($_SESSION['born']??0)>time()-43200)
                fail('Saia da conta atual antes de recuperar a senha.',409);
            if($action==='recoveryCode') mosRecoverySend($home,$user,$email,$lock);
            mosResetByEmail($home,$user,$email,$in);
        }
        $ratelimit=$dir.'/attempts.json';
        blockAttempts($ratelimit,false);
        $pass=getString($in,'password',512);
        $code=trim(getString($in,'code',140));
        if($action==='register' || $action==='trialCode'){
            if(isset($_SESSION['owner']) && ($_SESSION['last']??0)>time()-3600 && ($_SESSION['born']??0)>time()-43200)
                fail('Saia da conta atual antes de iniciar um novo teste.',409);
            if($action==='trialCode'){
                blockAttempts($home.'/code-attempts.json',true);
                mosCheckSignup($home,$user,$email,$in);
                if(!mosMailActive($home)) fail('O envio de códigos está indisponível no momento. Tente de novo mais tarde.',503);
                mosIssueCode($home,$email,$lock);
            }
            $user=mosRegister($home,$user,$email,$pass,$in);
            sessionFor($user);
            snapshot($user,mosTrialDir($home,$user['trialId']).'/space.json');
        }
        if($action!=='activate' && (!$user || !hash_equals($user['email'],$email))){
            $user=mosLookupTrial($home,$email);
            if(!$user){
                blockAttempts($ratelimit,true);
                fail($action==='reset'?'E-mail ou código de recuperação incorreto.':'E-mail ou senha incorretos.',401);
            }
            $dir=mosTrialDir($home,$user['trialId']);
            $account=$dir.'/trial.json';
        }
        if($action==='activate'){
            if($user) fail('O convite já foi utilizado. Entre com e-mail e senha.',409);
            if(!$enabled || !$code || !hash_equals($invite,hash('sha256',$code))){
                blockAttempts($ratelimit,true);
                fail('Convite inválido ou indisponível.',401);
            }
            if(!filter_var($email,FILTER_VALIDATE_EMAIL)) fail('Confira o e-mail.');
            $recovery=getString($in,'recovery',64);
            if(!preg_match('/^[a-f0-9]{64}$/D',$recovery)) fail('Gere um novo código de recuperação.');
            $user=['email'=>$email,'password'=>newPassword($pass),'version'=>ticket(),'recovery'=>$recovery];
            persist($account,$user);
        } elseif($action==='reset'){
            if(!hash_equals($user['email'],$email) || !hash_equals($user['recovery'],hash('sha256',$code))){
                blockAttempts($ratelimit,true);
                fail('E-mail ou código de recuperação incorreto.',401);
            }
            if(mosTrialExpired($user))mosExpiryResponse(true);
            $next=getString($in,'recovery',64);
            if(!preg_match('/^[a-f0-9]{64}$/D',$next)||hash_equals($user['recovery'],$next)) fail('Gere um novo código de recuperação.');
            $user['recovery']=$next;
            $user['version']=ticket();
            $user['password']=newPassword($pass);
            persist($account,$user);
        } elseif(!password_verify(hash('sha256',$pass),$user['password']) || !hash_equals($user['email'],$email)){
            blockAttempts($ratelimit,true);
            fail('E-mail ou senha incorretos.',401);
        }
        if(mosTrialExpired($user))mosExpiryResponse(true);
        sessionFor($user);
        snapshot($user,$dir.'/space.json');
    }

    // Local sessions stay independent of the members database until explicitly linked.
    if($action==='cdlLink'||$action==='cdlEnter'||isset($_SESSION['cdl'])){
        require_once __DIR__.'/cdl-link.php';
        if($action==='cdlEnter') mosCdlEnter($home,$user,$in);
    }

    // Only the server session selects a private workspace, including for images, forms and OAuth.
    $trial=isset($_SESSION['trial']);
    if($trial){
        $dir=mosTrialDir($home,$_SESSION['trial']);
        $user=mosTrialAccount($dir);
        $workspaceLock=fopen($dir.'/write.lock','c');
        if(!$workspaceLock||!flock($workspaceLock,LOCK_EX))throw new RuntimeException();
        flock($lock,LOCK_UN);
        fclose($lock);
        $lock=$workspaceLock;
    }
    $file=$dir.'/space.json';
    $active=$user && isset($_SESSION['owner']) && hash_equals($user['version'],$_SESSION['owner']) &&
        $_SESSION['last']>time()-3600 && $_SESSION['born']>time()-43200;
    // Read-only navigation context. It never refreshes the workspace's idle timer.
    if($action==='cdlContext'){
        if(!$active || !isset($_SESSION['cdl']) || mosTrialExpired($user) || !mosCdlAttached($user))result(['linked'=>false]);
        $org=cdl_one('SELECT name FROM cdl_organizations WHERE id=1');
        result(['linked'=>true,'organization'=>$org['name']??'Creative Digital Lab','trial'=>$trial,
            'context'=>hash_hmac('sha256','mos-nav|'.session_id().'|'.cdl_session_id(),config('secret'))]);
    }
    if(!$active){
        if($action==='state')result($anonymous);
        fail('Sessão encerrada. Entre novamente.',401);
    }
    $expired=mosTrialExpired($user);
    if($expired || (isset($_SESSION['cdl']) && !mosCdlAttached($user))){
        $_SESSION=[];
        session_destroy();
        setcookie($cookie,'',['expires'=>time()-86400,'path'=>$cookiePath,'secure'=>!$dev,'httponly'=>true,'samesite'=>'Strict']);
        if($expired)mosExpiryResponse($action==='state');
        if($action==='state')result($anonymous);
        fail('Sessão encerrada. Entre novamente.',401);
    }
    if($action==='cdlLink')mosCdlLink($user,$in);
    if($action==='state'){$_SESSION['last']=time();snapshot($user,$file);}
    if(!hash_equals($_SESSION['csrf'],getString($in,'csrf',128))) fail('A sessão mudou. Atualize a página.',403);
    if($action==='logout'){
        $_SESSION=[];
        session_destroy();
        setcookie($cookie,'',['expires'=>time()-86400,'path'=>$cookiePath,'secure'=>!$dev,'httponly'=>true,'samesite'=>'Strict']);
        result(['ok'=>true]);
    }
    if($action==='check'){
        $now=time();
        $response=['active'=>true,'remaining'=>min($_SESSION['last']+3600,$_SESSION['born']+43200,mosTrialDeadline($user)??PHP_INT_MAX)-$now];
        if($trial)$response['trial']=mosTrialInfo($user,$now);
        result($response);
    }
    if(in_array($action,['trialSenderStatus','trialSenderTest','trialSenderEnable','trialSenderPreview','trialPreviewSetup'],true)){
        if($trial)fail('Acesso reservado à administração.',403);
        $_SESSION['last']=time();
        if ($action==='trialPreviewSetup') {
            if (!function_exists('mosSavePreview')) fail('Atualize o painel e tente novamente.', 409);
            mosSavePreview($home, $in);
            $action='trialSenderStatus';
        }
        if ($action==='trialSenderPreview') {
            $expected=array_key_exists('expectedTransport',$in) ? getString($in,'expectedTransport',24) : null;
            mosPreviewConfirmation($home, $user['email'], $lock, $expected);
        }
        mosManageSender($home,$action,$in,$lock);
    }
    if(in_array($action,['trialList','trialAccess'],true)){
        if($trial)fail('Acesso reservado à administração.',403);
        if($action==='trialAccess')$_SESSION['last']=time();
        define('MOS_OWNER_CONTEXT',true);
        require __DIR__.'/acessos.php';
        exit;
    }
    $_SESSION['last']=time();
    if(str_starts_with($action,'forms')){
        define('MOS_ACCOUNT',true);
        require dirname(__DIR__).'/formulario.php';
        exit;
    }
    if(str_starts_with($action,'social')){
        define('MOS_ACCOUNT',true);
        require __DIR__.'/redes.php';
        exit;
    }
    if(in_array($action,['loginRequests','reviewLoginRequest','removeLoginRequest'],true)){
        if($trial)fail('Acesso reservado à administração.',403);
        ownerRequests($dir,$action,$in);
    }
    if($action==='save'){
        $changes=$in['changes']??null;
        if(!is_array($changes)||!count($changes)||count($changes)>2000) fail('Conjunto de alterações inválido.');
        $state=loadFile($file,EMPTY_SPACE);
        $versions=[];
        foreach($changes as $change){
            if(!is_array($change)) fail('Registro inválido.');
            $key=getString($change,'key',300);
            if(!preg_match('/^[a-zA-Z][a-zA-Z0-9_:.~-]*$/D',$key)||in_array($key,['constructor','prototype','__proto__'],true)) fail('Identificador inválido.');
            if(!array_key_exists('value',$change)||(!is_string($change['value'])&&$change['value']!==null)) fail('Registro inválido.');
            $value=$change['value'];
            $version=$state['versions'][$key]??0;
            if(($state['values'][$key]??null)!==$value){
                if(($change['version']??-1)!==$version) fail('O conteúdo mudou em outra janela. Baixe uma cópia e recarregue a página.',409);
                if($value===null)unset($state['values'][$key]);
                else $state['values'][$key]=$value;
                $version=++$state['revision'];
                $state['versions'][$key]=$version;
            }
            $versions[$key]=$version;
        }
        persist($file,$state,12*MIB);
        result(['versions'=>(object)$versions]);
    }
    if($action==='images'){
        $ids=[];
        foreach(glob($dir.'/img-*.json')?:[] as $name)$ids[]=substr(basename($name),4,-5);
        result(['ids'=>$ids]);
    }
    if($action==='image'||$action==='addImage'){
        $path=imagePath($dir,getString($in,'id',36));
        if($action==='image'){
            if(!is_file($path))fail('Imagem indisponível.',404);
            result(loadFile($path));
        }
        $mime=getString($in,'mime',20);
        $encoded=getString($in,'data',7*MIB);
        $bytes=base64_decode($encoded,true);
        $types=['image/png'=>IMAGETYPE_PNG,'image/jpeg'=>IMAGETYPE_JPEG,'image/webp'=>IMAGETYPE_WEBP,'image/gif'=>IMAGETYPE_GIF];
        $size=$bytes ? @getimagesizefromstring($bytes):false;
        if(!$size || strlen($bytes)>5*MIB || !isset($types[$mime]) || $size[2]!==$types[$mime] || $size[0]*$size[1]>24000000) fail('Formato ou dimensões de imagem inválidos.');
        if(file_exists($path))fail('Imagem já cadastrada.',409);
        $usage=0;
        foreach(glob($dir.'/img-*.json')?:[] as $f)$usage+=filesize($f);
        if($usage+strlen($encoded)>68*MIB)fail('Biblioteca de imagens cheia.',413);
        persist($path,['name'=>getString($in,'name',800),'createdAt'=>getString($in,'createdAt',40),'mime'=>$mime,'data'=>$encoded]);
        result(['ok'=>true]);
    }
    fail('Operação desconhecida.',404);
} catch (CdlError $e) {
    if($e->getCode()>=400 && $e->getCode()<500)fail($e->getMessage(),$e->getCode());
    fail('A Área de membros está indisponível. Tente novamente em instantes.',503);
} catch (Throwable $e) {
    result(['error'=>'A área pessoal está indisponível. Tente novamente em instantes.'],503);
}
