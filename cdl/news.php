<?php
declare(strict_types=1);

// Todas as operações HTTP deste módulo passam pelo roteador com CSRF do site.
if (!function_exists('db')) { http_response_code(404); exit; }

const NEWS_VERSION = 'cdl-comunicacoes-v1';
const NEWS_PUBLIC = 'Se a solicitação for válida, confira a caixa de entrada e o spam. Caso já tenha confirmado, use “Gerenciar preferências”.';
const NEWS_PRODUCTS = ['mos'=>'Marketing OS', 'lead'=>'Lead Intelligence AI', 'cda'=>'CDA'];

function news_query(string $sql, array $args=[]): PDOStatement {
    $q=db()->prepare($sql);
    $q->execute($args);
    return $q;
}
function news_one(string $sql, array $args=[]): ?array {
    return news_query($sql,$args)->fetch(PDO::FETCH_ASSOC) ?: null;
}
function news_rows(string $sql, array $args=[]): array {
    return news_query($sql,$args)->fetchAll(PDO::FETCH_ASSOC);
}
function news_atomic(callable $fn): mixed {
    $pdo=db();
    if ($pdo->inTransaction()) return $fn();
    $pdo->beginTransaction();
    try {
        $result=$fn();
        $pdo->commit();
        return $result;
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}
function news_field(mixed $value, int $max=120): string {
    if (!is_string($value) || strlen($value)>4*$max || !preg_match('//u',$value) || preg_match_all('/./us',$value)>$max ||
        preg_match('/[\x00-\x1f\x7f]/u',$value)) issue('Confira os campos de texto e tente novamente.');
    return trim($value);
}
function news_yes(mixed $value): bool {
    return in_array($value,[true,'true','on','1',1],true);
}
function news_email(array $d): string {
    $email=news_field($d['email']??'',254);
    if (!filter_var($email,FILTER_VALIDATE_EMAIL)) issue('Informe um e-mail válido.');
    return $email;
}
function news_input(array $d,bool $requireName=false): array {
    $profile=[];
    foreach (['name','company','job','area','segment'] as $k) $profile[$k]=news_field($d[$k]??'');
    if (($requireName || $profile['name']!=='') && preg_match_all('/./us',$profile['name'])<2) issue('Preencha o nome.');
    $raw=news_field($d['whatsapp']??'',32);
    $phone=preg_replace('/[ ()+.\-]/','',$raw);
    $opt=news_yes($d['whatsapp_consent']??false);
    if (($raw!==''||$opt) && !preg_match('/^[0-9]{10,15}$/D',$phone)) issue('Informe o WhatsApp com DDD.');
    $selected=$d['interests']??[];
    if (!is_array($selected)||count($selected)>8) issue('Selecione apenas os interesses disponíveis.');
    $ids=[];
    foreach ($selected as $v) {
        if ((!is_int($v) && !is_string($v)) || !preg_match('/^[1-8]$/D',(string)$v)) issue('Interesse inválido.');
        $ids[(int)$v]=(int)$v;
    }
    return $profile+['whatsapp'=>$phone,'whatsapp_consent'=>$opt,'interests'=>array_values($ids)];
}
function news_source(array $d): array {
    $source=in_array($d['source']??'', ['home','blog','projects','signup','footer'],true)?$d['source']:'signup';
    $result=['source'=>$source];
    foreach (['utm_source','utm_medium','utm_campaign','utm_content','utm_term'] as $key) {
        $v=$d[$key]??'';
        $result[$key]=is_string($v)&&preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,79}$/D',$v)&&!preg_match('/\d{9}/',$v)?trim($v):'';
    }
    return $result;
}
function news_event(int $id,string $event,string $detail=''): void {
    news_query('INSERT INTO subscriber_events(subscriber_id,event,detail) VALUES(?,?,?)',[$id,$event,$detail]);
}
function news_consent(int $id,string $channel,bool $yes,string $source): void {
    news_query('INSERT INTO subscriber_consents(subscriber_id,channel,granted,source,version) VALUES (?,?,?,?,?)',
        [$id,$channel,(int)$yes,$source,NEWS_VERSION]);
    $key=$channel==='email'?'email_consent':'whatsapp_consent';
    news_query("UPDATE email_preferences SET $key=? WHERE subscriber_id=?",[(int)$yes,$id]);
}
function news_products(array $ids): array {
    $out=[];
    if (array_intersect([1,7,8],$ids)) $out[]='mos';
    if (array_intersect([2,4,6,8],$ids)) $out[]='lead';
    if (array_intersect([5,8],$ids)) $out[]='cda';
    return $out;
}
function news_store(int $id,array $p): void {
    news_query('UPDATE subscribers SET name=?,whatsapp=?,company=?,job=?,area=?,segment=? WHERE id=?',
        [$p['name'],$p['whatsapp'],$p['company'],$p['job'],$p['area'],$p['segment'],$id]);
    news_query('DELETE FROM subscriber_interests WHERE subscriber_id=?',[$id]);
    news_query("DELETE FROM product_interest WHERE subscriber_id=? AND origin='interests'",[$id]);
    foreach ($p['interests'] as $i) news_query('INSERT INTO subscriber_interests(subscriber_id,interest_id) VALUES(?,?)',[$id,$i]);
    foreach (news_products($p['interests']) as $product) {
        news_query("INSERT INTO product_interest(subscriber_id,product,origin) VALUES(?,?,'interests')",[$id,$product]);
    }
}
function news_profile(int $id): array {
    $p=news_one("SELECT s.id,s.name,s.email,s.whatsapp,s.company,s.job,s.area,s.segment,s.status,s.created_at,
        s.confirmed_at,s.cancelled_at,s.member_id IS NOT NULL AS linked,p.email_consent,p.whatsapp_consent
        FROM subscribers s JOIN email_preferences p ON p.subscriber_id=s.id WHERE s.id=? AND s.email<>''",[$id]);
    if (!$p) issue('Contato não encontrado.',404);
    $p['interests']=array_map('intval',news_query('SELECT interest_id FROM subscriber_interests WHERE subscriber_id=? ORDER BY interest_id',[$id])->fetchAll(PDO::FETCH_COLUMN));
    foreach (['linked','email_consent','whatsapp_consent'] as $k) $p[$k]=(bool)$p[$k];
    return $p;
}
function news_result(int $id,string $message=''): array {
    $p=news_profile($id);
    return ['profile'=>$p,'products'=>news_products($p['interests']),'message'=>$message];
}
function news_detail(int $id): array {
    return [
        'profile'=>news_profile($id),
        'events'=>news_rows('SELECT event,detail,created_at FROM subscriber_events WHERE subscriber_id=? ORDER BY id DESC',[$id]),
        'consents'=>news_rows('SELECT channel,granted,version,source,purpose,created_at FROM subscriber_consents WHERE subscriber_id=? ORDER BY id DESC',[$id]),
        'sources'=>news_rows('SELECT source,utm_source,utm_medium,utm_campaign,utm_content,utm_term,created_at FROM subscriber_sources WHERE subscriber_id=? ORDER BY id DESC',[$id]),
        'products'=>news_query('SELECT DISTINCT product FROM product_interest WHERE subscriber_id=?',[$id])->fetchAll(PDO::FETCH_COLUMN),
        'conversions'=>news_rows('SELECT product,created_at FROM product_conversions WHERE subscriber_id=? ORDER BY id DESC',[$id]),
        'unsubscribes'=>news_rows('SELECT source,created_at FROM email_unsubscribes WHERE subscriber_id=? ORDER BY id DESC',[$id])
    ];
}
function news_seal(string $text,string $context,bool $open=false): string {
    $secret=config('secret');
    if (!is_string($secret)||strlen($secret)<32) throw new RuntimeException('Configure a chave privada da fila.');
    $key=hash_hkdf('sha256',$secret,32,'cdl.news.v1');
    if ($open) {
        $raw=base64_decode($text,true);
        if ($raw===false || strlen($raw)<29) throw new RuntimeException('Conteúdo de fila inválido.');
        $value=openssl_decrypt(substr($raw,28),'aes-256-gcm',$key,OPENSSL_RAW_DATA,substr($raw,0,12),substr($raw,12,16),$context);
        if ($value===false) throw new RuntimeException('Não foi possível validar a fila.');
        return $value;
    }
    $iv=random_bytes(12);
    $cipher=openssl_encrypt($text,'aes-256-gcm',$key,OPENSSL_RAW_DATA,$iv,$tag,$context);
    if ($cipher===false) throw new RuntimeException('Não foi possível proteger a fila.');
    return base64_encode($iv.$tag.$cipher);
}
function news_token(int $id,string $purpose,?array $pending=null): array {
    $ttl=['confirm'=>1440,'preferences'=>30,'unsubscribe'=>259200][$purpose];
    $token=bin2hex(random_bytes(32));
    $hash=hash('sha256',$token);
    $payload=$pending===null?null:news_seal(json_encode($pending,JSON_THROW_ON_ERROR),"pending:$id:$hash");
    news_query("INSERT INTO email_verifications(subscriber_id,purpose,token_hash,expires_at,pending_data)
        VALUES (?,?,?,DATE_ADD(UTC_TIMESTAMP(), INTERVAL $ttl MINUTE),?)",[$id,$purpose,$hash,$payload]);
    return [(int)db()->lastInsertId(),$token];
}
function news_enqueue(int $id,string $kind,array $token): void {
    [$verification,$plain]=$token;
    $cipher=news_seal($plain,"out:$id:$verification:$kind");
    news_query('INSERT INTO email_queue(subscriber_id,kind,verification_id,payload) VALUES (?,?,?,?)',[$id,$kind,$verification,$cipher]);
    $GLOBALS['news_new'][]=(int)db()->lastInsertId();
}
function news_pending(array $v): array {
    $text=news_seal($v['pending_data'],"pending:{$v['subscriber_id']}:{$v['token_hash']}",true);
    return json_decode($text,true,32,JSON_THROW_ON_ERROR);
}
function news_request(string $action,array $d): array {
    $ok=['message'=>NEWS_PUBLIC];
    if (!empty($d['website'])) return $ok;
    $email=news_email($d);
    $normalized=strtolower($email);
    $purpose=$action==='news.request'?'preferences':'confirm';
    $submission=$action==='news.subscribe';
    if ($submission) {
        if (!news_yes($d['email_consent']??false)) issue('Aceite o recebimento por e-mail para se inscrever.');
        $compact=news_yes($d['compact']??false);
        $input=news_input($compact?[]:$d,!$compact);
        $source=news_source($d);
        // A restrição de unicidade serializa dois envios simultâneos para o mesmo endereço.
        news_query('INSERT INTO subscribers(email,normalized_email) VALUES(?,?) ON DUPLICATE KEY UPDATE id=id',[$email,$normalized]);
    }
    $s=news_one('SELECT * FROM subscribers WHERE normalized_email=? FOR UPDATE',[$normalized]);
    if (!$s || ($purpose==='preferences' && !$s['confirmed_at']) || ($purpose==='confirm' && $s['status']==='active')) return $ok;
    $id=(int)$s['id'];
    $last=news_one('SELECT *,created_at>UTC_TIMESTAMP()-INTERVAL 1 MINUTE AS recent,
        expires_at>UTC_TIMESTAMP() AS valid FROM email_verifications WHERE subscriber_id=? AND purpose=? ORDER BY id DESC LIMIT 1',[$id,$purpose]);
    if ($last && $last['recent']) return $ok;
    $count=news_one('SELECT COUNT(*) AS n FROM email_verifications WHERE subscriber_id=? AND purpose=? AND created_at>UTC_TIMESTAMP()-INTERVAL 1 DAY',[$id,$purpose]);
    if ((int)$count['n']>=6) return $ok;
    $pending=null;
    if ($purpose==='confirm') {
        if ($last && $last['valid'] && !$last['used_at'] && $last['pending_data']) {
            // Reenviar mantém o conteúdo original que ainda aguarda confirmação.
            $pending=news_pending($last);
        } elseif ($submission) {
            $pending=['profile'=>$input,'source'=>$source,'compact'=>$compact];
            // Não altere nenhum dado confirmado na fase pendente, mesmo em reinscrições.
            if ($s['status']==='pending') news_store($id,$input);
            news_query('INSERT INTO email_preferences(subscriber_id) VALUES (?) ON DUPLICATE KEY UPDATE subscriber_id=subscriber_id',[$id]);
            news_query('INSERT INTO subscriber_sources(subscriber_id,source,utm_source,utm_medium,utm_campaign,utm_content,utm_term)
                VALUES (?,?,?,?,?,?,?)',array_merge([$id],array_values($source)));
            news_event($id,'inscricao_solicitada',$source['source']);
        } else return $ok;
    }
    // Uma nova solicitação não invalida enlaces ainda válidos do titular.
    news_enqueue($id,$purpose,news_token($id,$purpose,$pending));
    return $ok;
}
function news_actor(bool $lock=false): ?int {
    $where=[]; $params=[];
    $m=member();
    $session=$_SESSION['cdl_news']??null;
    if ($session && $session['until']>time() && $session['sid']===cdl_session_id()) {
        $where[]='(id=? AND generation=?)';
        $params[]=$session['id']; $params[]=$session['generation'];
    }
    if (!$where && $m) { $where[]='member_id=?'; $params[]=$m['id']; }
    if (!$where) return null;
    $s=news_one("SELECT id FROM subscribers WHERE email<>'' AND (".implode(' OR ',$where).')'.($lock?' FOR UPDATE':''),$params);
    return $s?(int)$s['id']:null;
}
function news_cancel(int $id,string $source): void {
    $s=news_one('SELECT status FROM subscribers WHERE id=? FOR UPDATE',[$id]);
    if (!$s) issue('Contato não encontrado.',404);
    if ($s['status']!=='cancelled') {
        news_consent($id,'email',false,$source);
        news_query("UPDATE subscribers SET status='cancelled',cancelled_at=UTC_TIMESTAMP() WHERE id=?",[$id]);
        news_query('INSERT INTO email_unsubscribes(subscriber_id,source) VALUES (?,?)',[$id,$source]);
        news_event($id,'cancelamento',$source);
    }
    news_query("UPDATE email_verifications SET used_at=UTC_TIMESTAMP(),pending_data=NULL
        WHERE subscriber_id=? AND purpose IN ('confirm','unsubscribe') AND used_at IS NULL",[$id]);
    news_query("UPDATE email_queue SET status='cancelled',payload=NULL WHERE subscriber_id=? AND status='waiting' AND kind<>'preferences'",[$id]);
}
function news_redeem(string $purpose,mixed $token): array {
    $bad='Este link expirou ou já foi usado. Solicite outro link.';
    if (!is_string($token)||!preg_match('/^[a-f0-9]{64}$/D',$token)) issue($bad);
    $hash=hash('sha256',$token);
    $ref=news_one('SELECT subscriber_id FROM email_verifications WHERE token_hash=? AND purpose=?',[$hash,$purpose]);
    if (!$ref) issue($bad);
    $id=(int)$ref['subscriber_id'];
    $s=news_one('SELECT * FROM subscribers WHERE id=? FOR UPDATE',[$id]);
    $v=news_one('SELECT * FROM email_verifications WHERE subscriber_id=? AND token_hash=? AND purpose=?
        AND expires_at>UTC_TIMESTAMP() AND used_at IS NULL FOR UPDATE',[$id,$hash,$purpose]);
    if (!$v || !$s) issue($bad);
    if ($purpose==='unsubscribe') {
        news_cancel($id,'link');
        return ['message'=>'Inscrição por e-mail cancelada. As demais preferências foram mantidas.'];
    }
    if ($purpose==='confirm') {
        if (!$v['pending_data'] || $s['status']==='active') issue($bad);
        $pending=news_pending($v);
        $p=$pending['profile'];
        $returning=(bool)$s['confirmed_at'];
        $compact=$pending['compact']??false;
        // A versão compacta pede apenas a newsletter por e-mail. Preserva o canal de WhatsApp.
        if ($returning && $compact) $p=news_profile($id);
        news_store($id,$p);
        news_query("UPDATE subscribers SET status='active',confirmed_at=UTC_TIMESTAMP(),cancelled_at=NULL,generation=generation+1 WHERE id=?",[$id]);
        ++$s['generation'];
        news_consent($id,'email',true,$pending['source']['source']);
        if (!$compact) news_consent($id,'whatsapp',$p['whatsapp_consent'],$pending['source']['source']);
        news_event($id,'inscricao_confirmada');
        news_query("UPDATE email_verifications SET used_at=UTC_TIMESTAMP(),pending_data=NULL WHERE subscriber_id=? AND used_at IS NULL",[$id]);
        news_enqueue($id,'welcome',news_token($id,'unsubscribe'));
    } else {
        news_query("UPDATE email_verifications SET used_at=UTC_TIMESTAMP() WHERE subscriber_id=? AND purpose='preferences' AND used_at IS NULL",[$id]);
    }
    $_SESSION['cdl_news']=['id'=>$id,'generation'=>$s['generation'],'until'=>time()+1800,'sid'=>cdl_session_id()];
    return news_result($id,$purpose==='confirm'?'Inscrição confirmada. Você já pode completar seu perfil.':'Preferências disponíveis por 30 minutos.');
}
function news_analysis_time(array $data): ?int {
    $at=$data['analytics_at']??null;
    $now=(int)floor(microtime(true)*1000);
    return ($data['analytics_consent']??null)===true && is_int($at) &&
        $at>0 && $at<=$now && $now-$at<180*86400000 ? intdiv($at,1000) : null;
}

function news_api(string $action,array $data): array {
    if ($action==='news.click' && news_analysis_time($data)===null) return ['recorded'=>false];
    return news_atomic(function() use($action,$data) {
        if (in_array($action,['news.subscribe','news.request','news.resend'],true)) return news_request($action,$data);
        if (in_array($action,['news.confirm','news.preferences'],true) || ($action==='news.unsubscribe' && !empty($data['token']))) {
            return news_redeem(substr($action,5),$data['token']??'');
        }
        $id=news_actor(true);
        if ($action==='news.me') return $id?news_result($id):['profile'=>null];
        if (!$id) issue('Solicite o link para gerenciar a inscrição.',403);
        $profile=news_profile($id);
        switch ($action) {
            case 'news.update':
                $p=news_input($data+$profile);
                if ($p['whatsapp']!==$profile['whatsapp'] && !isset($data['whatsapp_consent'])) $p['whatsapp_consent']=false;
                news_store($id,$p);
                if ($p['whatsapp_consent']!==$profile['whatsapp_consent'] || $p['whatsapp']!==$profile['whatsapp']) {
                    news_consent($id,'whatsapp',$p['whatsapp_consent'],'preferences');
                }
                news_event($id,'preferencias_atualizadas');
                return news_result($id,'Preferências atualizadas.');
            case 'news.unsubscribe':
                news_cancel($id,'preferences');
                return ['message'=>'Inscrição por e-mail cancelada.'];
            case 'news.link':
                $m=member();
                if (!$m || !isset($_SESSION['cdl_news']) || (int)$_SESSION['cdl_news']['id']!==$id ||
                    $_SESSION['cdl_news']['until']<=time() || $_SESSION['cdl_news']['sid']!==cdl_session_id() || strcasecmp($m['email'],$profile['email'])!==0) {
                    issue('Confirme o acesso à inscrição e entre com a conta do mesmo endereço de e-mail.',403);
                }
                if ($profile['linked'] || news_one('SELECT id FROM subscribers WHERE member_id=?',[$m['id']])) issue('Vínculo já existente.',409);
                news_query('UPDATE subscribers SET member_id=? WHERE id=?',[$m['id'],$id]);
                news_event($id,'vinculo_confirmado');
                return news_result($id,'Inscrição vinculada à conta.');
            case 'news.unlink':
                news_query('UPDATE subscribers SET member_id=NULL,generation=generation+1 WHERE id=?',[$id]);
                news_event($id,'vinculo_removido');
                unset($_SESSION['cdl_news']);
                return ['profile'=>null,'message'=>'Vínculo removido. A inscrição continua independente.'];
            case 'news.click':
                $product=$data['product']??'';
                if (!is_string($product)||!isset(NEWS_PRODUCTS[$product])) issue('Produto inválido.');
                news_query("INSERT INTO product_interest(subscriber_id,product,origin) VALUES (?,?,'click')
                    ON DUPLICATE KEY UPDATE updated_at=UTC_TIMESTAMP()",[$id,$product]);
                news_event($id,'clique_produto',$product);
                return ['recorded'=>true,'message'=>'Interesse registrado.'];
            case 'news.export':
                return news_detail($id);
            case 'news.delete':
                news_query('DELETE FROM subscribers WHERE id=?',[$id]);
                unset($_SESSION['cdl_news']);
                return ['message'=>'Dados da newsletter excluídos. A conta de membro não foi alterada.'];
            default:
                issue('Ação desconhecida.',404);
        }
    });
}

// Nunca aceite do navegador a conta, o produto ou as datas de um teste.
// A mesma escolha de análise precisa estar válida desde o clique até a medição.
function news_trial_attribution(int $memberId,array $data):void {
    $since=news_analysis_time($data);
    if(!$since || $memberId<1)return;
    news_atomic(static function() use($memberId,$since) {
        $s=news_one("SELECT s.id,s.confirmed_at FROM subscribers s
            JOIN email_preferences p ON p.subscriber_id=s.id
            JOIN cdl_members m ON m.id=s.member_id AND m.email=s.normalized_email
            WHERE s.member_id=? AND m.status='active' AND s.status='active'
            AND s.confirmed_at IS NOT NULL AND p.email_consent=1 FOR UPDATE",[$memberId]);
        if(!$s)return;
        $verified=news_rows("SELECT a.project,a.org_id,a.subject_ref,a.starts_at FROM cdl_access a
            LEFT JOIN cdl_product_grants g ON g.access_id=a.id
            WHERE a.member_id=? AND a.status='active' AND a.profile='Teste'
            AND a.proof IS NOT NULL AND a.subject_ref IS NOT NULL
            AND a.starts_at<=NOW() AND a.expires_at>NOW()
            AND a.expires_at=DATE_ADD(a.starts_at,INTERVAL 360 HOUR)
            AND (a.project='mos' OR (g.mode='trial' AND g.expires_at>NOW()))
            AND EXISTS (SELECT 1 FROM subscriber_events e
                WHERE e.subscriber_id=? AND e.event='clique_produto' AND e.detail=CAST(a.project AS BINARY)
                AND e.created_at>=? AND e.created_at>=FROM_UNIXTIME(?) AND e.created_at<a.starts_at)
            FOR UPDATE",[$memberId,$s['id'],$s['confirmed_at'],$since]);
        foreach($verified as $row){
            $id=implode('|',[$row['project'],$row['org_id'],$row['subject_ref'],$row['starts_at']]);
            news_conversion($memberId,$row['project'],$id,$row['starts_at']);
        }
    });
}

// Somente para chamadas internas de integrações que já autenticaram a ativação.
function news_conversion(int $memberId,string $product,string $externalId,?string $startedAt=null): bool {
    if ($memberId<1 || !isset(NEWS_PRODUCTS[$product]) || trim($externalId)==='') return false;
    return news_atomic(function() use($memberId,$product,$externalId,$startedAt) {
        $s=news_one("SELECT id FROM subscribers WHERE member_id=? AND status='active' FOR UPDATE",[$memberId]);
        if (!$s) return false;
        $proof=hash('sha256',$externalId);
        if (news_one('SELECT id FROM product_conversions WHERE product=? AND proof_hash=?',[$product,$proof])) return false;
        news_query('INSERT INTO product_conversions(subscriber_id,product,proof_hash,created_at) VALUES (?,?,?,COALESCE(?,UTC_TIMESTAMP()))',[$s['id'],$product,$proof,$startedAt]);
        news_query("INSERT INTO subscriber_events(subscriber_id,event,detail,created_at) VALUES (?,'teste_ativado',?,COALESCE(?,UTC_TIMESTAMP()))",[$s['id'],$product,$startedAt]);
        return true;
    });
}

require_once __DIR__.'/news-mail.php';
