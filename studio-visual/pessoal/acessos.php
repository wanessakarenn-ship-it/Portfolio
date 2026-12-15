<?php
declare(strict_types=1);

// Included only after verifying the owner session and CSRF token under the root lock.
if(!defined('MOS_OWNER_CONTEXT') || $trial!==false){http_response_code(404);exit;}

function mosTrialRow(array $account,int $now):array {
    $deadline=mosTrialDeadline($account);
    $mode=$account['access']['mode']??'trial';
    $remaining=$deadline===null?null:max(0,$deadline-$now);
    $status=$remaining===0?'expired':($mode==='trial'?'trial':'released');
    // Explicit projection. Never send credentials, workspace contents or session identifiers.
    return [
        'id'=>$account['trialId'],'email'=>$account['email'],'startedAt'=>$account['startedAt'],
        'originalExpiresAt'=>$account['expiresAt'],'expiresAt'=>$deadline,
        'daysLeft'=>$remaining===null?null:(int)ceil($remaining/86400),
        'mode'=>$mode,'status'=>$status,'revision'=>$account['access']['revision']??0,
        'updatedAt'=>$account['access']['updatedAt']??null
    ];
}

function mosListTrials(string $root,array $in):void {
    $search=strtolower(trim(getString($in,'search',254)));
    $filter=$in['filter']??'all';
    $page=$in['page']??1;
    $counts=['all'=>0,'trial'=>0,'ending'=>0,'expired'=>0,'released'=>0];
    if(!is_string($filter)||!isset($counts[$filter])||!is_int($page)||$page<1)fail('Filtro inválido.');
    $now=time();
    $base=$root.'/trials';
    if(is_link($base))throw new RuntimeException();
    $indices=glob($base.'/email-*.json',GLOB_NOSORT);
    if($indices===false)throw new RuntimeException();
    $items=[];
    $skipped=0;
    foreach($indices as $index){
        try{
            if(is_link($index)||!is_file($index))throw new RuntimeException();
            $dir=mosTrialDir($root,loadFile($index)['id']??'');
            $account=mosTrialAccount($dir);
            if(mosTrialIndex($root,$account['email'])!==$index)throw new RuntimeException();
            $row=mosTrialRow($account,$now);
        }catch(Throwable $e){
            ++$skipped;
            continue;
        }
        $ending=$row['daysLeft']!==null && $row['daysLeft']>0 && $row['daysLeft']<=3;
        ++$counts['all'];
        ++$counts[$row['status']];
        if($ending)++$counts['ending'];
        if($filter!=='all' && $filter!==$row['status'] && !($filter==='ending' && $ending))continue;
        if($search!=='' && !str_contains($row['email'],$search))continue;
        $items[]=$row;
    }
    usort($items,static function($a,$b)use($filter){
        if($filter==='ending')return $a['expiresAt']<=>$b['expiresAt'] ?: $a['id']<=>$b['id'];
        if($filter==='expired')return $b['expiresAt']<=>$a['expiresAt'] ?: $a['id']<=>$b['id'];
        return $b['startedAt']<=>$a['startedAt'] ?: $a['id']<=>$b['id'];
    });
    $size=12;
    $total=count($items);
    $pages=max(1,(int)ceil($total/$size));
    $page=min($page,$pages);
    result(['items'=>array_slice($items,($page-1)*$size,$size),'counts'=>$counts,'total'=>$total,
            'page'=>$page,'pages'=>$pages,'serverTime'=>$now,'skipped'=>$skipped]);
}

function mosChangeTrial(string $root,array $in):void {
    $id=getString($in,'id',16);
    $change=getString($in,'change',20);
    if(!preg_match('/^[0-9a-f]{16}$/D',$id) || !in_array($change,['permanent','add15','add30','restore'],true)
       || !is_int($in['revision']??null))fail('Confira a conta e o prazo selecionado.');
    if(!is_dir($root.'/trials/'.$id))fail('Cadastro não encontrado.',404);
    $dir=mosTrialDir($root,$id);
    $workspace=fopen($dir.'/write.lock','c');
    if(!$workspace||!flock($workspace,LOCK_EX))throw new RuntimeException();
    $account=mosTrialAccount($dir);
    $index=mosTrialIndex($root,$account['email']);
    if(is_link($index)||(loadFile($index)['id']??null)!==$id)fail('Cadastro não encontrado.',404);
    $now=time();
    $row=mosTrialRow($account,$now);
    if($row['revision']!==$in['revision'])
        fail('O acesso mudou em outra janela. Confira os dados atualizados antes de continuar.',409);
    if(($change==='restore' && $row['mode']==='trial')||($change!=='restore' && $row['mode']==='permanent'))
        fail('Esta opção não se aplica ao acesso atual.',409);
    $grant=['revision'=>$row['revision']+1,'updatedAt'=>$now];
    if($change==='restore')$grant['mode']='trial';
    elseif($change==='permanent')$grant['mode']='permanent';
    else{
        $grant['mode']='until';
        $grant['until']=max($now,$row['expiresAt'])+($change==='add15'?15:30)*86400;
    }
    // Never revive a session from an already expired account.
    if($row['status']==='expired')$account['version']=ticket();
    $account['access']=$grant;
    persist($dir.'/trial.json',$account);
    result(['item'=>mosTrialRow($account,$now),'serverTime'=>$now]);
}

if($action==='trialList')mosListTrials($home,$in);
if($action==='trialAccess')mosChangeTrial($home,$in);
fail('Operação indisponível.',403);
