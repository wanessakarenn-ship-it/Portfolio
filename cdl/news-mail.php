<?php
declare(strict_types=1);

if (!function_exists('news_query')) { http_response_code(404); exit; }

function news_template(string $kind,string $token,int $id): array {
    $base=rtrim((string)config('base_url'),'/');
    $route=$base.'/inscricao/#';
    [$subject,$heading,$body,$button,$url]=match($kind) {
        'confirm'=>['Confirme sua inscrição na Creative Digital Lab','Falta só confirmar',
            'Use o link em até 24 horas para receber conteúdos por e-mail. Abra a página e confirme sua escolha. Se não foi você, ignore esta mensagem. Nenhuma conta ou teste será criado.',
            'Revisar e confirmar',$route.'confirm='.$token],
        'preferences'=>['Gerencie sua inscrição na Creative Digital Lab','Suas preferências',
            'Este acesso pessoal expira em 30 minutos. Você pode corrigir dados, escolher temas ou cancelar a inscrição sem entrar em uma conta. Se não solicitou este link, ignore a mensagem.',
            'Abrir preferências',$route.'preferences='.$token],
        'welcome'=>['Boas-vindas à Creative Digital Lab','Sua inscrição está confirmada',
            'Você já pode receber novidades do laboratório. Escolha as áreas que quer acompanhar ou complete seu perfil quando quiser.',
            'Gerenciar preferências',$route.'preferencias']
    };
    $extra='';
    if ($kind==='welcome') {
        $ids=news_profile($id)['interests'];
        $readings=[
            1=>['custo-por-lead-ou-por-oportunidade','Como comparar custo por lead e por oportunidade'],
            2=>['ia-na-auditoria-de-leads','Onde conferir as evidências da IA na auditoria de leads'],
            3=>['bdd-e-tdd-na-pratica','BDD e TDD na prática'],
            4=>['envios-do-site-e-leads-no-crm','Como conferir as diferenças entre site e CRM'],
            5=>['feedback-com-plano-de-acao','Como desenhar um feedback que vire uma ação'],
            6=>['qualidade-dos-leads-e-atendimento','Qualidade dos leads e atendimento'],
            7=>['promessa-do-anuncio-e-landing-page','Do anúncio à página de destino'],
            8=>['quando-automatizar-uma-tarefa','Quando automatizar uma tarefa']
        ];
        if ($ids) $extra.='<h2 style="font-size:18px">Leituras para você</h2>';
        foreach (array_slice($ids,0,3) as $i) {
            [$slug,$label]=$readings[$i];
            $extra.='<p><a style="color:#59408c" href="'.html_escape("$base/blog/$slug/").'">'.html_escape($label).'</a></p>';
        }
        $products=array_map(fn($k)=>NEWS_PRODUCTS[$k],news_products($ids));
        if ($products) $extra.='<p>Conheça também <a style="color:#59408c" href="'.html_escape("$base/projetos/").'">'.html_escape(implode(', ',$products)).'</a>.</p>';
        $extra.='<p style="font-size:14px">Para sair da lista de e-mails, <a style="color:#59408c" href="'.html_escape($route.'unsubscribe='.$token).'">cancele sua inscrição</a>.</p>';
    }
    $mail='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'.
        html_escape($subject).'</title></head><body style="background:#100e17;margin:0;padding:24px 10px;font:16px/1.6 Arial,sans-serif">'.
        '<div style="max-width:560px;margin:auto;background:#faf7ff;color:#201832;border-radius:18px;padding:7%">'.
        '<b style="color:#623e8e;letter-spacing:2px;font-size:12px">CREATIVE DIGITAL LAB</b><h1 style="font:32px/1.2 Georgia,serif">'.
        html_escape($heading).'</h1><p>'.html_escape($body).'</p><p style="margin:28px 0"><a href="'.html_escape($url).
        '" style="display:inline-block;padding:12px 20px;background:#422565;color:#fff;border-radius:12px;text-decoration:none;font-weight:bold">'.
        html_escape($button).'</a></p>'.$extra.'<p style="font-size:13px"><a style="color:#59408c" href="'.html_escape($base.'/privacidade/').
        '">Política de Privacidade</a> · Creative Digital Lab</p></div></body></html>';
    return [$subject,$mail];
}

