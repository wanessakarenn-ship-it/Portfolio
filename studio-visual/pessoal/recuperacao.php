<?php
declare(strict_types=1);
if (!defined('MOS_SPACE_CONTEXT')) { http_response_code(404); exit; }

// Resolve the existing principal from private records. Never take an account
// path, a role, or a delivery destination from a recovery request.
function mosRecoveryAccount(string $root, array $owner, string $email): ?array {
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\x00-\x20\x7f<>,;:]/', $email)) return null;
    if ($owner && !isset($owner['trialId']) && hash_equals($owner['email'], $email)) {
        $path = $root.'/owner.json';
        if (empty($owner['emailVerifiedAt']) && (MOS_APPROVAL_EXPIRY <= time() ||
            !hash_equals(MOS_OWNER_APPROVAL, hash('sha256', $owner['email'])))) return null;
        $user = $owner;
    } else {
        $user = mosLookupTrial($root, $email);
        if (!$user || empty($user['emailVerifiedAt']) || mosTrialExpired($user)) return null;
        $path = mosTrialDir($root, $user['trialId']).'/trial.json';
    }
    if (!is_file($path) || is_link($path)) throw new RuntimeException();
    return [$path, $user];
}

function mosRecoveryTag(array $user): string {
    return hash('sha256', 'recovery:'.($user['trialId'] ?? 'owner').':'.$user['version'].':'.$user['email']);
}

function mosRecoverySend(string $root, array $owner, string $email, $lock): void {
    $start = hrtime(true);
    blockAttempts($root.'/recovery-requests.json', true);
    $account = mosRecoveryAccount($root, $owner, $email);
    $logFile = $root.'/recovery-limits.json';
    $log = array_values(array_filter(loadFile($logFile), static fn($r) => $r['at'] > time() - 3600));
    $key = hash('sha256', 'recipient:'.$email);
    $recent = array_filter($log, static fn($r) => $r['id'] === $key);
    $send = $account && count($recent) < 4 &&
        (!$recent || max(array_column($recent, 'at')) <= time() - MOS_CODE_RETRY) && mosReserveMail($root, true);
    if ($send) {
        [, $user] = $account;
        $nonce = ticket();
        $tag = mosRecoveryTag($user);
        $pin = str_pad((string)random_int(0, 99999999), 8, '0', STR_PAD_LEFT);
        $entry = ['nonce'=>$nonce, 'tag'=>$tag, 'hash'=>mosCodeHash($root, $tag, $nonce, $pin),
                  'browser'=>hash('sha256', session_id()), 'expires'=>time()+MOS_CODE_TTL, 'tries'=>MOS_CODE_TRIES];
        $log[] = ['at'=>time(), 'id'=>$key, 'nonce'=>$nonce];
        persist($logFile, $log);
    }
    session_write_close();
    if (!flock($lock, LOCK_UN)) throw new RuntimeException();
    if ($send) {
        $delivered = false;
        try {
            mosSiteDeliver($user['email'], $pin, true, $root);
            $delivered = true;
        } catch (Throwable $ignored) {
            // Do not expose addresses, tokens, or account existence in responses or logs.
            error_log('Marketing OS: recovery mail unavailable');
        }
        if ($delivered) {
            if (!flock($lock, LOCK_EX)) throw new RuntimeException();
            clearstatcache();
            $latest = array_filter(loadFile($logFile), static fn($r) => $r['id'] === $key);
            if ($latest && hash_equals(end($latest)['nonce'], $nonce)) {
                $file = $root.'/recovery-codes.json';
                $codes = array_filter(loadFile($file), static fn($r) => $r['expires'] > time());
                $codes[$key] = $entry;
                persist($file, $codes);
            }
            if (!flock($lock, LOCK_UN)) throw new RuntimeException();
        }
    }
    // Apply the same response and minimum latency to invalid and throttled addresses.
    $delay = random_int(600000, 800000) - intdiv(hrtime(true) - $start, 1000);
    if ($delay > 0) usleep($delay);
    result(['sent'=>true, 'retryAfter'=>MOS_CODE_RETRY, 'expiresIn'=>MOS_CODE_TTL], 202);
}

function mosResetByEmail(string $root, array $owner, string $email, array $in): void {
    blockAttempts($root.'/recovery-checks.json', true);
    $file = $root.'/recovery-codes.json';
    $codes = loadFile($file);
    $key = hash('sha256', 'recipient:'.$email);
    $entry = $codes[$key] ?? null;
    $account = mosRecoveryAccount($root, $owner, $email);
    $problem = 'Confira o último código recebido ou solicite outro neste navegador.';
    if (!$account || !$entry || $entry['expires'] <= time() || $entry['tries'] < 1 ||
        !hash_equals($entry['browser'], hash('sha256', session_id())) ||
        !hash_equals($entry['tag'], mosRecoveryTag($account[1]))) fail($problem, 422);
    $pin = trim(getString($in, 'code', 32));
    if (!preg_match('/^[0-9]{8}$/D', $pin) ||
        !hash_equals($entry['hash'], mosCodeHash($root, $entry['tag'], $entry['nonce'], $pin))) {
        if (--$codes[$key]['tries'] <= 0) unset($codes[$key]);
        persist($file, $codes);
        fail($problem, 422);
    }
    [$path, $user] = $account;
    $next = getString($in, 'recovery', 64);
    if (!preg_match('/^[a-f0-9]{64}$/D', $next) || hash_equals($user['recovery'], $next))
        fail('Gere um novo código de recuperação.');
    $user['password'] = newPassword(getString($in, 'password', 512));
    $user['recovery'] = $next;
    $user['version'] = ticket();
    $user['emailVerifiedAt'] ??= time();
    // Persist only this principal under the root lock. The new version invalidates
    // prior sessions and any outstanding recovery challenge, even if cleanup fails.
    unset($codes[$key]);
    persist($file, $codes);
    persist($path, $user);
    $_SESSION = [];
    session_destroy();
    result(['changed'=>true]);
}
