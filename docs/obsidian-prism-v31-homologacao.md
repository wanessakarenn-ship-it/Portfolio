# Obsidian Prism 3.1 · Homologação

A publicação depende de aprovação expressa. O backup `backup/obsidian-prism-v30-998774c` aponta para o mesmo commit da `main` verificada na Hostinger. O PR #20 concentra a revisão. Após aprovação, o processo é retirar o rascunho, confirmar o QA, incorporar o PR e comparar o HTML servido com o novo commit da `main`.

## Identidade e arquitetura

Os tokens em `assets/obsidian-prism.css` mantêm obsidiana `#100E17`, grafite `#24202C`, ametista `#4B3D60`, lavanda `#B8A6C6`, marfim `#EDE7DF`, champagne `#C6A688` e cinza lavanda `#C5BDCC`. Cormorant Garamond, Inter e JetBrains Mono permanecem locais. O HTML contém o conteúdo editorial e os símbolos SVG. A folha utilitária compilada e a folha de identidade continuam independentes. O menu usa JavaScript local. Os destinos de plataforma são configurados em `assets/project-links.js`.

O inventário comparou 524 fragmentos de texto e 104 atributos de identificação, datas, destinos, imagens e descrições da 3.0. As quatro mídias oficiais, as fontes, as páginas das demos e o arquivo de configuração de plataformas também foram comparados byte a byte.

## Correções de homologação

- Os símbolos SVG incorporados substituem a folha bloqueante de ícones via CDN. A licença dos ícones acompanha os arquivos. As fotografias, os preloads e a tipografia local foram preservados.
- O nome acessível do link de marca acompanha o texto visível. Os grupos rotulados têm semântica explícita. Selecionar um destino interno do menu móvel leva o foco à seção. Escape fecha o menu e devolve o foco ao botão.
- Ajustes no gradiente e na cor da assinatura melhoram a legibilidade sobre as regiões claras da fotografia sem trocar o arquivo original.
- A página institucional recebeu cartão social, dados estruturados ProfilePage e Person, robots.txt e sitemap. O sitemap inclui a URL canônica. Os estudos de caso preservam a diretiva de indexação existente.
- O domínio da 3.0 respondeu via HTTPS. O cache público observado para foto e fonte foi de sete dias. Os novos arquivos de descoberta serão verificados no domínio após a publicação.

## Desempenho comparável

Cinco navegações frias por revisão e largura, alternadas no mesmo Chromium, servidas localmente sob as mesmas condições. Valores em ms, usando a mediana do LCP. CLS máximo observado de 0 em todos os grupos.

| Largura | 3.0 publicada, cópia local | 3.1 original do PR, cópia local | 3.1 com ícones locais |
| --- | ---: | ---: | ---: |
| 390 px | 224 | 204 | 192 |
| 1440 px | 212 | 216 | 212 |

Os intervalos das rodadas se sobrepuseram. A regressão móvel anterior de 236 a 288 ms não se repetiu. A folha externa aparecia na cascata das duas revisões anteriores e deixou de ser requisitada na versão homologada. A revisão de contraste ocorreu depois desta coleta e alterou apenas cor e gradiente. INP e dados de campo ficam fora do ensaio.

## Limitações observadas

A validação de links recebeu HTTP 999 do LinkedIn e HTTP 403 dos verificadores de certificados do IFMS e da DevMedia. Os códigos impediram confirmar esses destinos por automação. Os endereços foram preservados. O link de pasta do Drive respondeu HTTP 200, sem comprovação de permissões para cada arquivo.

O axe verifica regras automatizáveis. Os contrastes sobre fotografia exigem avaliação complementar. Foram verificadas navegação por teclado, foco, movimento reduzido, textos alternativos, grupos rotulados e estados desabilitados. Estes resultados não equivalem a certificação WCAG nem a teste com todos os leitores de tela.
