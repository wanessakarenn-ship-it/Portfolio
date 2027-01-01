<?php
declare(strict_types=1);

// Rotas de trabalho que o cliente privado do CDA consome. A API do CDA valida o perfil em cada chamada.
// Não delegar cadastros de teste, login, troca de credencial ou vinculação Firebase pelo proxy.
function cdl_cda_allow(string $method, string $path): bool {
    if (strlen($path) > 400) return false;
    [$p, $q] = array_pad(explode('?', $path, 2), 2, null);
    if ($q !== null) {
        if ($method !== 'GET') return false;
        $keys = match ($p) {
            '/performance/visao' => ['cicloId', 'colaboradorId', 'relatorio'],
            '/performance/merito', '/performance/sucessao', '/performance/meu-ciclo',
            '/copilot/contexto' => ['cicloId'],
            default => [],
        };
        $seen = [];
        foreach (explode('&', $q) as $pair) {
            [$key, $v] = array_pad(explode('=', $pair, 2), 2, '');
            if (!in_array($key, $keys, true) || isset($seen[$key])) return false;
            if ($key === 'relatorio' ? $v !== '1' : !preg_match('~^[1-9][0-9]{0,14}$~D', $v)) return false;
            $seen[$key] = true;
        }
    }
    $id = '[1-9][0-9]{0,14}';
    $allowed = match ($method) {
        'GET' => "usuarios(?:/me)?|cargos|competencias|metas|ciclos-desempenho|admin/(?:stats|acessos)|copilot/contexto"
            . "|carreira/(?:competencias|opcoes|trilhas(?:/$id/acoes)?)"
            . "|performance/(?:acesso|merito|sucessao|evolucao|visao|meu-ciclo|minha-equipe|pessoas(?:/$id/historico)?|liderancas(?:/$id(?:/ciclos/$id/comentarios)?)?)",
        'POST' => "copilot|usuarios(?:/importar)?|admin/acessos|metas|competencias|ciclos-desempenho(?:/$id/(?:participantes|encerrar))?"
            . "|avaliacoes/(?:gestor/$id|lideranca|auto)|carreira/(?:trilhas(?:/$id/acoes)?|acoes/$id/eventos)"
            . "|performance/(?:feedback|justificativas|metas|posicionar|pessoas|regras/$id)",
        'PUT' => "(?:metas|competencias|ciclos-desempenho|admin/cadastro|admin/acessos(?:/vinculo)?|performance/pessoas|performance/mapa)/$id",
        'PATCH' => "(?:usuarios|performance/metas)/$id|carreira/trilhas/$id/status",
        'DELETE' => "(?:metas|competencias|ciclos-desempenho|admin/acessos)/$id",
        default => null,
    };
    return $allowed !== null && preg_match("~^/(?:$allowed)$~D", $p) === 1;
}
