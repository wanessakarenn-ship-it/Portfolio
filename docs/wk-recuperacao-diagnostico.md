# Diagnóstico antes da recuperação visual — WK
Data: 2 de dezembro de 2026

## Referências e isolamento
- Produção oficial indicada: https://portfolio-wanessa-sigma.vercel.app/
- Repositório: https://github.com/wanessakarenn-ship-it/Portfolio
- Branch principal `main`: commit `0a6dc4f4c242a41ce7c03a29b6ddec0edae4073f` no inventário inicial.
- Base de recuperação: `feat/wk-structural-v3` em `ded69b560ffb3c0811c41b78370b7d247fa05c50`.
- Branch isolada: `fix/wk-recuperacao-visual`. Sem reset, force push ou merge.
- A API do GitHub registra deployments Vercel tanto para main quanto para a branch de prévia. Ela **não confirma** qual branch está configurada como Production Branch no painel; é necessária inspeção autorizada das configurações Vercel para confirmar isso.

## Comparação com estados históricos
- `main`: HTML estático sem CSS WK externo; seção de projetos sem o novo par de cards principais.
- `feat/wk-studio-visual-demo-v58`: camadas `wk-identity-v21`, `wk-editorial-v24`, `wk-visual-v25` e `wk-reference-v30` em paralelo.
- `feat/wk-redesign-referencia-v31` e `feat/wk-redesign-escritorio-v32`: adicionaram um quinto stylesheet e a apresentação fotográfica.
- `feat/wk-structural-v3`: substituiu as cinco referências por um único arquivo `wk-design-system-v3.css`, **mas reuniu o conteúdo integral e várias sobrescritas sucessivas**. Isso simplifica as importações sem resolver necessariamente a cascata.

## Inventário CSS existente na base
- Tamanho aproximado: 101797 caracteres, 779 ocorrências de `!important`.
- Ocorrências de `hero`: 162
- Ocorrências de `wk-reference`: 81
- Ocorrências de `wk-expertise`: 33
- Ocorrências de `wk-redesign-project`: 54
- Ocorrências de `#projetos`: 143
- Há regras para hero e cards de projetos em diferentes blocos do mesmo arquivo; há propriedades de fundo, dimensão e tipografia redefinidas com `!important`.
- O HTML ainda contém a ilustração de aurora SVG no hero, que é visualmente suprimida em versões posteriores; ocupa espaço de manutenção sem cumprir função atual.
- O bloco de projetos conserva miniaturas CSS ilustrativas e uma segunda grade de outros trabalhos; o objetivo desta recuperação é **valorizar somente dois projetos em destaque**, preservando registros secundários existentes.

## Imagens e marca
- Monograma WK existente: `assets/wk-editorial.svg` e `assets/wk-micro.svg`, preservar geometria e assinatura.
- Retrato institucional: `assets/retrato-profissional.webp`, não alterar.
- Foto de escritório atualmente no repositório: `assets/wk-office-reference.avif`, 4265 bytes. A versão enviada pelo usuário para este trabalho é uma imagem WebP de 1536×1024 e cerca de 115 KB, **mas não está presente como arquivo de qualidade integral no repositório**.
- Não substituir silenciosamente a fotografia por outra; a versão AVIF atual é apenas um paliativo e não pode ser considerada equivalente ao original.

## Escopo estrito do primeiro ciclo
1. Hero: monograma oficial, fotografia, texto institucional, CTAs e dimensionamento.
2. Faixa compacta de seis especialidades, sem seis cards grandes.
3. Dois projetos principais: Lead Intelligence AI e Studio Visual, com links corretos e indicação honesta de ilustrações.
**Não alterar texto factual, componentes ou estilos das demais seções.**

## Riscos e critérios
- Evitar novas folhas CSS ou camadas que ocultem conflitos.
- Retirar ou consolidar regras locais redundantes para as três seções, preservando seletores globais e os das demais áreas.
- Testar 320, 390, 768, 1024, 1280, 1440 e 1920px, incluindo navegação, imagens, acessibilidade básica, layout e comparação visual.
- A aprovação exige capturas e revisão humana; deploy com sucesso, por si só, não homologa o design.
