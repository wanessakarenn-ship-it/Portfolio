<?php
declare(strict_types=1);
if (!defined('MOS_SPACE_CONTEXT')) { http_response_code(404); exit; }
require_once __DIR__.'/politica-email.php';

const MOS_SITE_FROM = 'acesso@creativedigitallab.com.br';
const MOS_CONFIRM_SUBJECT = 'Marketing OS | Confirme seu e-mail';
const MOS_CONFIRM_INTRO = 'Confirme seu e-mail no Marketing OS com o código abaixo. Os 15 dias começam após a confirmação.';

// Reserve capacity for recovery. Caller holds the private workspace lock.
function mosReserveMail(string $root, bool $recovery): bool {
    $file = $root.'/hosting-mail-counts.json';
    $now = time();
    $day = array_values(array_filter(loadFile($file), static fn($at) => $at > $now - 86400));
    $minute = count(array_filter($day, static fn($at) => $at > $now - 60));
    if (count($day) >= ($recovery ? 95 : 80) || $minute >= ($recovery ? 9 : 7)) return false;
    $day[] = $now;
    persist($file, $day);
    return true;
}

function mosSiteDeliver(string $email, string $code, bool $recovery, ?string $root = null): void {
    if (!preg_match($recovery ? '/^[0-9]{8}$/D' : '/^[0-9]{6}$/D', $code)) {
        throw new RuntimeException('delivery');
    }
    $subject = $recovery ? 'Marketing OS | Recuperar senha' : MOS_CONFIRM_SUBJECT;
    $body = $recovery
        ? 'Para redefinir sua senha no Marketing OS, use o código abaixo na página em que o solicitou.'
        : MOS_CONFIRM_INTRO;
    $body .= "\r\n\r\n".$code."\r\n\r\nUse em até 10 minutos no mesmo navegador e apenas uma vez."
           . "\r\nNão compartilhe o código. Se você não fez o pedido, ignore este e-mail."
           . "\r\n\r\nCreative Digital Lab\r\n";
    // Support older callers during a rolling deployment. conta.php validates this directory.
    if ($root === null) {
        $web = realpath($_SERVER['DOCUMENT_ROOT']);
        if (!$web || dirname($web) === '/') throw new RuntimeException('delivery');
        $root = dirname($web).'/.mos-space-v1';
    }
    mosHostingMail($root, $email, $subject, $body);
}

// An owner-managed preview never writes the live transport or a manually provisioned file.
// The status check reads only file metadata. Authentication happens during an explicit preview.
const MOS_PREVIEW_BOX = '/hostinger-smtp-preview.enc';
const MOS_PREVIEW_KEY = '/hostinger-smtp-preview.key';
const MOS_PREVIEW_CONTEXT = 'marketing-os:preview:v1:'.MOS_SITE_FROM;

function mosPreviewSetup(string $root): ?string {
    if (!MOS_TRIAL_HOSTING || mosGmailActive($root) || !function_exists('openssl_encrypt')
        || !function_exists('openssl_decrypt') || !function_exists('curl_init')
        || !function_exists('curl_version') || !in_array('smtps', curl_version()['protocols'], true)
        || mosHostingTransport($root, false) !== 'local') return null;
    $legacy = $root.'/hostinger-smtp-preview.secret';
    if (is_link($legacy) || file_exists($legacy)) return null;
    $mode = mosHostingTransport($root, true);
    if ($mode === 'local') return 'available';
    return $mode === 'smtp-preview' ? 'configured' : null;
}

function mosPreviewKey(string $root, bool $create): string {
    $file = $root.MOS_PREVIEW_KEY;
    if (is_link($file)) throw new RuntimeException('preview');
    if (!file_exists($file) && $create) persist($file, ['key'=>ticket()]);
    mosCheckSmtpFile($root, @stat($file));
    $key = loadFile($file)['key'] ?? null;
    if (!is_string($key) || !preg_match('/^[0-9a-f]{64}$/D', $key)) throw new RuntimeException('preview');
    return hex2bin($key);
}

function mosValidPreviewPassword(#[\SensitiveParameter] string $value): bool {
    return preg_match('/^.{8,512}$/usD', $value) === 1 && !preg_match('/^\s|\s$|\p{Cc}/uD', $value);
}

