# WK v3.0 | Redesign estrutural e revisão técnica

## Escopo e preservação
Base do trabalho: `feat/wk-redesign-escritorio-v32`. Branch isolada: `feat/wk-structural-v3`. A versão pública e a branch `main` não são destinos desta implementação.

A fotografia institucional original, experiências com detalhes expansíveis, formação, residência tecnológica, estágio do IFG, CDA, certificações, formas de contato e estudos de caso permanecem no HTML. Nenhum resultado profissional numérico foi criado.

## Mudanças realizadas
- Reordenação real das seções no HTML: hero, projetos principais, Sobre Mim, apresentação detalhada, experiências, competências, atuação, formação, certificações e contato.
- Seis especialidades mantidas na transição do hero.
- Projetos Lead Intelligence AI e Studio Visual mantidos como principais, preservando as demonstrações e os exemplos reais do frontend Studio Visual.
- Linha do tempo de experiências com marcadores e resumos, preservando todos os mecanismos de expansão.
- Cinco grupos semânticos de competências: engenharia, dados e IA, UX/UI e produto, infraestrutura e entrega, marketing e estratégia.
- Formação apresentada em colunas no desktop e em coluna única nos dispositivos menores.
- Cabeçalho e hero WK cinematográfico mantidos.
- Hierarquia: exatamente um `h1`, focos visíveis e breakpoint de navegação em 1024px.
- Consolidação das cinco folhas de estilo externas anteriores em `assets/wk-design-system-v3.css`. Os arquivos antigos foram retirados desta branch após a troca do carregamento.

## Verificações realizadas
- Validado: somente uma folha WK externa carregada.
- Validado: 29 âncoras internas existentes, sem destinos ausentes.
- Validado: zero IDs duplicados.
- Validado: um título principal `h1`.
- Validado: 2 projetos principais, 5 grupos de competências, 10 seções com identificadores.
- Validado: referências aos arquivos de imagens presentes no repositório.
- Validado: chaves CSS equilibradas e presença de breakpoints e movimento reduzido.
- Pipeline `.github/workflows/wk-portfolio-qa.yml` executa `node tests/portfolio-smoke.mjs` e testes com Chromium/Playwright em 320, 390, 768, 1024, 1280, 1440 e 1920px, com capturas anexadas ao workflow. Consultar resultados do GitHub Actions para conclusões.

## Limitações e dívida técnica
- A folha unificada mantém regras legadas para preservar comportamento. Há propriedades `!important` e seletores duplicados herdados; a consolidação dos arquivos reduz dispersão, **mas não equivale a uma eliminação completa de toda a dívida de CSS**.
- O hero usa o AVIF de escritório disponível na branch, muito compactado. Nitidez e enquadramento em telas grandes devem ser aprovados visualmente.
- Testes de teclado/leitor de tela completos, auditoria de contraste e Lighthouse ainda exigem revisão especializada. A verificação automática de imagens e ausência de overflow é apenas uma primeira etapa.
- O comportamento visual do site depende também de Tailwind via CDN; a migração para CSS compilado pode melhorar estabilidade, mas não foi introduzida nesta fase para evitar regressões.

## Homologação
Aprovação exige inspeção das capturas, navegação funcional em dispositivos reais ou equivalentes, revisão do visual da referência e autorização explícita da titular da marca. Não fazer merge na produção antes disso.


## Atualização: estudo de caso Studio Visual
- Página `demos/studio-visual/index.html` redesenhada com hero editorial, proposta de produto, três exemplos fictícios declarados como ilustrações e acesso ao frontend `https://studio-visual-preview.vercel.app/`.
- Links para o editor publicado e âncoras para exemplos, biblioteca de blocos e simulador de edição.
- Área interativa de demonstração com os controles originais mantidos: seleção de seções, personalização, desfazer, refazer, modo mobile e exportação JSON.
- Botão **Ver repositório** removido da seção Studio Visual no arquivo `index.html`. Não houve exclusão do código do projeto.
- Teste estático adicionado para avaliar integridade de IDs/âncoras da página, presença dos três exemplos e ausência do CTA removido.
- Teste de navegador ampliado para capturas do estudo de caso nas larguras 390, 768 e 1440 pixels e teste de edição local. Aguardar resultados do workflow mais recente para homologação.
- Referências visuais geradas no próprio HTML e CSS são *ilustrações*, não screenshots do aplicativo.
