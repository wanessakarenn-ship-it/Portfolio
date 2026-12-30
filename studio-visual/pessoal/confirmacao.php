<?php
declare(strict_types=1);
if (!defined('MOS_SPACE_CONTEXT')) { http_response_code(404); exit; }
require_once __DIR__.'/gmail.php';
require_once __DIR__.'/correio.php';

const MOS_CODE_TTL = 600;
const MOS_CODE_RETRY = 60;
const MOS_CODE_TRIES = 5;

function mosGmailActive(string $root): bool {
    $file = $root.'/trial-sender.enc';
    if (is_link($file)) throw new RuntimeException();
    return is_file($file);
}

function mosMailActive(string $root): bool {
    return mosGmailActive($root) || MOS_TRIAL_HOSTING;
}

// A lost credential after activation must never re-enable unverified signups.
function mosMailRequired(string $root): bool {
    return mosMailActive($root) || file_exists($root.'/trial-mail-required.json');
}

// Private files share the account API's 0077 umask and the lock outside public_html.
function mosMailKey(string $root): string {
    $file = $root.'/trial-mail.key';
    if (is_link($file)) throw new RuntimeException();
    if (!is_file($file)) {
        if (mosGmailActive($root)) throw new RuntimeException();
        persist($file, ['key'=>ticket()]);
    }
    $key = hex2bin(loadFile($file)['key']);
    if (!$key || strlen($key) !== 32) throw new RuntimeException();
    return $key;
}

function mosSealSender(string $root, string $password): array {
    $iv = random_bytes(12);
    $value = openssl_encrypt($password, 'aes-256-gcm', mosMailKey($root), OPENSSL_RAW_DATA,
        $iv, $tag, MOS_MAIL_FROM);
    if ($value === false) throw new RuntimeException();
    return ['iv'=>bin2hex($iv), 'tag'=>bin2hex($tag), 'value'=>base64_encode($value)];
}

function mosOpenSender(string $root, array $box): string {
    $iv = hex2bin($box['iv']);
    $tag = hex2bin($box['tag']);
    if (strlen($iv) !== 12 || strlen($tag) !== 16) throw new RuntimeException();
    $password = openssl_decrypt(base64_decode($box['value'], true), 'aes-256-gcm', mosMailKey($root),
        OPENSSL_RAW_DATA, $iv, $tag, MOS_MAIL_FROM);
    if ($password === false || strlen($password) !== 16) throw new RuntimeException();
    return $password;
}

// No passwords or plaintext codes in the public signup records. The two purposes are disjoint.
function mosCodeId(string $email, bool $setup): string {
    return hash('sha256', ($setup ? 'sender:' : 'trial:').$email);
}

function mosCodeHash(string $root, string $id, string $nonce, string $code): string {
    return hash_hmac('sha256', 'mos-code:'.$id.':'.$nonce.':'.session_id().':'.$code, mosMailKey($root));
}

function mosCurrentCodes(string $root): array {
    $records = loadFile($root.'/trial-codes.json');
    return array_filter($records, static fn($r) => $r['expires'] > time());
}

