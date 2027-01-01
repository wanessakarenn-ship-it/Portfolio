<?php
declare(strict_types=1);
// Somente no terminal da hospedagem. Nunca solicitar a senha por HTTP ou argumento.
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

try {
    if ($argc !== 1 || getenv('CDL_CONFIG') || config('mode') !== 'live' || config('mail') !== true) {
        throw new RuntimeException('mode');
    }
    $dir = cdl_member_private_dir();
    cdl_member_check_dir($dir);
    $file = $dir.'/members-smtp.secret';
    $password = cdl_member_credential($dir);
    $install = $password === null;
    if ($install) $password = cdl_terminal_password();
    // Only NOOP over authenticated TLS. No recipient, message or trial.
    if (cdl_member_submit($password) !== true) {
        fwrite(STDERR, "Não foi possível validar o SMTP. Confira a senha, o TLS e o suporte a SMTPS no PHP.\n");
        exit(1);
    }
    if ($install) {
        $tmp = $dir.'/.smtp-'.bin2hex(random_bytes(16));
        $out = @fopen($tmp, 'xb');
        if (!$out) throw new RuntimeException('write');
        try {
            if (fwrite($out, $password) !== strlen($password) || !fflush($out)
                || (fstat($out)['mode'] & 0777) !== 0600) throw new RuntimeException('write');
            // Publish atomically without replacing an existing credential.
            if (!@link($tmp, $file)) throw new RuntimeException('install');
        } finally {
            fclose($out);
            unlink($tmp);
        }
    }
    if (cdl_member_credential($dir) !== $password) throw new RuntimeException('check');
    echo "Conexão SMTP verificada e configuração salva. Nenhuma mensagem foi enviada.\n";
} catch (Throwable) {
    fwrite(STDERR, "Configuração não concluída. Verifique o terminal interativo e a pasta privada do portal.\n");
    exit(1);
}