// Called only with the owner session, CSRF check, 0077 umask and exclusive root lock.
function mosSavePreview(string $root, #[\SensitiveParameter] array $in): void {
    $setup = mosPreviewSetup($root);
    if (!$setup || $setup !== ($in['expectedSetup'] ?? null))
        fail('A configuração mudou. Atualize o status da prévia.', 409);
    $password = getString($in, 'previewPassword', 2048);
    if (!mosValidPreviewPassword($password)) fail('Confira a senha de aplicativo da Hostinger.');
    $key = mosPreviewKey($root, $setup === 'available');
    $iv = random_bytes(12);
    $encrypted = openssl_encrypt($password, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag, MOS_PREVIEW_CONTEXT);
    if ($encrypted === false || strlen($tag) !== 16) throw new RuntimeException('preview');
    persist($root.MOS_PREVIEW_BOX, ['box'=>base64_encode($iv.$tag.$encrypted)]);
    clearstatcache();
    if (mosPreviewSetup($root) !== 'configured') throw new RuntimeException('preview');
}

function mosOpenPreview(string $root, #[\SensitiveParameter] string $raw): string {
    $box = json_decode($raw, true, 4, JSON_THROW_ON_ERROR);
    $data = base64_decode($box['box'] ?? '', true);
    if ($data === false || strlen($data) < 36) throw new RuntimeException('preview');
    $password = openssl_decrypt(substr($data,28), 'aes-256-gcm', mosPreviewKey($root, false),
        OPENSSL_RAW_DATA, substr($data,0,12), substr($data,12,16), MOS_PREVIEW_CONTEXT);
    if ($password === false || !mosValidPreviewPassword($password)) throw new RuntimeException('preview');
    return $password;
}

// The authenticated owner is the only recipient. No trial, code or recovery record is created.
function mosPreviewConfirmation(string $root, string $ownerEmail, $lock, ?string $expected = null): void {
    if (!MOS_TRIAL_HOSTING || mosGmailActive($root))
        fail('A prévia requer o envio pela hospedagem.', 409);
    if ($expected !== null && (!in_array($expected, ['local','smtp-preview'], true)
        || $expected !== mosHostingTransport($root, true)))
        fail('A configuração mudou. Atualize o status antes de enviar.', 409);
    $file = $root.'/sender-preview-times.json';
    $now = time();
    $day = array_values(array_filter(loadFile($file), static fn($at) => $at > $now - 86400));
    if ($day && max($day) > $now - 300)
        fail('Aguarde cinco minutos entre as prévias. Confira a caixa de entrada e o spam.', 429);
    if (count($day) >= 5)
        fail('Limite de cinco prévias em 24 horas. Tente novamente mais tarde.', 429);
    if (!mosReserveMail($root, false))
        fail('O envio está temporariamente indisponível. Tente mais tarde.', 429);
    $day[] = $now;
    persist($file, $day);
    session_write_close();
    if (!flock($lock, LOCK_UN)) throw new RuntimeException();
    $body = "PRÉVIA DE CONFIRMAÇÃO\r\n\r\n"
          . "Você solicitou este teste pelo painel do Marketing OS. Não é preciso fazer nada. "
          . "Nenhuma conta foi criada e o prazo de teste não começou.\r\n\r\n"
          . "Exemplo da mensagem de cadastro\r\n".MOS_CONFIRM_INTRO
          . "\r\n\r\n[Código ilustrativo, sem validade]\r\n\r\nCreative Digital Lab\r\n";
    try {
        $transport = mosHostingMail($root, $ownerEmail, MOS_CONFIRM_SUBJECT.' (teste)', $body, true, $expected);
    } catch (Throwable) {
        fail('A hospedagem não confirmou o envio. Confira sua caixa antes de tentar novamente.', 503);
    }
    $receipt = ['sent'=>true, 'retryAfter'=>300];
    if ($transport === 'smtp') $receipt['transport'] = 'smtp';
    result($receipt);
}

// Only the server can opt in. $root is the verified private directory from conta.php.
function mosHostingSmtpFile(string $root, bool $preview): ?string {
    $file = $root.'/hostinger-smtp.secret';
    if ($preview) {
        $candidate = $root.'/hostinger-smtp-preview.secret';
        if (is_link($candidate) || file_exists($candidate)) $file = $candidate;
        $box = $root.MOS_PREVIEW_BOX;
        if (is_link($box) || file_exists($box)) {
            if ($file === $candidate || is_link($root.MOS_PREVIEW_KEY)) throw new RuntimeException('preview');
            mosCheckSmtpFile($root, @stat($root.MOS_PREVIEW_KEY));
            $file = $box;
        }
    }
    if (is_link($file)) throw new RuntimeException('transport');
    if (!file_exists($file)) return null;
    if (!is_file($file) || realpath($file) !== $file || !is_readable($file))
        throw new RuntimeException('transport');
    return $file;
}

