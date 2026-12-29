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

function mosSiteDeliver(string $email, string $code, bool $recovery): void {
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
    mosHostingMail($email, $subject, $body);
}

// The authenticated owner is the only recipient. No trial, code or recovery record is created.
function mosPreviewConfirmation(string $root, string $ownerEmail, $lock): void {
    if (!MOS_TRIAL_HOSTING || mosGmailActive($root))
        fail('A prévia requer o envio pela hospedagem.', 409);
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
        mosHostingMail($ownerEmail, MOS_CONFIRM_SUBJECT.' (teste)', $body);
    } catch (Throwable) {
        fail('A hospedagem não confirmou o envio. Confira sua caixa antes de tentar novamente.', 503);
    }
    result(['sent'=>true, 'retryAfter'=>300]);
}

function mosHostingMail(string $email, string $subject, string $body): void {
    if (!function_exists('mail') || !filter_var($email, FILTER_VALIDATE_EMAIL)
        || preg_match('/[\x00-\x20\x7f<>,;:]/', $email)) {
        throw new RuntimeException('delivery');
    }
    $headers = [
        'From' => 'Marketing OS | Creative Digital Lab <'.MOS_SITE_FROM.'>',
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => 'base64',
        'Auto-Submitted' => 'auto-generated',
    ];
    if (!@mail($email, $subject, chunk_split(base64_encode($body), 76, "\r\n"), $headers)) {
        throw new RuntimeException('delivery');
    }
}