function mosIssueCode(string $root, string $email, $lock, ?string $candidate = null): void {
    $setup = $candidate !== null;
    if ($setup && $email !== MOS_MAIL_FROM) throw new RuntimeException();
    $now = time();
    $id = mosCodeId($email, $setup);
    $limits = $root.'/trial-mail-limits.json';
    $log = array_values(array_filter(loadFile($limits), static fn($r) => $r['at'] > time() - 86400));
    $recent = array_filter($log, static fn($r) => $r['id'] === $id && $r['at'] > time() - 3600);
    if ($recent && max(array_column($recent, 'at')) > $now - MOS_CODE_RETRY)
        fail('Aguarde um minuto antes de pedir outro código.', 429);
    if (count($recent) >= 5 || count($log) >= ($setup ? 410 : 400))
        fail('Limite de envios atingido. Tente novamente mais tarde.', 429);
    if ($setup) blockAttempts($root.'/sender-attempts.json', true);
    $siteMail = !$setup && MOS_TRIAL_HOSTING && !mosGmailActive($root);
    if ($siteMail && !mosReserveMail($root, false))
        fail('O envio de códigos está temporariamente indisponível. Seu teste ainda não começou.', 429);
    $password = $siteMail ? null : ($candidate ?? mosOpenSender($root, loadFile($root.'/trial-sender.enc')));
    $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $nonce = ticket();
    $entry = ['nonce'=>$nonce, 'hash'=>mosCodeHash($root, $id, $nonce, $code),
              'browser'=>hash('sha256', session_id()),
              'expires'=>$now + MOS_CODE_TTL, 'tries'=>MOS_CODE_TRIES];
    if ($setup) $entry['sender'] = mosSealSender($root, $password);
    $log[] = ['id'=>$id, 'at'=>$now, 'nonce'=>$nonce];
    persist($limits, $log);
    // Never serialize all workspace operations behind a remote SMTP request.
    session_write_close();
    if (!flock($lock, LOCK_UN)) throw new RuntimeException();
    $error = null;
    try {
        if ($siteMail) mosSiteDeliver($email, $code, false, $root);
        else mosGmailDeliver($password, $email, mosMailContent($email, $code, $setup));
    } catch (Throwable $e) {
        $error = $e->getMessage();
    }
    if (!flock($lock, LOCK_EX)) throw new RuntimeException();
    clearstatcache();
    $log = loadFile($limits);
    $latest = array_values(array_filter($log, static fn($r) => $r['id'] === $id));
    if (!$latest || end($latest)['nonce'] !== $nonce) fail('Use a solicitação mais recente.', 409);
    if ($error !== null) {
        // A failed delivery must not invalidate an earlier code or replace a working sender.
        if ($setup && $error === 'credentials') fail('O Gmail recusou a senha de app. Confira a conta e a senha gerada pelo Google.', 422);
        if ($setup && $error === 'transport') fail('O servidor precisa de suporte a SMTP com TLS no cURL.', 503);
        if ($setup) fail('O Gmail não confirmou o envio. Confira a senha de app e a conexão SMTP antes de tentar novamente.', 503);
        fail('Não foi possível enviar o código. Aguarde um minuto e tente novamente. Seu teste ainda não começou.', 503);
    }
    $codes = mosCurrentCodes($root);
    $codes[$id] = $entry;
    persist($root.'/trial-codes.json', $codes);
    result(['sent'=>true, 'retryAfter'=>MOS_CODE_RETRY, 'expiresIn'=>MOS_CODE_TTL], 202);
}

function mosConsumeCode(string $root, string $email, string $code, bool $setup = false): array {
    $id = mosCodeId($email, $setup);
    $codes = mosCurrentCodes($root);
    $entry = $codes[$id] ?? null;
    if (!$entry || $entry['tries'] < 1) fail('Peça um novo código para confirmar o e-mail.', 422);
    if (!hash_equals($entry['browser'], hash('sha256', session_id())))
        fail('Use o navegador em que pediu o código ou solicite outro aqui.', 422);
    if (!preg_match('/^[0-9]{6}$/D', $code)
        || !hash_equals($entry['hash'], mosCodeHash($root, $id, $entry['nonce'], $code))) {
        if (--$codes[$id]['tries'] === 0) unset($codes[$id]);
        persist($root.'/trial-codes.json', $codes);
        fail(isset($codes[$id]) ? 'Código incorreto. Use o último código neste navegador.' :
            'Limite de tentativas atingido. Peça um novo código.', 422);
    }
    unset($codes[$id]);
    persist($root.'/trial-codes.json', $codes);
    return $entry;
}

// Only reached after the owner session and anti-CSRF checks.
function mosManageSender(string $root, string $action, array $in, $lock): void {
    if ($action === 'trialSenderTest') {
        $candidate = preg_replace('/\s+/u', '', getString($in, 'appPassword', 64));
        if (!preg_match('/^[a-zA-Z0-9]{16}$/D', $candidate))
            fail('Use a senha de app de 16 caracteres gerada pelo Google.');
        mosIssueCode($root, MOS_MAIL_FROM, $lock, $candidate);
    }
    if ($action === 'trialSenderEnable') {
        $entry = mosConsumeCode($root, MOS_MAIL_FROM, trim(getString($in, 'code', 12)), true);
        mosOpenSender($root, $entry['sender']);
        persist($root.'/trial-mail-required.json', ['required'=>true]);
        persist($root.'/trial-sender.enc', $entry['sender']);
    }
    $siteMail = MOS_TRIAL_HOSTING && !mosGmailActive($root);
    $state = ['active'=>mosMailActive($root), 'from'=>$siteMail ? MOS_SITE_FROM : MOS_MAIL_FROM,
              'required'=>mosMailRequired($root)];
    if ($siteMail) {
        $state['hosting'] = true;
        if (function_exists('mosHostingTransport')) {
            $state['deliveryTransport'] = mosHostingTransport($root, false);
            $state['previewTransport'] = mosHostingTransport($root, true);
            if (function_exists('mosPreviewSetup')) {
                $setup = mosPreviewSetup($root);
                if ($setup !== null) $state['previewSetup'] = $setup;
            }
        }
    }
    result($state);
}
