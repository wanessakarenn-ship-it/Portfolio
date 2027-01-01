<?php
declare(strict_types=1);

if (!function_exists('news_query')) { http_response_code(404); exit; }

function news_filters(array $d): array {
    // Somente contatos identificáveis podem ser listados, pesquisados ou exportados.
    $where=["s.email<>''"]; $args=[];
    $from=" FROM subscribers s LEFT JOIN subscriber_sources u ON u.id=(
        SELECT MAX(src.id) FROM subscriber_sources src WHERE src.subscriber_id=s.id) ";
    $q=news_field($d['q']??'',254);
    if ($q!=='') {
        $like='%'.strtr($q,['!'=>'!!','%'=>'!%','_'=>'!_']).'%';
        $fields=['s.name','s.normalized_email','s.company','s.area','s.job','s.segment','s.whatsapp'];
        $where[]='('.implode(' OR ',array_map(fn($f)=>"$f LIKE ? ESCAPE '!'",$fields)).')';
        foreach ($fields as $field) $args[]=$field==='s.normalized_email'?strtolower($like):$like;
    }
    foreach (['from','to'] as $date) {
        if (empty($d[$date])) continue;
        $value=news_field($d[$date],10);
        $stamp=DateTimeImmutable::createFromFormat('!Y-m-d',$value,new DateTimeZone('UTC'));
        if (!$stamp||$stamp->format('Y-m-d')!==$value) issue('Verifique o período.');
        // A exibição e os limites dos dias seguem o fuso de São Paulo.
        $local=new DateTimeImmutable($value,new DateTimeZone('America/Sao_Paulo'));
        if ($date==='to') $local=$local->modify('+1 day');
        $where[]=$date==='from'?'s.created_at>=?':'s.created_at<?';
        $args[]=$local->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s');
    }
    if (!empty($d['from']) && !empty($d['to']) && $d['from']>$d['to']) issue('A data inicial deve vir antes da final.');
    foreach (['status'=>'s.status=?','source'=>'u.source=?','campaign'=>'u.utm_campaign=?',
        'interest'=>'EXISTS (SELECT 1 FROM subscriber_interests f WHERE f.subscriber_id=s.id AND f.interest_id=?)',
        'product'=>'EXISTS (SELECT 1 FROM product_interest f WHERE f.subscriber_id=s.id AND f.product=?)'] as $k=>$filter) {
        if (empty($d[$k])) continue;
        $v=$d[$k];
        if (!is_string($v)&&!is_int($v)) issue('Filtro inválido.');
        $where[]=$filter;
        $args[]=news_field((string)$v,80);
    }
    return [$from,' WHERE '.implode(' AND ',$where),$args];
}
function news_summary(array $d): array {
    [$from,$where,$args]=news_filters($d);
    $now=new DateTimeImmutable('first day of this month 00:00',new DateTimeZone('America/Sao_Paulo'));
    $utc=new DateTimeZone('UTC');
    $start=$now->setTimezone($utc)->format('Y-m-d H:i:s');
    $previous=$now->modify('-1 month')->setTimezone($utc)->format('Y-m-d H:i:s');
    $stats=news_one("SELECT COUNT(*) AS total,
        COUNT(IF(s.status='active',1,NULL)) AS active,
        COUNT(IF(s.status='pending',1,NULL)) AS pending,
        COUNT(IF(s.status='cancelled',1,NULL)) AS cancelled,
        COUNT(s.confirmed_at) AS confirmed,
        COALESCE(SUM(CASE WHEN s.created_at>=? THEN 1 WHEN s.created_at>=? THEN -1 ELSE 0 END),0) AS growth
        $from $where",array_merge([$start,$previous],$args));
    $stats=array_map('intval',$stats);
    $stats['rate']=$stats['total']?round(100*$stats['confirmed']/$stats['total'],1):null;
    $pages=max(1,(int)ceil($stats['total']/25));
    $page=min($pages,max(1,(int)($d['page']??1)));
    $offset=($page-1)*25;
    $rows=news_rows("SELECT s.id,s.name,s.email,s.status,s.created_at,s.confirmed_at,u.source,u.utm_campaign
        $from $where ORDER BY s.id DESC LIMIT 25 OFFSET $offset",$args);
    $series=static function(string $label,string $join='',string $order='value DESC,label',string $count='COUNT(DISTINCT s.id)') use ($from,$where,$args) {
        return news_rows("SELECT $label AS label,$count AS value $from $join $where GROUP BY $label ORDER BY $order LIMIT 100",$args);
    };
    $conversions=$series('x.product','JOIN product_conversions x ON x.subscriber_id=s.id','value DESC,label','COUNT(x.id)');
    return [
        'rows'=>$rows,'page'=>$page,'pages'=>$pages,'total'=>$stats['total'],'stats'=>$stats,
        'interests'=>$series('i.label','JOIN subscriber_interests si ON si.subscriber_id=s.id JOIN interests i ON i.id=si.interest_id'),
        'products'=>$series('p.product','JOIN product_interest p ON p.subscriber_id=s.id'),
        'conversions'=>$conversions || config('news_integrations') ? $conversions:null,
        'sources'=>$series("COALESCE(NULLIF(u.source,''),'Sem origem')"),
        'campaigns'=>$series("COALESCE(NULLIF(u.utm_campaign,''),'Sem campanha')"),
        'months'=>$series("DATE_FORMAT(s.created_at - INTERVAL 3 HOUR,'%Y-%m')",'','label DESC'),
        'audit'=>news_rows("SELECT actor_id,action,target,reason,created_at FROM admin_audit_logs WHERE action LIKE 'news.%' ORDER BY id DESC LIMIT 50")
    ];
}
function news_csv_cell(mixed $value): string {
    $v=(string)$value;
    return preg_match('/^[\s\p{Z}\p{Cf}]*[=+@\-\x09\x0D\x0A＝＋－＠]/u',$v)?"'".$v:$v;
}
function news_xlsx(array $rows): string {
    if (!class_exists('ZipArchive')) issue('A exportação Excel requer a extensão ZIP.',503);
    $path=tempnam(sys_get_temp_dir(),'cdl-export-');
    if (!$path) issue('Arquivo temporário indisponível.',503);
    try {
        $zip=new ZipArchive();
        if ($zip->open($path,ZipArchive::OVERWRITE)!==true) issue('Não foi possível criar a exportação.',503);
        $ns='http://schemas.openxmlformats.org/';
        $rel=$ns.'officeDocument/2006/relationships';
        $main=$ns.'spreadsheetml/2006/main';
        $zip->addFromString('[Content_Types].xml','<Types xmlns="'.$ns.'package/2006/content-types">'.
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'.
            '<Default Extension="xml" ContentType="application/xml"/>'.
            '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'.
            '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
        $zip->addFromString('_rels/.rels','<Relationships xmlns="'.$ns.'package/2006/relationships"><Relationship Id="rId1" Type="'.$rel.'/officeDocument" Target="xl/workbook.xml"/></Relationships>');
        $zip->addFromString('xl/workbook.xml','<workbook xmlns="'.$main.'" xmlns:r="'.$rel.'"><sheets><sheet name="Inscritos" sheetId="1" r:id="rId1"/></sheets></workbook>');
        $zip->addFromString('xl/_rels/workbook.xml.rels','<Relationships xmlns="'.$ns.'package/2006/relationships"><Relationship Id="rId1" Type="'.$rel.'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
        $xml='<worksheet xmlns="'.$main.'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews>'.
            '<cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="3" width="36" customWidth="1"/>'.
            '<col min="4" max="20" width="24" customWidth="1"/></cols><sheetData>';
        foreach ($rows as $i=>$row) {
            $n=$i+1;
            $xml.='<row r="'.$n.'">';
            foreach (array_values($row) as $k=>$value) {
                $str=htmlspecialchars((string)$value,ENT_XML1|ENT_SUBSTITUTE|ENT_DISALLOWED,'UTF-8');
                $xml.='<c r="'.chr(65+$k).$n.'" t="inlineStr"><is><t xml:space="preserve">'.$str.'</t></is></c>';
            }
            $xml.='</row>';
        }
        $zip->addFromString('xl/worksheets/sheet1.xml',$xml.'</sheetData><autoFilter ref="A1:Q'.count($rows).'"/></worksheet>');
        if (!$zip->close()) issue('Falha ao gerar arquivo.',503);
        $bytes=file_get_contents($path);
        if (!$bytes) issue('A exportação está indisponível.',503);
        return $bytes;
    } finally {
        if (is_file($path)) unlink($path);
    }
}
function news_download(array $d): never {
    [$from,$where,$args]=news_filters($d);
    $format=$d['format']??'csv';
    if (!in_array($format,['csv','xlsx'],true)) issue('Formato inválido.');
    $rows=news_rows("SELECT s.id,s.name,s.email,s.whatsapp,s.company,s.job,s.area,s.segment,s.status,
        s.created_at,s.confirmed_at,s.cancelled_at,u.source,u.utm_campaign,u.utm_source,u.utm_medium,
        IF(ep.whatsapp_consent=1,'Sim','Não')
        $from JOIN email_preferences ep ON ep.subscriber_id=s.id $where ORDER BY s.id DESC LIMIT 5001",$args);
    if (count($rows)>5000) issue('Selecione até 5.000 registros por vez, usando os filtros.');
    audit('news.export','subscribers',$format.' • '.count($rows).' registros');
    array_unshift($rows,['ID','Nome','E-mail','WhatsApp','Empresa','Cargo','Área','Segmento','Status','Inscrição (UTC)',
        'Confirmação (UTC)','Cancelamento (UTC)','Origem','Campanha','UTM origem','UTM meio','Consentimento WhatsApp']);
    $binary=$format==='xlsx'?news_xlsx($rows):null;
    header('Content-Type: '.($format==='csv'?'text/csv; charset=UTF-8':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'));
    header('Content-Disposition: attachment; filename="inscritos.'.$format.'"');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, no-store');
    if ($binary!==null) echo $binary;
    else {
        $out=fopen('php://output','wb');
        fwrite($out,"\xEF\xBB\xBF");
        foreach ($rows as $row) fputcsv($out,array_map('news_csv_cell',$row),';','"','');
        fclose($out);
    }
    exit;
}
function admin_news_api(string $action,array $data): array {
    need_admin('news');
    if ($action==='admin.news.list') return news_summary($data);
    if ($action==='admin.news.export') news_download($data);
    return news_atomic(function() use($action,$data) {
        $id=(int)($data['id']??0);
        if (!$id || !news_one("SELECT id FROM subscribers WHERE id=? AND email<>'' FOR UPDATE",[$id])) issue('Contato não encontrado.',404);
        if ($action==='admin.news.detail') return news_detail($id);
        $reason=news_field($data['reason']??'',300);
        if (!$reason) issue('Informe o motivo, sem dados pessoais.');
        $profile=news_profile($id);
        if ($action==='admin.news.update') {
            if ($profile['status']==='pending') issue('Aguarde a confirmação antes de modificar os dados.');
            $changes=array_intersect_key($data,array_flip(['name','company','job','area','segment','whatsapp','interests']));
            $p=news_input($changes+['whatsapp_consent'=>false]+$profile);
            if ($p['whatsapp']!==$profile['whatsapp'] && $profile['whatsapp_consent']) news_consent($id,'whatsapp',false,'admin');
            news_store($id,$p);
            news_event($id,'correcao_administrativa');
            audit('news.update','subscriber:'.$id,$reason);
        } elseif ($action==='admin.news.revoke') {
            $channel=$data['channel']??'';
            if ($channel==='email') news_cancel($id,'admin');
            elseif ($channel==='whatsapp') {
                news_consent($id,'whatsapp',false,'admin');
                news_event($id,'whatsapp_revogado');
            } else issue('Canal inválido.');
            audit('news.revoke.'.$channel,'subscriber:'.$id,$reason);
        } else issue('Ação desconhecida.',404);
        return news_detail($id);
    });
}
