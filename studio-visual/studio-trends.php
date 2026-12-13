<?php
// Public RSS only. The topic, page content and project identifier never reach this relay.
declare(strict_types=1);
ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
function stopTrends(int $status): void {
    http_response_code($status);
    echo json_encode(['error'=>'Feed indisponível'],JSON_UNESCAPED_UNICODE);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET');
    stopTrends(405);
}
$geo = $_GET['geo'] ?? '';
if (!is_string($geo) || !in_array($geo, ['BR','PT','US'], true) || count($_GET) !== 1) stopTrends(400);
if (!function_exists('curl_init') || !function_exists('simplexml_load_string')) stopTrends(503);
function serveTrends(string $data): void {
    header('Cache-Control: public, max-age=120');
    echo $data;
    exit;
}
function latestTrends(string $geo): array {
    $buffer = '';
    $ch = curl_init('https://trends.google.com/trending/rss?geo='.$geo);
    curl_setopt_array($ch, [
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_CONNECTTIMEOUT => 12,
        CURLOPT_TIMEOUT => 18,
        CURLOPT_ENCODING => '',
        CURLOPT_USERAGENT => 'StudioVisual/1.0 (+https://creativedigitallab.com.br/studio-visual/)',
        CURLOPT_WRITEFUNCTION => static function ($handle, $chunk) use (&$buffer) {
            if (strlen($buffer)+strlen($chunk)>600000) return 0;
            $buffer .= $chunk;
            return strlen($chunk);
        },
    ]);
    if (!curl_exec($ch) || curl_getinfo($ch,CURLINFO_HTTP_CODE)!==200 || stripos($buffer,'<!DOCTYPE')!==false) throw new RuntimeException();
    $xml = simplexml_load_string($buffer, 'SimpleXMLElement', LIBXML_NONET | LIBXML_NOCDATA | LIBXML_NOERROR | LIBXML_NOWARNING);
    if (!$xml || !isset($xml->channel)) throw new RuntimeException();
    $items = [];
    foreach ($xml->channel->item as $item) {
        $ht = $item->children('https://trends.google.com/trending/rss');
        $name = trim((string)$item->title);
        $published = strtotime((string)$item->pubDate);
        if (!$published || !$name || strlen($name)>400 || $published > time()+300 || $published < time()-86400) continue;
        $items[] = ['name'=>$name, 'at'=>gmdate('c',$published),'traffic'=>substr((string)$ht->approx_traffic,0,30)];
        if (count($items)>=50) break;
    }
    return ['geo'=>$geo, 'fetched'=>gmdate('c'), 'items'=>$items];
}
// One cached copy per region for all users. No logs of topics or addresses.
$cache = null;
try {
    $path = sys_get_temp_dir().'/sv-trends-'.hash('sha256',__FILE__).'-'.$geo.'.json';
    if (!is_link($path)) $cache = @fopen($path, 'c+');
    if ($cache && flock($cache, LOCK_EX)) {
        $data=stream_get_contents($cache, 100000);
        $prev=json_decode((string)$data,true);
        if (is_array($prev) && ($prev['geo']??null)===$geo && isset($prev['fetched']) && strtotime($prev['fetched'])>=time()-600) {
            if (isset($prev['failed'])) stopTrends(503);
            serveTrends($data);
        }
    } else {
        $cache=null;
    }
    try {
        $value = latestTrends($geo);
    } catch (Throwable $fail) {
        $value = ['geo'=>$geo,'fetched'=>gmdate('c',time()-540),'failed'=>true];
    }
    $data = json_encode($value, JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    if ($cache) {
        rewind($cache);
        ftruncate($cache,0);
        fwrite($cache,$data);
        fflush($cache);
        flock($cache,LOCK_UN);
        fclose($cache);
    }
    if (isset($value['failed'])) stopTrends(503);
    serveTrends($data);
} catch (Throwable $e) {
    stopTrends(503);
}

