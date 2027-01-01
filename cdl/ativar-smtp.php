<?php
declare(strict_types=1);
// Somente na linha de comando da hospedagem. Nunca solicitar a senha por HTTP ou argumento.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
ini_set('display_errors', '0');
ini_set('zend.exception_ignore_args', '1');
umask(0077);
$_SERVER['DOCUMENT_ROOT'] = dirname(__DIR__);
require_once __DIR__.'/bootstrap.php';
require_once __DIR__.'/member-mail.php';

function cdl_terminal_password(): string {
    if (!function_exists('exec') || !stream_isatty(STDIN) || !stream_isatty(STDERR)) {
        throw new RuntimeException('terminal');
    }
    exec('stty -echo 2>/dev/null', $lines, $result);
    if ($result !== 0) throw new RuntimeException('terminal');
    $restore = static function ():void { exec('stty echo 2>/dev/null'); };
    register_shutdown_function($restore);
    try {
        fwrite(STDERR, 'Senha da caixa '.CDL_MEMBER_FROM.' (oculta): ');
        $line = fgets(STDIN, 1027);
        if (!is_string($line) || !str_ends_with($line, "\n")) throw new RuntimeException('password');
        return cdl_member_check_password($line);
    } finally {
        $restore();
        fwrite(STDERR, PHP_EOL);
    }
}

// Reserve the destination exclusively after the authenticated NOOP. No hard links.
function cdl_install_mailbox(string $dir, #[\SensitiveParameter] string $password, bool $prepared): void {
    $file = $dir.'/members-smtp.secret';
    $source = $dir.'/members-smtp.preparar';
    $in = null;
    $out = null;
    $st = null;
    $done = false;
    try {
        if ($prepared) {
            $in = @fopen($source, 'rb');
            if (!$in || !flock($in, LOCK_EX | LOCK_NB) || cdl_member_credential($dir, true) !== $password ||
                @fileinode($source) !== fstat($in)['ino']) throw new RuntimeException('changed');
        }
        $out = @fopen($file, 'xb');
        if (!$out) throw new RuntimeException('install');
        $st = fstat($out);
        if (!$st || ($st['mode'] & 0777) !== 0600 || $st['uid'] !== fileowner($dir) ||
            !flock($out, LOCK_EX)) throw new RuntimeException('write');
        if ($prepared) {
            // Move only the checked file onto our own empty reservation, within the private directory.
            clearstatcache();
            if (is_link($file) || @fileinode($file) !== $st['ino'] || is_link($source) ||
                @fileinode($source) !== fstat($in)['ino'] || !@rename($source, $file)) {
                throw new RuntimeException('changed');
            }
        } elseif (fwrite($out, $password) !== strlen($password) || !fflush($out)) {
            throw new RuntimeException('write');
        }
        $done = cdl_member_credential($dir) === $password;
        if (!$done) throw new RuntimeException('check');
    } finally {
        clearstatcache();
        if (!$done && $st && !is_link($file) && @fileinode($file) === $st['ino']) @unlink($file);
        if ($out) fclose($out);
        if ($in) fclose($in);
    }
}

function cdl_smtp_once(string $dir, string $to): int {
    if (!filter_var($to, FILTER_VALIDATE_EMAIL) || preg_match('/[\x00-\x20\x7f<>,;:]/', $to)) {
        throw new RuntimeException('recipient');
    }
    if (cdl_member_credential($dir) === null) throw new RuntimeException('missing');
    // Exclusive reservation *before* DATA, including uncertain or interrupted attempts.
    $marker = @fopen($dir.'/.members-smtp-teste-unico', 'xb');
    if (!$marker) {
        fwrite(STDERR, "Teste já reservado ou pasta indisponível. Não houve novo envio.\n");
        return 2;
    }
    try {
        $status = cdl_member_delivery($to, 'Creative Digital Lab | Teste de envio SMTP',
            '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><body style="background:#100e17;color:#ede7df;font:16px/1.6 Arial;padding:6%"><p>Creative Digital Lab</p><h1>Teste de envio SMTP</h1><p>Você recebeu a mensagem de teste da área de membros. Nenhuma ação é necessária.</p><p>Seu cadastro, suas preferências e os prazos das plataformas continuam iguais.</p></body></html>',
            true);
        $label = $status === true ? 'aceito' : ($status === null ? 'incerto' : 'recusado');
        fwrite($marker, gmdate('c').' '.$label.PHP_EOL);
        echo 'Resultado SMTP do teste único — '.$label.'. Confira a entrega na caixa de destino.'.PHP_EOL;
        return $status === true ? 0 : 1;
    } finally {
        fclose($marker);
    }
}

try {
    $mode = $argv[1] ?? '';
    $test = $mode === '--teste-unico' && $argc === 3;
    $prepared = $mode === '--preparado' && $argc === 2;
    if ((!$test && !$prepared && $argc !== 1) || getenv('CDL_CONFIG') ||
        config('mode') !== 'live' || config('mail') !== true) throw new RuntimeException('mode');
    $dir = cdl_member_private_dir();
    cdl_member_check_dir($dir);
    if ($test) exit(cdl_smtp_once($dir, $argv[2]));
    $password = cdl_member_credential($dir);
    $install = $password === null;
    if ($prepared) {
        if (!$install) throw new RuntimeException('exists');
        $password = cdl_member_credential($dir, true);
        if ($password === null) throw new RuntimeException('missing');
    } elseif ($install) {
        if (!function_exists('exec')) throw new RuntimeException('terminal');
        $password = cdl_terminal_password();
    }
    if (!function_exists('curl_init') || !in_array('smtps', curl_version()['protocols'], true)) {
        throw new RuntimeException('extension');
    }
    if (cdl_member_submit($password) !== true) throw new RuntimeException('verification');
    if ($install) cdl_install_mailbox($dir, $password, $prepared);
    echo "Conexão SMTP verificada e configuração salva. Nenhuma mensagem foi enviada.\n";
} catch (Throwable $error) {
    $reason = match ($error->getMessage()) {
        'terminal' => 'Entrada oculta indisponível. Use --preparado com o arquivo privado.',
        'missing','credential' => 'Arquivo privado ausente, vazio ou fora das permissões aceitas.',
        'extension' => 'O PHP precisa de cURL com suporte a SMTPS.',
        'verification' => 'Confira a autenticação da caixa e a conexão TLS.',
        'exists' => 'A configuração ativa foi preservada. Nenhuma substituição realizada.',
        'recipient' => 'Use apenas um destinatário de teste autorizado.',
        'changed' => 'O arquivo provisório mudou durante a validação.',
        default => 'Confira o modo de execução e o diretório privado.'
    };
    fwrite(STDERR, 'Configuração não concluída. '.$reason.PHP_EOL);
    exit(1);
}
