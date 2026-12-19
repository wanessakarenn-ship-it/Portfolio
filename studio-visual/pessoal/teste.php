<?php
declare(strict_types=1);

// The account API, the form receiver and the image grant endpoint share these rules.
if(!defined('MOS_SPACE_CONTEXT')){http_response_code(404);exit;}
const MOS_TRIAL_SECONDS = 15 * 86400;

function mosTrialDir(string $root,string $id):string {
    if(!preg_match('/^[0-9a-f]{16}$/D',$id)) throw new RuntimeException();
    $base=$root.'/trials';
    $dir=$base.'/'.$id;
    if(is_link($base)||is_link($dir)||realpath($dir)!==$dir||!is_dir($dir)) throw new RuntimeException();
    return $dir;
}

function mosTrialAccount(string $dir):array {
    $file=$dir.'/trial.json';
    if(!is_file($file)||is_link($file)) throw new RuntimeException();
    $account=json_decode(file_get_contents($file),true,8,JSON_THROW_ON_ERROR);
    if(!is_int($account['startedAt']??null) || !is_int($account['expiresAt']??null)
       || $account['expiresAt']!==$account['startedAt']+MOS_TRIAL_SECONDS
       || ($account['trialId']??null)!==basename($dir)) throw new RuntimeException();
    return $account;
}

function mosTrialIndex(string $root,string $email):string {
    return $root.'/trials/email-'.hash('sha256',$email).'.json';
}

function mosLookupTrial(string $root,string $email):array {
    $index=mosTrialIndex($root,$email);
    if(!is_file($index))return [];
    if(is_link($index)||is_link($root.'/trials'))throw new RuntimeException();
    $dir=mosTrialDir($root,loadFile($index)['id']??'');
    $account=mosTrialAccount($dir);
    if(!hash_equals($account['email'],$email))throw new RuntimeException();
    return $account;
}

function mosCheckSignup(string $root,array $owner,string $email,array $in):void {
    if(!filter_var($email,FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n<>]/',$email) ||
       getString($in,'website',400)!=='')fail('Confira o e-mail informado.');
    if(is_link($root.'/trials')) throw new RuntimeException();
    if(($owner['email']??'')===$email||file_exists(mosTrialIndex($root,$email)))
        fail('Este e-mail já tem cadastro. Entre na sua conta ou recupere a senha.',409);
}

function mosRegister(string $root,array $owner,string $email,string $pass,array $in):array {
    // The root lock covers verification, uniqueness and publishing the index.
    $recovery=getString($in,'recovery',64);
    if(!preg_match('/^[a-f0-9]{64}$/D',$recovery)) fail('Gere um novo código de recuperação.');
    blockAttempts($root.'/registration-attempts.json',true);
    mosCheckSignup($root,$owner,$email,$in);
    // A ausência de remetente não autoriza um cadastro sem confirmação.
    if(!mosMailActive($root)) fail('O envio de confirmações está indisponível. Seu teste ainda não começou. Tente novamente mais tarde.',503);
    $code=trim(getString($in,'code',140));
    if(!$code) fail('Confirme o e-mail antes de iniciar seu teste. Atualize a página para receber o código.',422);
    $base=$root.'/trials';
    if(!is_dir($base)&&!@mkdir($base,0700))throw new RuntimeException();
    if(is_link($base)||realpath($base)!==$base)throw new RuntimeException();
    $index=mosTrialIndex($root,$email);
    $encrypted=newPassword($pass);
    mosConsumeCode($root,$email,$code);
    $id=bin2hex(random_bytes(8));
    $dir=$base.'/'.$id;
    if(!mkdir($dir,0700))throw new RuntimeException();
    $start=time();
    $account=['email'=>$email,'password'=>$encrypted,'version'=>ticket(),'recovery'=>$recovery,
              'trialId'=>$id,'startedAt'=>$start,'expiresAt'=>$start+MOS_TRIAL_SECONDS];
    $account['emailVerifiedAt']=$start;
    persist($dir.'/trial.json',$account);
    persist($index,['id'=>$id]);
    return $account;
}

// A grant changes the deadline, never the identity or privileges of the workspace.
function mosTrialDeadline(array $user):?int {
    if(!isset($user['trialId']))return null;
    $grant=$user['access']??[];
    if(($grant['mode']??'')==='permanent')return null;
    if(($grant['mode']??'')==='until' && is_int($grant['until']??null))
        return max($user['expiresAt'],$grant['until']);
    return $user['expiresAt'];
}
function mosTrialInfo(array $user,int $now):array {
    return ['startedAt'=>$user['startedAt'],'originalExpiresAt'=>$user['expiresAt'],
            'expiresAt'=>mosTrialDeadline($user),'serverTime'=>$now,'mode'=>$user['access']['mode']??'trial'];
}
function mosTrialExpired(array $user):bool {
    $deadline=mosTrialDeadline($user);
    return $deadline!==null && time()>=$deadline;
}
function mosExpiryResponse(bool $status):void {
    if($status)result(['active'=>false,'setup'=>false,'expired'=>true]);
    result(['error'=>'Seu teste grátis de 15 dias terminou.','expired'=>true],403);
}

// Use a random routing prefix on trial links, never an email or a public account parameter.
// The complete token must still match the specific publication or temporary grant.
function mosSpaceToken(string $dir,int $bytes):string {
    if(basename($dir)==='.mos-space-v1')return bin2hex(random_bytes($bytes));
    $id=basename($dir);
    if(!preg_match('/^[0-9a-f]{16}$/D',$id))throw new RuntimeException();
    return $id.bin2hex(random_bytes($bytes-8));
}
function mosPublicSpace(string $root,string $token):?string {
    if(is_link($root)||realpath($root)!==$root)return null;
    $id=substr($token,0,16);
    if(!preg_match('/^[0-9a-f]{16}$/D',$id))return null;
    if(!is_dir($root.'/trials/'.$id))return $root;
    $dir=mosTrialDir($root,$id);
    return mosTrialExpired(mosTrialAccount($dir))?null:$dir;
}
