<?php
// MCP sem estado. Apenas um catálogo estático, sem sessão e sem chamadas externas.
declare(strict_types=1);

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Content-Type: application/json; charset=utf-8');

function finishHttp(int $status): void {
    http_response_code($status);
    exit;
}

function reply($id, array $body, int $status = 200): void {
    http_response_code($status);
    echo json_encode(['jsonrpc' => '2.0', 'id' => $id] + $body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function errorRpc($id, int $code, string $message, int $status = 200): void {
    reply($id, ['error' => ['code' => $code, 'message' => $message]], $status);
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? null;
if ($origin !== null && !in_array($origin, ['https://creativedigitallab.com.br', 'https://www.creativedigitallab.com.br'], true)) {
    finishHttp(403);
}
$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'POST') {
    header('Allow: POST');
    finishHttp(405);
}

$versions = ['2025-11-25', '2025-06-18', '2025-03-26'];
if (isset($_SERVER['HTTP_MCP_PROTOCOL_VERSION']) && !in_array($_SERVER['HTTP_MCP_PROTOCOL_VERSION'], $versions, true)) {
    finishHttp(400);
}
if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
    finishHttp(415);
}
$limit = 32768;
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) finishHttp(413);
$raw = file_get_contents('php://input', false, null, 0, $limit + 1);
if ($raw === false || strlen($raw) > $limit) finishHttp(413);
$request = json_decode($raw, false, 32);
if (json_last_error() !== JSON_ERROR_NONE) errorRpc(null, -32700, 'JSON inválido.', 400);
if (!is_object($request) || ($request->jsonrpc ?? null) !== '2.0') errorRpc(null, -32600, 'Requisição inválida.', 400);
$id = $request->id ?? null;
if (property_exists($request, 'id') && !is_int($id) && !is_string($id)) errorRpc(null, -32600, 'Identificador inválido.', 400);
if (!is_string($request->method ?? null)) {
    if ($id !== null && (isset($request->result) || isset($request->error))) finishHttp(202);
    errorRpc($id, -32600, 'Método inválido.', 400);
}
if ($id === null) finishHttp(202);
$params = $request->params ?? new stdClass();
if (!is_object($params)) errorRpc($id, -32602, 'Parâmetros inválidos.');

$tool = [
    'name' => 'consultar_catalogo',
    'description' => 'Lista os serviços, os projetos, os contatos e os artigos públicos do Creative Digital Lab.',
    'inputSchema' => ['type' => 'object', 'properties' => new stdClass(), 'additionalProperties' => false],
    'annotations' => ['readOnlyHint' => true, 'destructiveHint' => false, 'openWorldHint' => false]
];

switch ($request->method) {
    case 'initialize':
        $requested = $params->protocolVersion ?? null;
        reply($id, ['result' => [
            'protocolVersion' => in_array($requested, $versions, true) ? $requested : $versions[0],
            'capabilities' => ['tools' => ['listChanged' => false]],
            'serverInfo' => ['name' => 'br.com.creativedigitallab/catalogo', 'title' => 'Creative Digital Lab', 'version' => '1.0.0']
        ]]);
        break;
    case 'ping':
        reply($id, ['result' => new stdClass()]);
        break;
    case 'tools/list':
        reply($id, ['result' => ['tools' => [$tool]]]);
        break;
    case 'tools/call':
        $args = property_exists($params, 'arguments') ? $params->arguments : new stdClass();
        if (($params->name ?? null) !== $tool['name'] || !is_object($args) || count((array)$args)) {
            errorRpc($id, -32602, 'Use consultar_catalogo sem argumentos.');
        }
        $catalogue = file_get_contents(__DIR__ . '/../llms.txt');
        if ($catalogue === false) errorRpc($id, -32603, 'Catálogo indisponível.', 500);
        reply($id, ['result' => ['content' => [['type' => 'text', 'text' => $catalogue]]]]);
        break;
    default:
        errorRpc($id, -32601, 'Método não disponível.');
}
