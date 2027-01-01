<?php
declare(strict_types=1);

// Caminho relativo à raiz /api do serviço fixo. A identidade e o papel
// continuam sujeitos às verificações do servidor do Lead Intelligence.
function cdl_lead_allow(string $method, string $path, string $mode): bool {
    if (!in_array($mode, ['team', 'trial'], true) || strlen($path) > 4096) return false;
    [$route, $query] = array_pad(explode('?', $path, 2), 2, null);
    $id = '[A-Za-z0-9_-]{1,160}';
    $routes = match ($method) {
        'GET' => [
            'imports', 'leads', "leads/$id(?:/(?:detail|audit-context|audits))?",
            'queues/(?:summary|audit|contact)', 'dashboard', 'reasons', 'karen/config',
            "karen/simulations(?:/$id)?", "knowledge/contents(?:/$id(?:/versions)?)?",
            "studio/agents(?:/$id(?:/versions)?)?", 'whatsapp/lines',
            "whatsapp/conversations(?:/$id(?:/history)?)?",
        ],
        'POST' => [
            'imports/preview', "imports/$id/confirm", "leads/$id/audits",
            "audits/$id/(?:reprocess|review)", "karen/simulations(?:/$id/(?:turns|actions|approvals))?",
            'knowledge/(?:contents|files|retrieve)', "knowledge/contents/$id/state",
            'studio/agents(?:/(?:karen-template|initial-templates))?', "studio/agents/$id/publication",
            "whatsapp/lines/$id", "whatsapp/conversations/$id/(?:analysis|stop)",
        ],
        'PUT' => ["knowledge/contents/$id(?:/agents)?", "studio/agents/$id(?:/activation)?"],
        default => [],
    };
    if ($method === 'GET' && $mode === 'trial') $routes[] = 'trial';
    if ($method === 'POST' && $mode === 'team') $routes[] = "whatsapp/conversations/$id/send";
    if (!$routes || !preg_match('~^/(?:'.implode('|', $routes).')$~D', $route)) return false;
    $history = str_ends_with($route, '/history');
    if ($query === null) return !$history;
    if ($method !== 'GET') return false;
    if ($query === '') return $route === '/knowledge/contents';

    // Chaves sem aliases e valores codificados por URLSearchParams.
    $keys = match ($route) {
        '/leads', '/queues/contact' => ['limit', 'offset'],
        '/queues/audit' => ['limit', 'offset', 'status'],
        '/knowledge/contents' => ['q', 'category', 'status', 'agent_id', 'limit'],
        '/whatsapp/conversations' => ['offset'],
        default => $history ? ['before'] : [],
    };
    $seen = [];
    foreach (explode('&', $query) as $field) {
        if (!preg_match('~^([a-z_]+)=((?:[a-zA-Z0-9_.+*-]|%[A-Fa-f0-9]{2})+)$~D', $field, $pair)) return false;
        $key = $pair[1];
        if (isset($seen[$key]) || !in_array($key, $keys, true)) return false;
        $seen[$key] = true;
        $value = urldecode($pair[2]);
        $valid = match ($key) {
            'limit' => preg_match('/^[1-9][0-9]{0,2}$/D', $value) &&
                (int)$value <= ($route === '/knowledge/contents' ? 200 : 500),
            'offset' => preg_match('/^(?:0|[1-9][0-9]{0,8})$/D', $value),
            'before', 'agent_id' => preg_match("~^$id$~D", $value),
            'status' => in_array($value, $route === '/queues/audit'
                ? ['pending', 'reviewed'] : ['draft', 'approved', 'archived'], true),
            'category' => in_array($value, [
                'text', 'faq', 'policy', 'product', 'service', 'objection', 'approved_answer', 'document',
            ], true),
            'q' => strlen($value) <= 1024 && preg_match('/^[^\x00-\x1f\x7f]+$/uD', $value),
            default => false,
        };
        if (!$valid) return false;
    }
    return true;
}
