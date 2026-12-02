# WK | Relatório do primeiro ciclo de recuperação visual

Data: 2 de dezembro de 2026
Branch: `fix/wk-recuperacao-visual`
Pull Request em rascunho: https://github.com/wanessakarenn-ship-it/Portfolio/pull/14

## 1. Diagnóstico
A branch de origem `feat/wk-structural-v3` já tinha o conteúdo profissional atualizado, mas o design ainda utilizava uma única folha com 101.797 caracteres e 779 `!important`, composta por várias gerações anteriores de CSS. O hero tinha um SVG de aurora escondido por regras posteriores; a marca WK estava desenhada em tipografia no HTML, em vez de reutilizar o SVG oficial. A apresentação dos projetos e a faixa de especialidades acumulavam muitos elementos e espaçamento visual pouco consistente.

A referência oficial `main` foi inventariada em `0a6dc4f4c242a41ce7c03a29b6ddec0edae4073f`. Base da recuperação: `ded69b560ffb3c0811c41b78370b7d247fa05c50`. O sistema de status do GitHub confirma deployments Vercel para main e branches de revisão, mas não revela a configuração interna da Production Branch do projeto.

## 2. Correções realizadas
- Hero: monograma WK oficial carregado de `assets/wk-editorial.svg`, descrição e tagline preservadas, CTAs para Projetos e Contato, aurora decorativa redundante removida.
- Cabeçalho: monograma oficial reutilizado no lugar do caractere WK tipográfico.
- Especialidades: seis itens em faixa linear, cada um com ícone SVG de traço consistente, título e subtítulo. Seis colunas desktop, três no tablet e duas no mobile.
- Projetos: apenas Lead Intelligence AI e Studio Visual como dois trabalhos principais. Imagens **ilustrativas**, não falsas capturas de aplicativos. Os exemplos e links do Studio Visual foram preservados em uma expansão discreta. Demais trabalhos continuam em uma área secundária sem exclusão.
- CSS: remoção de 254 regras locais antigas em conflito, seguida da consolidação dos estilos dos três blocos **na folha já existente** `assets/wk-design-system-v3.css`. O arquivo passou de 101.797 para aproximadamente 81 mil caracteres, e de 779 para cerca de 669 usos de `!important`. **Não foi criada uma nova folha CSS.**

## 3. Preservação
A comparação textual confirma que o trecho do HTML a partir da seção Sobre Mim permanece idêntico ao da branch de origem. Experiências, competências, formação, certificados, contato, fotografia institucional e rodapé não foram reescritos. Os links demonstrativos e projetos documentados permanecem.

## 4. Testes e evidências
GitHub Actions: https://github.com/wanessakarenn-ship-it/Portfolio/actions/runs/46818317456

- Jobs `static` e `visual`: **sucesso**.
- Navegador Chromium nos tamanhos 320, 390, 768, 1024, 1280, 1440 e 1920 px: sem overflow horizontal, sem imagens quebradas, um H1, dois projetos principais, quatro registros profissionais e zero erros JavaScript registrados.
- Menu mobile: expansão verificada nos tamanhos menores.
- Estudo de caso Studio Visual: 390, 768 e 1440 px, três exemplos e nenhum botão de repositório; sem overflow.
- Capturas em 390 e 1440 px para masthead, faixa de especialidades e os dois projetos, além de capturas da página integral em sete larguras.
- Artefato de screenshots: https://github.com/wanessakarenn-ship-it/Portfolio/actions/runs/46818317456/artifacts/15574301049

**Limite:** os testes funcionais e capturas automatizadas não constituem comparação visual humana nem auditoria completa de contraste WCAG, acessibilidade por leitor de tela ou desempenho Lighthouse.

## 5. Ponto ainda não resolvido
O arquivo original da foto fornecida na conversa possui 1536×1024 pixels, enquanto a cópia armazenada na branch é `assets/wk-office-reference.avif` com apenas cerca de 4,3 KB. Sua nitidez não é equivalente. A versão original de alta resolução não foi incorporada ao GitHub neste ciclo, pois o acesso disponível não permitiu uma transferência binária confiável. Não substituir a imagem original por outra criação nem declarar a fotografia homologada.

## 6. Condição de aprovação
Revisar as capturas e a prévia em navegador, confirmar fidelidade visual do hero, encaminhar inclusão segura do arquivo de fotografia de alta resolução e verificar no painel Vercel a configuração real da Production Branch. O PR deve permanecer em rascunho; **não fazer merge na main nem deploy definitivo sem aprovação explícita**.
