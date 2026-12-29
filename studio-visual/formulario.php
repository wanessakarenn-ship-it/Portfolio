<?php
declare(strict_types=1);

// A published snapshot is independent of the draft and the private inbox.
// Private actions reach this file only through conta.php, after its session and CSRF checks.
const MOS_FORMS_KEY='mos:forms:library:v1';
const MOS_FORMS_MAX=12582912;
function mfReply(array $data,int $code=200):void{
    if(defined('MOS_ACCOUNT'))result($data,$code);
    $payload=json_encode($data,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
    http_response_code($code);
    echo $payload;
    exit;
}
function mfError(string $message='Confira os campos do formulário.',int $code=422):void{
    mfReply(['error'=>$message],$code);
}
function mfRead(string $file):array{
    if(!is_file($file))return [];
    return json_decode(file_get_contents($file),true,20,JSON_THROW_ON_ERROR);
}
// Only the saved page binding may receive anonymous form milestones. No workspace
// settings, identifiers, response fields or inbox contents leave this check.
function mfMeasurementAllowed(string $dir,string $formId,mixed $origin):bool{
    if(!is_string($origin)||strlen($origin)>261||
       !preg_match('~^https://[a-z0-9.-]+\.[a-z]{2,63}$~D',$origin))return false;
    $data=mfRead($dir.'/space.json')['values']??[];
    $book=json_decode($data[MOS_FORMS_KEY]??'{}',true,20);
    if(!is_array($book['placements']??null))return false;
    foreach($book['placements'] as $binding){
        if(($binding['form']??null)!==$formId)continue;
        $id=$binding['page']??'';
        if(!is_string($id)||!preg_match('/^[a-f0-9-]{36}$/D',$id))return false;
        $config=json_decode($data['cdl:sv:connectors:1:'.$id]??'{}',true,10);
        $ga=$config['tags']['ga4']??null;
        $address=$config['address']??null;
        return is_string($address)&&str_starts_with($address,$origin.'/')&&
            ($ga['enabled']??null)===true&&is_string($ga['id']??null)&&
            preg_match('/^G-[A-Z0-9]{4,24}$/D',$ga['id'])===1;
    }
    return false;
}
function mfWrite(string $file,array $data):void{
    $encoded=json_encode($data,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
    if(strlen($encoded)>MOS_FORMS_MAX)mfError('Espaço de respostas esgotado. Entre em contato com o responsável pelo formulário.',413);
    $temp=$file.'.'.bin2hex(random_bytes(16));
    if(file_put_contents($temp,$encoded,LOCK_EX)!==strlen($encoded)||!rename($temp,$file)){
        @unlink($temp);
        throw new RuntimeException();
    }
}
function mfText(mixed $value,int $max,int $min=0):string{
    if(!is_string($value)||strlen($value)>4*$max||preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f]/',$value))mfError();
    $s=trim($value);
    $n=preg_match_all('/./us',$s);
    if($n===false||$n<$min||$n+preg_match_all('/[\x{10000}-\x{10ffff}]/u',$s)>$max)mfError();
    return $s;
}
function mfUuid(mixed $id):string{
    if(!is_string($id)||!preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/D',$id))mfError();
    return $id;
}
function mfId():string{
    $s=bin2hex(random_bytes(16));
    return substr($s,0,8).'-'.substr($s,8,4).'-4'.substr($s,13,3).'-a'.substr($s,17,3).'-'.substr($s,20);
}
function mfKeys(array $v,array $keys):void{
    if(array_diff(array_keys($v),$keys))mfError();
}
function mfValidate(array $d):void{
    mfKeys($d,['id','name','title','intro','button','success','notice','accent','dark','rounded','layout','density','heading','buttonStyle','typeface','fields']);
    // Older forms omit these presentation options. Only named styles are public.
    foreach ([
        'layout' => ['natural','single','paired'],
        'density' => ['normal','compact','relaxed'],
        'heading' => ['start','center'],
        'buttonStyle' => ['wide','left','center','right'],
        'typeface' => ['sans','serif','mono'],
    ] as $name => $values) {
        if(array_key_exists($name,$d) && !in_array($d[$name],$values,true))mfError();
    }
    mfUuid($d['id']??null);
    foreach(['name'=>[80,1],'title'=>[80,2],'intro'=>[300,0],'button'=>[48,1],'success'=>[360,3],'notice'=>[420,12]] as $k=>$n)
        mfText($d[$k]??null,$n[0],$n[1]);
    if(!in_array($d['accent']??'',['violeta','azul','verde','rosa','grafite','terracota'],true)||!is_bool($d['dark']??null)||!is_bool($d['rounded']??null))mfError();
    $fields=$d['fields']??null;
    if(!is_array($fields)||!array_is_list($fields)||count($fields)>20)mfError();
    $seen=[];$options=[];$names=[];
    foreach($fields as $f){
        if(!is_array($f))mfError();
        mfKeys($f,['key','type','label','hint','placeholder','required','half','choices','when']);
        $key=mfText($f['key']??null,40,1);
        $type=mfText($f['type']??null,12,1);
        $label=mfText($f['label']??null,80,1);
        mfText($f['hint']??null,160);
        mfText($f['placeholder']??null,120);
        if(!preg_match('/^(name|email|message|q_[a-f0-9]{32})$/D',$key)||isset($seen[$key])||isset($names[$label])||
           !in_array($type,['text','textarea','email','tel','url','number','date','select','radio','multiple','checkbox'],true)||
           !is_bool($f['required']??null)||!is_bool($f['half']??null))mfError();
        if(($key==='email')!==($type==='email')||($key==='name'&&$type!=='text')||($key==='message'&&$type!=='textarea'))mfError();
        if(in_array($key,['email','name'],true)&&(!$f['required']||isset($f['when'])))mfError();
        if(array_key_exists('when',$f)){
            $rule=$f['when'];
            if(!is_array($rule))mfError();
            mfKeys($rule,['key','is']);
            $parent=mfText($rule['key']??null,40,1);
            if(!in_array($rule['is']??null,$options[$parent]??[],true))mfError('Revise a condição de exibição do campo.');
        }
        $choices=$f['choices']??null;
        if(!is_array($choices)||!array_is_list($choices)||count($choices)>20)mfError();
        if(in_array($type,['select','radio','multiple'],true)){
            if(count($choices)<2)mfError();
            foreach($choices as $o)mfText($o,90,1);
            if(count(array_unique($choices))!==count($choices))mfError();
            if($type!=='multiple')$options[$key]=$choices;
        }elseif($choices)mfError();
        $names[$label]=$seen[$key]=true;
    }
    if(!isset($seen['name'],$seen['email']))mfError();
}
function mfOwner(string $dir,string $action,array $in):void{
    $inbox=$dir.'/form-inbox.json';
    if(in_array($action,['formsInbox','formsStage','formsRemove'],true)){
        $rows=mfRead($inbox);
        if($action==='formsInbox')mfReply(['leads'=>array_values($rows)]);
        $id=mfUuid($in['id']??null);
        if(!isset($rows[$id]))mfError('O contato já foi removido.',404);
        if($action==='formsStage'){
            $s=$in['stage']??null;
            if(!in_array($s,['Novo','Contato','Qualificado','Convertido','Perdido'],true))mfError();
            $rows[$id]['stage']=$s;
        }else unset($rows[$id]);
        mfWrite($inbox,$rows);
        mfReply(['ok'=>true]);
    }
    if(!in_array($action,['formsStatus','formsPublish','formsPause'],true))mfError('Operação indisponível.',404);
    $path=$dir.'/form-public.json';
    $records=mfRead($path);
    $space=mfRead($dir.'/space.json');
    $book=json_decode($space['values'][MOS_FORMS_KEY]??'{}',true,15,JSON_THROW_ON_ERROR);
    $drafts=array_column($book['items']??[],null,'id');
    if($action!=='formsStatus'){
        $id=mfUuid($in['id']??null);
        $last=$records[$id]??null;
        if(($last['version']??'')!==($in['version']??null))mfError('A publicação mudou em outra aba. Atualize a página.',409);
        if($action==='formsPause'){
            if(!$last)mfError('Esse link já está inativo.',409);
            unset($records[$id]);
        }else{
            $d=$drafts[$id]??null;
            if(!$d||$d!==($in['definition']??null))mfError('Salve o formulário e confira a versão atual antes de publicar.',409);
            mfValidate($d);
            $records[$id]=['definition'=>$d,'version'=>bin2hex(random_bytes(16)),'token'=>$last['token']??mosSpaceToken($dir,24)];
            if(count($records)>60)mfError('Desative um link antes de publicar outro formulário.');
        }
        mfWrite($path,$records);
    }
    $forms=[];
    foreach($records as $id=>$r)
        $forms[]=['id'=>$id,'token'=>$r['token'],'version'=>$r['version'],'current'=>($drafts[$id]??null)===$r['definition']];
    mfReply(['forms'=>$forms]);
}
if(defined('MOS_ACCOUNT')){
    mfOwner($dir,$action,$in);
    exit;
}

function mfAnswers(array $d,array $values):array{
    $answers=[];$known=[];$out=[];
    if(count($values)>20)mfError();
    foreach($d['fields'] as $f){
        $key=$f['key'];$type=$f['type'];
        $rule=$f['when']??null;
        if($rule&&($known[$rule['key']]??null)!==$rule['is'])continue;
        $list=$values[$key]??[];
        unset($values[$key]);
        if(!is_array($list)||!array_is_list($list)||count($list)>($type==='multiple'?20:1))mfError();
        if(!$list){
            if($f['required'])mfError('Preencha todos os campos obrigatórios.');
            continue;
        }
        $limit=match($type){'textarea'=>1000,'email'=>200,'url'=>500,'tel'=>30,default=>$key==='name'?110:180};
        $parts=[];
        foreach($list as $raw){
            $value=mfText($raw,$limit,1);
            if(in_array($value,$parts,true))mfError();
            $valid=match($type){
                'select','radio','multiple'=>in_array($value,$f['choices'],true),
                'checkbox'=>$value==='Sim',
                'email'=>filter_var($value,FILTER_VALIDATE_EMAIL)&&preg_match("/^(?!\\.)(?!.*\\.\\.)[a-z0-9_'+.\\-]*[a-z0-9_+\\-]@([a-z0-9][a-z0-9\\-]*\\.)+[a-z]{2,}$/iD",$value),
                'url'=>preg_match('#^https?://#i',$value)&&filter_var($value,FILTER_VALIDATE_URL)&&parse_url($value,PHP_URL_USER)===null,
                'number'=>is_numeric($value)&&is_finite((float)$value),
                'date'=>preg_match('/^(\d{4})-(\d\d)-(\d\d)$/D',$value,$m)&&checkdate((int)$m[2],(int)$m[3],(int)$m[1]),
                'tel'=>preg_match('/^\+?[\d(][\d()\s.-]{5,28}\d$/D',$value),
                default=>true
            };
            if(!$valid)mfError('Confira o preenchimento de “'.$f['label'].'”.');
            $parts[]=$value;
        }
        $known[$key]=$parts[0];
        if(in_array($key,['name','email','message'],true))$out[$key]=$parts[0];
        else $answers[]=['key'=>$key,'label'=>$f['label'],'value'=>implode(' · ',$parts)];
    }
    if($values)mfError('O formulário mudou. Atualize a página e revise os campos.');
    $out['email']=strtolower($out['email']);
    return $out+['answers'=>$answers];
}

// Analytics are optional. Discard malformed campaign values independently so
// invalid tracking never prevents a legitimate contact from reaching its owner.
function mfCampaign(mixed $value):string{
    if(!is_string($value)||strlen($value)>400)return '';
    $value=trim($value);
    if(!preg_match('~^[\p{L}\p{M}\d ._\~+|/-]{1,100}$~uD',$value)||
       preg_match('~^(?:[+-]|(?:api[_-]?key|token|senha|password|secret|bearer|cpf|email)(?:\b|_))|(?:\d[ +./-]*){7}|[a-z0-9_-]{44}~i',$value)||
       preg_match_all('/./us',$value)+preg_match_all('/[\x{10000}-\x{10ffff}]/u',$value)>100)return '';
    return $value;
}
function mfTouch(array $data):array{
    $fields=[];
    foreach(['source','medium','campaign','term','content'] as $k)$fields[$k]=mfCampaign($data[$k]??null);
    if(($data['medium']??null)==='(none)')$fields['medium']='(none)';
    return $fields;
}
function mfVisitPage(mixed $url):bool{
    if(!is_string($url)||strlen($url)>530||!filter_var($url,FILTER_VALIDATE_URL)||
       !preg_match('~^https?://[a-z0-9.-]{1,253}(?::[0-9]{1,5})?(/[a-z0-9/_.\~-]{0,240})$~iD',$url,$m))return false;
    return !preg_match('~(?:\d{7}|[a-z0-9_-]{36}|(?:token|senha|secret|password|email)\b)|/(?:admin|login|entrar|pessoal|recuperar|recuperacao|reset|signup|cadastro|senha|account|conta|auth|dashboard)(?:[./_-]|$)~i',$m[1]);
}
function mfAttribution(array $data):array{
    // Old published links include only sanitized UTM labels, never a session ID.
    $granted=($data['measurementConsent']??null)===true;
    $include=$granted||!array_key_exists('measurementConsent',$data);
    $fields=mfTouch($include?$data:[]);
    if($fields['source']==='')$fields['source']='Formulário';
    $fields['test']=($data['test']??null)===true;
    $a=$data['attribution']??null;
    if(!$granted||!is_array($a))return $fields;
    $first=$a['first']??null;
    $rules=['utm','click','organic','referral','direct','unknown'];
    $time=$a['visitedAt']??null;
    $domain=$a['referrerDomain']??null;
    $session=$a['sessionId']??null;
    if(!is_array($first)||!in_array($a['rule']??null,$rules,true)||!in_array($first['rule']??null,$rules,true)||
       !mfVisitPage($a['entryPage']??null)||!mfVisitPage($a['conversionPage']??null)||
       !is_string($time)||!preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/D',$time)||
       !is_string($domain)||!preg_match('/^[a-z0-9.-]{0,253}$/D',$domain)||preg_match('/\d{7}/',$domain)||
       !is_string($session)||!preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/D',$session))
        return $fields;
    $stamp=DateTimeImmutable::createFromFormat('!Y-m-d\TH:i:s.v\Z',$time,new DateTimeZone('UTC'));
    if(!$stamp||$stamp->format('Y-m-d\TH:i:s.v\Z')!==$time||
       $stamp->getTimestamp()>time()+600||$stamp->getTimestamp()<time()-90000)return $fields;
    $clean=['sessionId'=>$session,'entryPage'=>$a['entryPage'],'conversionPage'=>$a['conversionPage'],
        'referrerDomain'=>$domain,'visitedAt'=>$time,'rule'=>$a['rule'],
        'first'=>mfTouch($first)+['rule'=>$first['rule']]];
    foreach(['gclid','fbclid'] as $k){
        $v=$a[$k]??null;
        $clean[$k]=is_string($v)&&preg_match('/^[a-z0-9_-]{3,180}$/iD',$v)&&preg_match('/[a-z]/i',$v)?$v:'';
    }
    return $fields+['attribution'=>$clean];
}

ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
try{
    $method=$_SERVER['REQUEST_METHOD'];
    $identifier=$_GET['f']??'';
    if(!in_array($method,['GET','POST'],true)||!is_string($identifier)||!preg_match('/^[a-f0-9]{48}$/D',$identifier))mfError('Formulário indisponível.',404);
    $origin='https://creativedigitallab.com.br';
    if(PHP_SAPI==='cli-server'&&($_SERVER['REMOTE_ADDR']??'')==='127.0.0.1'&&preg_match('/^127\.0\.0\.1:\d{1,5}$/D',$_SERVER['HTTP_HOST']))$origin='http://'.$_SERVER['HTTP_HOST'];
    elseif(($_SERVER['HTTP_HOST']??'')!=='creativedigitallab.com.br'||empty($_SERVER['HTTPS'])||$_SERVER['HTTPS']==='off')mfError('Use o endereço HTTPS.',403);
    if($method==='POST'){
        if(($_SERVER['HTTP_ORIGIN']??'')!==$origin||($_SERVER['HTTP_X_MOS_FORM']??'')!=='submit'||
            trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0])!=='application/json')mfError('Use o formulário publicado.',403);
        if((int)($_SERVER['CONTENT_LENGTH']??0)>65536)mfError('Respostas muito extensas.',413);
    }
    $root=realpath($_SERVER['DOCUMENT_ROOT']);
    if(!$root||dirname($root)==='/')mfError('Indisponível.',404);
    define('MOS_SPACE_CONTEXT',true);
    require_once __DIR__.'/pessoal/teste.php';
    $dir=mosPublicSpace(dirname($root).'/.mos-space-v1',$identifier);
    if(!$dir||!is_file($dir.'/form-public.json'))mfError('Formulário indisponível.',404);
    umask(0077);
    $lock=fopen($dir.'/write.lock','c');
    if(!$lock||!flock($lock,$method==='GET'?LOCK_SH:LOCK_EX))throw new RuntimeException();
    // A revocation can occur while this request waits for the workspace lock.
    if(basename($dir)!=='.mos-space-v1' && mosTrialExpired(mosTrialAccount($dir)))mfError('Formulário indisponível.',404);
    $release=null;
    foreach(mfRead($dir.'/form-public.json') as $r)if(hash_equals($r['token'],$identifier)){$release=$r;break;}
    if(!$release)mfError('Formulário indisponível.',404);
    $form=$release['definition'];
    if($method==='GET'){
        if(isset($_GET['measure'])){
            try{$allowed=mfMeasurementAllowed($dir,$form['id'],$_GET['measure']);}
            catch(Throwable){$allowed=false;}
            mfReply(['allowed'=>$allowed]);
        }
        $form['name']=$form['title'];
        mfReply(['definition'=>$form,'version'=>$release['version']]);
    }
    $raw=file_get_contents('php://input',false,null,0,65537);
    if(!$raw||strlen($raw)>65536)mfError('Confira as respostas.',400);
    $in=json_decode($raw,true,8);
    if(!is_array($in)||!is_array($in['values']??null)||($in['trap']??'')!==''||($in['consent']??null)!==true)mfError('Confira os dados e o consentimento.');
    if(($in['version']??null)!==$release['version'])mfError('O formulário foi atualizado. Recarregue a página antes de enviar.',409);
    $attempt=mfUuid($in['attempt']??null);
    $idHash=hash('sha256',$identifier.$attempt);
    $inbox=$dir.'/form-inbox.json';
    $rows=mfRead($inbox);
    $rates=$dir.'/form-limits.json';
    $recent=array_filter(mfRead($rates),fn($v)=>($v['until']??0)>time());
    // Retry identity is scoped to this form link, its workspace and attempt. It
    // survives the rate-limit window and interruptions between the two writes.
    $id=substr($idHash,0,8).'-'.substr($idHash,8,4).'-8'.substr($idHash,13,3).'-a'.substr($idHash,17,3).'-'.substr($idHash,20,12);
    if(isset($rows[$id])||isset($recent[$idHash]))mfReply(['accepted'=>true]);
    $key=hash_hmac('sha256',$_SERVER['REMOTE_ADDR']??'',date('Ymd').$identifier);
    $bucket=$recent[$key]??['count'=>0,'until'=>time()+900];
    if($bucket['count']>=12||count($recent)>6400)mfError('Há muitos envios recentes. Aguarde antes de tentar novamente.',429);
    $answer=mfAnswers($form,$in['values']);
    $row=$answer+mfAttribution($in)+['id'=>$id,'stage'=>'Novo','created'=>gmdate('Y-m-d\TH:i:s\Z'),
        'page'=>$form['title'],'formId'=>$form['id'],'formName'=>$form['name'],'consentText'=>$form['notice']];
    if(count($rows)>=3000)mfError('O formulário atingiu o limite de respostas. Entre em contato com o responsável.',409);
    $bucket['count']++;
    $recent[$key]=$bucket;
    $recent[$idHash]=['until'=>time()+86400];
    mfWrite($inbox,[$id=>$row]+$rows);
    mfWrite($rates,$recent);
    mfReply(['accepted'=>true]);
}catch(Throwable){
    mfError('Não foi possível concluir a solicitação. Tente novamente em instantes.',503);
}

