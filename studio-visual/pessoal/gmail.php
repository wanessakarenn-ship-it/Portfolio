<?php
declare(strict_types=1);

if (!defined('MOS_SPACE_CONTEXT')) { http_response_code(404); exit; }

const MOS_MAIL_FROM = 'creativedigitallabwanessakaren@gmail.com';

// The SMTP account, envelope and From header always use the same address.
function mosMailContent(string $to, string $code, bool $setup): string {
    if (!filter_var($to, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n<>]/', $to)
        || !preg_match('/^[0-9]{6}$/D', $code) || ($setup && $to !== MOS_MAIL_FROM)) {
        throw new InvalidArgumentException();
    }
    $subject = $setup ? 'Marketing OS | Confirme o remetente' : 'Marketing OS | Confirme seu e-mail';
    $body = $setup
        ? "Use este código em Testes grátis para ativar o envio de confirmações no Marketing OS."
        : "Para iniciar seu teste grátis do Marketing OS, digite este código na tela de cadastro.";
    $body .= "\r\n\r\n".$code."\r\n\r\nO código vale por 10 minutos e só pode ser usado uma vez.";
    if (!$setup) $body .= " Seus 15 dias começam quando você confirmar o e-mail.";
    $body .= "\r\n\r\nSe você não fez essa solicitação, ignore a mensagem. Não compartilhe o código."
           . "\r\n\r\nCreative Digital Lab\r\n";
    return implode("\r\n", [
        'From: Marketing OS | Creative Digital Lab <'.MOS_MAIL_FROM.'>',
        'To: <'.$to.'>',
        'Date: '.gmdate('r'),
        'Message-ID: <'.ticket().'@creativedigitallab.com.br>',
        'Subject: '.$subject,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        'Auto-Submitted: auto-generated',
        '',
        chunk_split(base64_encode($body), 76, "\r\n"),
    ]);
}

function mosGmailDeliver(string $password, string $to, string $message): void {
    if (!function_exists('curl_init') || !in_array('smtps', curl_version()['protocols'], true)) {
        throw new RuntimeException('transport');
    }
    $smtp = curl_init('smtps://smtp.gmail.com:465');
    $stream = fopen('php://memory', 'w+b');
    if (!$smtp || !$stream || fwrite($stream, $message) !== strlen($message) || !rewind($stream)) {
        throw new RuntimeException('transport');
    }
    try {
        $ok = curl_setopt_array($smtp, [
            CURLOPT_USERNAME => MOS_MAIL_FROM,
            CURLOPT_PASSWORD => $password,
            CURLOPT_MAIL_FROM => '<'.MOS_MAIL_FROM.'>',
            CURLOPT_MAIL_RCPT => ['<'.$to.'>'],
            CURLOPT_UPLOAD => true,
            CURLOPT_INFILE => $stream,
            CURLOPT_INFILESIZE => strlen($message),
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_CONNECTTIMEOUT => 6,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
        ]);
        if (!$ok || curl_exec($smtp) === false || curl_getinfo($smtp, CURLINFO_RESPONSE_CODE) !== 250) {
            throw new RuntimeException(curl_errno($smtp) === 67 /* CURLE_LOGIN_DENIED */ ? 'credentials' : 'delivery');
        }
    } finally {
        unset($smtp);
        fclose($stream);
    }
}
