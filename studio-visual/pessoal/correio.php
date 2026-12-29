<?php
declare(strict_types=1);
if (!defined('MOS_SPACE_CONTEXT')) { http_response_code(404); exit; }
require_once __DIR__.'/politica-email.php';

const MOS_SITE_FROM = 'acesso@creativedigitallab.com.br';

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
    if (!function_exists('mail') || !filter_var($email, FILTER_VALIDATE_EMAIL)
        || preg_match('/[\x00-\x20\x7f<>,;:]/', $email)
        || !preg_match($recovery ? '/^[0-9]{8}$/D' : '/^[0-9]{6}$/D', $code)) {
        throw new RuntimeException('delivery');
    }
    $subject = $recovery ? 'Marketing OS | Recuperar senha' : 'Marketing OS | Confirme seu e-mail';
    $body = $recovery
        ? 'Para redefinir sua senha no Marketing OS, use o código abaixo na página em que o solicitou.'
        : 'Confirme seu e-mail no Marketing OS com o código abaixo. Os 15 dias começam após a confirmação.';
    $body .= "\r\n\r\n".$code."\r\n\r\nUse em até 10 minutos no mesmo navegador e apenas uma vez."
           . "\r\nNão compartilhe o código. Se você não fez o pedido, ignore este e-mail."
           . "\r\n\r\nCreative Digital Lab\r\n";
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
