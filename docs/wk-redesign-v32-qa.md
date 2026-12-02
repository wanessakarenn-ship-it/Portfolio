# Redesign escritório tecnológico | revisão v32

## Objetivo
Refinar a direção visual aprovada com escritório noturno, monograma WK editorial, tipografia serifada nos títulos de marca, navegação simplificada e preservação da apresentação profissional, sem alterar a versão de produção.

## Alterações realizadas
- Nova branch isolada `feat/wk-redesign-escritorio-v32`, baseada em `feat/wk-redesign-referencia-v31`.
- Cabeçalho com Início, Projetos, Experiência, Formação e Sobre, além de Contato, preservando menu mobile.
- Monograma WK em tipografia editorial serifada nos elementos de marca, branco com detalhe violeta.
- Hero com slogan oficial, descrição completa, botões internos e composição fotográfica noturna extraída da imagem anexada.
- Novo arquivo `assets/wk-office-reference.svg` embute uma versão AVIF compactada da referência do usuário. A fotografia contém texto original da referência; o CSS usa máscara para esconder a área superior impressa e reservar a parte inferior como cenário. Essa solução é provisória do ponto de vista de qualidade de imagem.
- Estilos adicionados ao `assets/wk-redesign-v31.css` para a versão v32; links internos mantidos.
- Carregamento de Cormorant Garamond para marca, mantendo Inter para UI e JetBrains Mono para pequenos rótulos.
- Seções de experiência, CDA, IFG, Bolsa Futuro Digital, certificados e projetos preservadas.

## Verificações estáticas executadas
- Sem IDs duplicados.
- Todas as âncoras internas verificadas apontam para ID existente.
- Dois projetos principais presentes.
- Foto institucional original mantida e não alterada.
- CSS com chaves equilibradas.
- Regras de layout contemplam larguras estreitas, inclusive até 360px.

## Limitações que impedem aprovação definitiva
- A imagem da referência foi compactada para 480px e embutida em SVG, o que reduz nitidez em desktop grande; uma versão WebP/AVIF otimizada na resolução original seria preferível.
- Não houve inspeção de renderização final de Vercel em Chrome nos sete breakpoints exigidos, nem execução do Lighthouse, axe ou leitor de tela.
- Compatibilidade de AVIF embutido em SVG como CSS background exige teste de navegador antes da aprovação.
- O deploy de prévia indica publicação do commit, mas não certifica a fidelidade visual.
- Código legado contém múltiplas gerações de estilos CSS. Consolidar e remover regras redundantes apenas em etapa de regressão, sem sacrificar conteúdo.

## Condição de merge
Somente após homologação visual e funcional da prévia pela titular da marca. Não fazer merge em `main` ou substituir produção antes da aprovação.