// O bloqueio do contato serializa envio e cancelamento. Nunca registrar link, destinatário ou conteúdo.
function news_dispatch(int $id,int $qid): string {
    return news_atomic(function() use($id,$qid) {
        $s=news_one('SELECT * FROM subscribers WHERE id=? FOR UPDATE',[$id]);
        $q=news_one("SELECT q.*, v.token_hash,v.used_at,v.expires_at>UTC_TIMESTAMP() AS valid
             FROM email_queue q JOIN email_verifications v ON v.id=q.verification_id AND v.subscriber_id=q.subscriber_id
             WHERE q.id=? AND q.subscriber_id=? AND q.status='waiting' AND q.available_at<=UTC_TIMESTAMP() FOR UPDATE",[$qid,$id]);
        if (!$s || !$q) return 'skipped';
        $prefs=news_one('SELECT email_consent FROM email_preferences WHERE subscriber_id=? FOR UPDATE',[$id]);
        $eligible=$q['valid'] && !$q['used_at'] && match($q['kind']) {
            'welcome'=>$s['status']==='active' && !empty($prefs['email_consent']),
            'preferences'=>!empty($s['confirmed_at']),
            'confirm'=>$s['status']!=='active',
            default=>false
        };
        if (!$eligible) {
            news_query("UPDATE email_queue SET status='cancelled',payload=NULL WHERE id=?",[$qid]);
            return 'cancelled';
        }
        $sent=false;
        try {
            $token=news_seal($q['payload'],"out:$id:{$q['verification_id']}:{$q['kind']}",true);
            if (!hash_equals($q['token_hash'],hash('sha256',$token))) throw new RuntimeException('Credencial inválida.');
            [$subject,$html]=news_template($q['kind'],$token,$id);
            $sent=send_cdl($s['email'],$subject,$html);
        } catch (Throwable $e) {
            error_log('CDL: falha no processamento da fila de inscrições.');
        }
        if ($sent) {
            news_query("UPDATE email_queue SET status='sent',attempts=attempts+1,sent_at=UTC_TIMESTAMP(),payload=NULL WHERE id=?",[$qid]);
            news_event($id,'email_aceito_pelo_transporte',$q['kind']);
            return 'sent';
        }
        $terminal=(int)$q['attempts']>=3;
        $minutes=[1,3,10,20][min((int)$q['attempts'],3)];
        news_query("UPDATE email_queue SET status=?,payload=IF(?,NULL,payload),attempts=attempts+1,
            available_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL $minutes MINUTE) WHERE id=?",
            [$terminal?'failed':'waiting',(int)$terminal,$qid]);
        return $terminal?'failed':'retry';
    });
}

function news_work(int $limit=20,bool $thisRequest=false): array {
    $limit=max(1,min($limit,100));
    $stats=['sent'=>0,'failed'=>0,'retry'=>0,'cancelled'=>0,'skipped'=>0];
    $condition='';
    if ($thisRequest) {
        if (empty($GLOBALS['news_new'])) return $stats;
        $condition=' AND id IN ('.implode(',',array_map('intval',$GLOBALS['news_new'])).')';
    }
    $rows=news_rows("SELECT id,subscriber_id FROM email_queue WHERE status='waiting'
        AND available_at<=UTC_TIMESTAMP() $condition ORDER BY available_at,id LIMIT $limit");
    foreach ($rows as $row) ++$stats[news_dispatch((int)$row['subscriber_id'],(int)$row['id'])];
    return $stats;
}

// Prazos opcionais definidos na configuração privada. Ausência desativa purga de titulares e auditoria.
function news_prune(): array {
    $counts=[];
    $counts['links']=news_query("DELETE FROM email_verifications WHERE expires_at<UTC_TIMESTAMP()-INTERVAL 1 DAY
        OR used_at<UTC_TIMESTAMP()-INTERVAL 1 DAY LIMIT 500")->rowCount();
    $counts['payloads']=news_query("UPDATE email_verifications SET pending_data=NULL
        WHERE pending_data IS NOT NULL AND expires_at<UTC_TIMESTAMP() LIMIT 500")->rowCount();
    $settings=config('retention')??[];
    foreach (['pending','cancelled','events','audit'] as $key) {
        $days=(int)($settings[$key]??0);
        if ($days<1||$days>36500) continue;
        $clause=match($key){
            'pending'=>"subscribers WHERE status='pending' AND updated_at < UTC_TIMESTAMP()-INTERVAL $days DAY
                AND NOT EXISTS (SELECT 1 FROM email_verifications v WHERE v.subscriber_id=subscribers.id AND v.expires_at>UTC_TIMESTAMP() AND v.used_at IS NULL)",
            'cancelled'=>"subscribers WHERE status='cancelled' AND cancelled_at<UTC_TIMESTAMP()-INTERVAL $days DAY
                AND NOT EXISTS (SELECT 1 FROM email_preferences p WHERE p.subscriber_id=subscribers.id AND p.whatsapp_consent=1)
                AND NOT EXISTS (SELECT 1 FROM email_verifications v WHERE v.subscriber_id=subscribers.id AND v.expires_at>UTC_TIMESTAMP() AND v.used_at IS NULL)",
            'events'=>"subscriber_events WHERE created_at<UTC_TIMESTAMP()-INTERVAL $days DAY",
            'audit'=>"admin_audit_logs WHERE created_at<UTC_TIMESTAMP()-INTERVAL $days DAY"
        };
        $counts[$key]=news_query("DELETE FROM $clause LIMIT 500")->rowCount();
    }
    return $counts;
}