function mosCheckSmtpFile(string $root, array|false $stat): void {
    if (!$stat || ($stat['mode'] & 0170777) !== 0100600 || $stat['nlink'] !== 1 ||
        $stat['size'] < 1 || $stat['size'] > 4096 || $stat['uid'] !== fileowner($root))
        throw new RuntimeException('transport');
}

// Owner-only configuration hint. Do not read a password, connect or send to check status.
function mosHostingTransport(string $root, bool $preview): string {
    try {
        $file = mosHostingSmtpFile($root, $preview);
        if ($file === null) return function_exists('mail') ? 'local' : 'unavailable';
        mosCheckSmtpFile($root, @stat($file));
        return $file === $root.'/hostinger-smtp.secret' ? 'smtp' : 'smtp-preview';
    } catch (Throwable) {
        return 'unavailable';
    }
}

function mosHostingSmtpPassword(string $root, bool $preview): ?string {
    $file = mosHostingSmtpFile($root, $preview);
    if ($file === null) return null;
    $stream = @fopen($file, 'rb');
    if (!$stream) throw new RuntimeException('transport');
    try {
        $stat = fstat($stream);
        mosCheckSmtpFile($root, $stat);
        $raw = stream_get_contents($stream, 4097);
        if ($raw === false || strlen($raw) !== $stat['size']) throw new RuntimeException('transport');
    } finally {
        fclose($stream);
    }
    if ($file === $root.MOS_PREVIEW_BOX) return mosOpenPreview($root, $raw);
    $password = rtrim($raw, "\r\n");
    if (trim($password) === '' || preg_match('/[\x00\r\n]/', $password)) {
        throw new RuntimeException('transport');
    }
    return $password;
}

function mosHostingerDeliver(#[\SensitiveParameter] string $password, string $to, string $message): void {
    if (!function_exists('curl_init') || !in_array('smtps', curl_version()['protocols'], true))
        throw new RuntimeException('transport');
    $stream = fopen('php://memory', 'w+b');
    if (!$stream) throw new RuntimeException('transport');
    try {
        $smtp = curl_init('smtps://smtp.hostinger.com:465');
        if (!$smtp || fwrite($stream, $message) !== strlen($message) || !rewind($stream))
            throw new RuntimeException('transport');
        $ok = curl_setopt_array($smtp, [
            CURLOPT_USERNAME => MOS_SITE_FROM,
            CURLOPT_PASSWORD => $password,
            CURLOPT_MAIL_FROM => '<'.MOS_SITE_FROM.'>',
            CURLOPT_MAIL_RCPT => ['<'.$to.'>'],
            CURLOPT_UPLOAD => true,
            CURLOPT_INFILE => $stream,
            CURLOPT_INFILESIZE => strlen($message),
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 10,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_PROXY => '',
        ]);
        if (!$ok || curl_exec($smtp) === false || curl_getinfo($smtp, CURLINFO_RESPONSE_CODE) !== 250)
            throw new RuntimeException('delivery');
    } finally {
        unset($smtp);
        fclose($stream);
    }
}

function mosHostingMail(string $root, string $email, string $subject, string $body, bool $preview = false, ?string $expected = null): string {
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\x00-\x20\x7f<>,;:]/', $email)
        || preg_match('/[\x00\r\n]/', $subject)) {
        throw new RuntimeException('delivery');
    }
    $headers = [
        'From' => 'Marketing OS | Creative Digital Lab <'.MOS_SITE_FROM.'>',
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => 'base64',
        'Auto-Submitted' => 'auto-generated',
    ];
    $encoded = chunk_split(base64_encode($body), 76, "\r\n");
    if ($expected !== null && $expected !== mosHostingTransport($root, $preview)) throw new RuntimeException('preview');
    $password = mosHostingSmtpPassword($root, $preview);
    if ($expected !== null && (($expected === 'local') !== ($password === null))) throw new RuntimeException('preview');
    if ($password !== null) {
        $headers['To'] = '<'.$email.'>';
        $headers['Subject'] = $subject;
        $headers['Date'] = gmdate('r');
        $headers['Message-ID'] = '<'.bin2hex(random_bytes(16)).'@creativedigitallab.com.br>';
        $message = '';
        foreach ($headers as $key => $value) $message .= $key.': '.$value."\r\n";
        // A rejected or ambiguous SMTP result must never trigger a second delivery.
        mosHostingerDeliver($password, $email, $message."\r\n".$encoded);
        return 'smtp';
    }
    if (!function_exists('mail') || !@mail($email, $subject, $encoded, $headers)) {
        throw new RuntimeException('delivery');
    }
    return 'local';
}
