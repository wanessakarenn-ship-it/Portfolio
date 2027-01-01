<?php
declare(strict_types=1);

// This adapter runs inside conta.php after origin, client and session checks.
if (!defined('MOS_SPACE_CONTEXT')) { http_response_code(404); exit; }
if (!is_readable(dirname(__DIR__,2).'/cdl/bootstrap.php')) {
    fail('A Área de membros está indisponível. Tente novamente em instantes.', 503);
}
require_once dirname(__DIR__,2).'/cdl/bootstrap.php';

function mosCdlIdentity(array $in): array {
    if (!config('enabled')) fail('A Área de membros está indisponível.', 503);
    $member = member();
    $sid = cdl_session_id();
    if (!$member || $sid < 1 || empty($member['email'])) {
        fail('Entre na sua conta da Creative Digital Lab.', 401);
    }
    if (!cdl_csrf_valid(getString($in,'cdlCsrf',256))) {
        fail('Atualize a Área de membros e tente novamente.', 403);
    }
    return [$member, $sid];
}

// A revoked link or central session cannot be reused with a fresh CDL cookie.
function mosCdlAttached(array $user): bool {
    $attachment = $_SESSION['cdl'];
    $subject = $user['trialId'] ?? 'owner';
    return config('enabled') && ($attachment['subject'] ?? null) === $subject
        && is_int($attachment['session'] ?? null)
        && $attachment['session'] > 0
        && $attachment['session'] === cdl_session_id()
        && cdl_mos_valid($subject, $user['version'], $attachment['session']);
}

// Both sessions are active. Neither the workspace nor its permissions come from the browser.
function mosCdlLink(array $user, array $in): never {
    [$member, $sid] = mosCdlIdentity($in);
    if (($in['confirm'] ?? null) !== true) {
        fail('Confirme a vinculação das contas.', 422);
    }
    if (!hash_equals(strtolower(trim($user['email'])), strtolower(trim($member['email'])))) {
        fail('Entre no Marketing OS e na Área de membros com o mesmo e-mail.', 409);
    }
    $subject = $user['trialId'] ?? 'owner';
    cdl_bind_mos($subject, $user['version'], mosTrialDeadline($user), $user['startedAt'] ?? null);
    $_SESSION['cdl'] = ['session'=>$sid, 'subject'=>$subject];
    result(['ok'=>true]);
}

function mosCdlEnter(string $home, array $owner, array $in): never {
    [, $sid] = mosCdlIdentity($in);
    $subject = cdl_mos_subject();
    if (!$subject) fail('Vincule sua conta do Marketing OS primeiro.', 403);

    // The root lock already held by conta.php serializes account and access changes.
    if ($subject === 'owner') {
        $user = $owner;
    } else {
        if (!preg_match('/^[0-9a-f]{16}$/D', $subject) || !is_dir($home.'/trials/'.$subject)) {
            fail('Acesso ao Marketing OS indisponível.', 403);
        }
        $user = mosTrialAccount(mosTrialDir($home, $subject));
    }
    if (!$user || ($user['trialId'] ?? 'owner') !== $subject
        || mosTrialExpired($user) || !cdl_mos_valid($subject, $user['version'], $sid)) {
        fail('Confira seu acesso ao Marketing OS na Área de membros.', 403);
    }
    if (isset($_SESSION['owner']) && ($_SESSION['last'] ?? 0) > time()-3600
        && ($_SESSION['born'] ?? 0) > time()-43200
        && ($_SESSION['trial'] ?? 'owner') !== $subject) {
        fail('Saia da outra conta do Marketing OS antes de continuar.', 409);
    }
    sessionFor($user);
    $_SESSION['cdl'] = ['session'=>$sid, 'subject'=>$subject];
    result(['ok'=>true]);
}
