<?php
declare(strict_types=1);
if (!function_exists('cdl_stage')) { http_response_code(404); exit; }

// Only account creation, recovery and project invitations use this transport.
const CDL_MEMBER_FROM = 'acesso@creativedigitallab.com.br';
const CDL_MEMBER_SMTP = 'smtps://smtp.hostinger.com:465';

function cdl_member_private_dir(): string {
    $web = PHP_SAPI === 'cli' ? dirname(__DIR__) : (realpath($_SERVER['DOCUMENT_ROOT'] ?? '') ?: dirname(__DIR__));
    $dir = dirname($web).'/.cdl-private';
    if (!is_file($dir.'/config.php')) $dir = dirname(__DIR__, 2).'/.cdl-private';
    if (is_link($dir) || realpath($dir) !== $dir || !is_dir($dir) ||
        !is_readable($dir) || !is_file($dir.'/config.php') || is_link($dir.'/config.php') ||
        str_starts_with($dir.'/', $web.'/')) throw new RuntimeException('private');
    return $dir;
}

function cdl_member_check_password(#[\SensitiveParameter] string $value): string {
    $value = preg_replace('/\r?\n\z/', '', $value);
    if (trim($value) === '' || strlen($value) > 1024 || preg_match('/[\x00\r\n]/', $value)) {
        throw new RuntimeException('credential');
    }
    return $value;
}

function cdl_member_check_dir(string $dir): void {
    $mode = @fileperms($dir);
    if ($mode === false || ($mode & 0022) !== 0 || fileowner($dir) !== fileowner($dir.'/config.php')) {
        throw new RuntimeException('private');
    }
}

// Only an absent opt-in file permits the original sendmail path.
function cdl_member_credential(string $dir, bool $prepared = false): ?string {
    if ($prepared && PHP_SAPI !== 'cli') throw new RuntimeException('private');
    $file = $dir.($prepared ? '/members-smtp.preparar' : '/members-smtp.secret');
    clearstatcache(true, $file);
    if (is_link($file)) throw new RuntimeException('credential');
    if (!file_exists($file)) return null;
    cdl_member_check_dir($dir);
    if (!is_file($file) || realpath($file) !== $file) throw new RuntimeException('credential');
    $handle = @fopen($file, 'rb');
    if (!$handle) throw new RuntimeException('credential');
    try {
        $st = fstat($handle);
        if (!$st || !in_array($st['mode'] & 0177777, [0100600,0100400], true)
            || $st['uid'] !== fileowner($dir) || $st['nlink'] !== 1 || $st['size'] > 1026) {
            throw new RuntimeException('credential');
        }
        $value = stream_get_contents($handle, 1027);
        if ($value === false || strlen($value) !== $st['size']) throw new RuntimeException('credential');
        return cdl_member_check_password($value);
    } finally {
        fclose($handle);
    }
}

// A null result means DATA may already have arrived. Never retry via another transport.
function cdl_member_submit(#[\SensitiveParameter] string $password, string $to = '',
                           #[\SensitiveParameter] string $mime = ''): ?bool {
    if (!function_exists('curl_init') || !in_array('smtps', curl_version()['protocols'], true)) return false;
    $curl = curl_init(CDL_MEMBER_SMTP);
    if (!$curl) return false;
    $stream = null;
    try {
        $authenticated = false;
        $offersAuth = false;
        $options = [
            // Keep only the authentication outcome. A public NOOP may also return 250.
            CURLOPT_HEADERFUNCTION => static function ($handle, string $line) use (&$authenticated, &$offersAuth): int {
                if (preg_match('/^250[- ]AUTH[ =]/i', $line)) $offersAuth = true;
                if (!$offersAuth && str_starts_with($line, '250 ')) return 0;
                if (str_starts_with($line, '235 ')) $authenticated = true;
                return strlen($line);
            },
            CURLOPT_USERNAME => CDL_MEMBER_FROM, CURLOPT_PASSWORD => $password,
            CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROXY => '', CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 12
        ];
        if ($to === '' && $mime === '' && PHP_SAPI === 'cli') {
            $options[CURLOPT_CUSTOMREQUEST] = 'NOOP'; // setup only, no envelope or message
        } else {
            if (!filter_var($to, FILTER_VALIDATE_EMAIL) || preg_match('/[\x00-\x20\x7f<>,;:]/', $to) || $mime === '') return false;
            $stream = fopen('php://memory', 'w+b');
            if (!$stream || fwrite($stream, $mime) !== strlen($mime) || !rewind($stream)) return false;
            $options += [
                CURLOPT_MAIL_FROM => '<'.CDL_MEMBER_FROM.'>', CURLOPT_MAIL_RCPT => ['<'.$to.'>'],
                CURLOPT_UPLOAD => true, CURLOPT_INFILE => $stream, CURLOPT_INFILESIZE => strlen($mime)
            ];
        }
        if (!curl_setopt_array($curl, $options)) return false;
        $ok = curl_exec($curl) !== false;
        $code = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        if ($ok && $authenticated && $code === 250) return true;
        if ($code >= 400 && $code < 600) return false;
        return curl_getinfo($curl, CURLINFO_SIZE_UPLOAD_T) > 0 ? null : false;
    } finally {
        unset($curl);
        if (is_resource($stream)) fclose($stream);
    }
}

function cdl_member_delivery(string $to, string $subject, #[\SensitiveParameter] string $html, bool $smtpOnly = false): ?bool {
    if (!filter_var($to, FILTER_VALIDATE_EMAIL) || preg_match('/[\x00-\x20\x7f<>,;:]/', $to)
        || preg_match('/[\x00\r\n]/', $subject)) return false;
    if (cdl_stage()) return !$smtpOnly && send_cdl($to, $subject, $html);
    if (config('mode') !== 'live' || config('mail') !== true) return false;
    try {
        $password = cdl_member_credential(cdl_member_private_dir());
        if ($password === null) return !$smtpOnly && send_cdl($to, $subject, $html);
        $id = bin2hex(random_bytes(16));
        $mime = implode("\r\n", [
            'From: Creative Digital Lab <'.CDL_MEMBER_FROM.'>', 'To: <'.$to.'>',
            'Subject: =?UTF-8?B?'.base64_encode($subject).'?=', 'Date: '.gmdate('r'),
            'Message-ID: <'.$id.'@creativedigitallab.com.br>', 'Auto-Submitted: auto-generated',
            'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8',
            'Content-Transfer-Encoding: base64', '', chunk_split(base64_encode($html), 76, "\r\n")
        ]);
        $status = cdl_member_submit($password, $to, $mime);
        error_log('CDL SMTP '.($status === null ? 'uncertain' : ($status ? 'accepted' : 'failed')).' '.$id);
        return $status;
    } catch (Throwable) {
        error_log('CDL: falha na configuração de envio de membros.');
        return false;
    }
}
