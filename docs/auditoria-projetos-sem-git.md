# Auditoria da listagem pública de projetos

Escopo: remover somente um eventual card chamado **Git**, preservar Git/GitHub nas competências e manter o par de projetos principais.

## Base verificada
Branch de origem: `feat/wk-hero-primeira-dobra`, commit `6c34b25718ac53011e3140ba89cec94f8056e087`.

## Resultado
A seção `#projetos` contém como dois destaques:
- Lead Intelligence AI
- Studio Visual

Os demais trabalhos identificados no código são:
- Reconstrução completa do site da BC Energia
- Simulador e integração de leads
- Performance e rastreamento

Não existe no HTML dessa branch um card com o título isolado **Git**. Portanto **nenhum card foi excluído**, porque uma exclusão inventada removeria conteúdo legítimo. O link GitHub dos projetos não é um card chamado Git e continua preservado quando necessário.

O bloco de competências técnicas mantém `Git, GitHub e GitLab`. Nenhum repositório, branch, configuração Git ou integração GitHub/Vercel foi alterado.

## Proteção contra regressões
`tests/portfolio-smoke.mjs` passou a verificar que não existe card de projeto Git, que os dois destaques existem e que Git continua listado nas competências técnicas.

## Dependência de outro trabalho
A branch base tem um teste de imagem do hero intencionalmente bloqueado enquanto `assets/hero-creative-digital-lab.webp` não for incorporado, portanto uma falha desse teste não demonstra regressão na listagem de projetos.

## Publicação
Branch isolada para avaliação. Não fazer merge na produção sem aprovação.
