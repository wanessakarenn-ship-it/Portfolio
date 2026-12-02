# Creative Digital Lab | Primeira Dobra Definitiva — implementação controlada

Data: 2 de dezembro de 2026

## Estado inicial preservado
- Repositório: https://github.com/wanessakarenn-ship-it/Portfolio
- Produção informada: https://portfolio-wanessa-sigma.vercel.app/
- `main` no inventário: `0a6dc4f4c242a41ce7c03a29b6ddec0edae4073f`
- Base revisada: `fix/wk-recuperacao-visual` em `0b392eb5b8ec2d976244d6ce1dd21e85cbbdde50`
- Implementação isolada: `feat/wk-hero-primeira-dobra`
- A Vercel publicou prévias anteriores desta família de branches, mas o acesso disponível não confirma as configurações internas de Production Branch. A `main` não foi alterada.

## Diagnóstico da imagem aprovada
- Arquivo fornecido anteriormente: `Laboratório Digital Wanessa Karen(3).webp`
- Dimensões verificadas: **1536 × 1024** (proporção 3:2, não 16:9).
- O arquivo contém, incorporados à própria imagem, navegação, identidade WK, tagline, botões e logo no notebook. Não satisfaz a exigência de **fotografia limpa**.
- O repositório só possui `assets/wk-office-reference.avif`, com 4.265 bytes, de qualidade inferior e sem resolução suficiente para uma hero premium.
- Outros recortes disponíveis na sessão (por exemplo, `wk-hero-clean-small.jpg`) não são originais 16:9 de alta resolução e perdem os elementos do cenário.
- **O arquivo `assets/hero-creative-digital-lab.webp` ainda não foi recebido.** Não é correto criar esse nome a partir do screenshot, inpaint manual ou de uma imagem genérica. Essa dependência bloqueia a homologação fotográfica.

## Implementação pronta nesta branch
- Cabeçalho com monograma WK SVG aprovado, nome antes de Creative Digital Lab, fundo escuro translúcido e links originais.
- Hero sem nenhuma marca ou texto integrado à imagem; identidade, descrição e botões existem como elementos reais e acessíveis no HTML.
- Linha violeta entre a assinatura Creative Digital Lab e a tagline oficial.
- Layout `min-height: calc(100svh - header)` no desktop, tamanhos fluídos com `clamp()`, CTA acessível e quebra de texto no mobile.
- Foto declarada apenas como `background-image:var(--wk-hero-approved-photo,none)`; sem a imagem correta, o hero apresenta fundo azul noite deliberadamente neutro, **não uma fotografia falsa**.
- Quando o arquivo limpo chegar, habilitar no seletor CSS de `.wk-refined-hero`: `--wk-hero-approved-photo: url("hero-creative-digital-lab.webp");` e validar `background-position` por breakpoint.
- Faixa de especialidades existente foi deslocada para fora do `section#inicio`, a fim de liberar a primeira tela exclusivamente para o hero; o restante de seus itens foi preservado.
- O trecho HTML de Sobre Mim até o final do documento permanece **idêntico byte a byte** à branch base.
- Alterações limitadas a `index.html`, declarações existentes em `assets/wk-design-system-v3.css`, testes e documentação. Não foi criada outra folha CSS.

## Critérios de liberação
- Receber a fotografia **limpa e sem textos/logotipos** em proporção 16:9, idealmente 1920×1080 ou superior, nome `assets/hero-creative-digital-lab.webp`.
- Conferir a nitidez do notebook, caneca, caderno, plantas, luminária e espaço central superior.
- Validar ao vivo em 320, 390, 768, 1024, 1280, 1440 e 1920 px: enquadramento da foto, textos, contraste WCAG, menus, ações, overflow e erros JavaScript.
- Produzir capturas desktop e mobile e fazer comparação visual humana da primeira dobra.
- A suíte estática possui um **bloqueio explícito** enquanto não existir `assets/hero-creative-digital-lab.webp` com dimensão e proporção adequadas. Portanto, não interpretar sucesso de deploy ou de outros testes como aprovação completa.
- Não realizar merge, publicar em produção nem declarar a primeira dobra homologada antes de cumprir esses critérios.
