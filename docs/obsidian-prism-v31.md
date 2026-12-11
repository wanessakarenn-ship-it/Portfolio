# Obsidian Prism 3.1

## Base e captura

A produção na Hostinger foi conferida antes da implementação. O HTML publicado correspondia à `main` no commit `998774c`. As capturas anteriores foram feitas no domínio oficial, em janelas de 390 e 1440 px, com arquivos de página completa e por seção. A branch `backup/obsidian-prism-v30-998774c` preserva o commit de produção.

Na 3.0, a altura fixa da capa empurrava a assinatura para baixo no celular. Os projetos e a formação tinham problemas diferentes de alinhamento. Nos projetos, os títulos e os textos eram posicionados por ordem de elemento dentro do grid. Na formação, registros curtos e longos compartilhavam a mesma linha, deixando vazios na coluna mais curta. A largura do título de contato provocava quebras de uma palavra.

## Refinamento

A capa reduz a altura e abre espaço para os reflexos da foto original. As duas ações sobem no celular. A malha editorial usa 12, 8 e 4 colunas nas composições principais. Cada projeto tem grupos explícitos para identificação e conteúdo. As ações, estados e endereços existentes continuam disponíveis.

Sobre e trajetória compartilham alinhamento e superfície. As notas de trajetória usam divisores e títulos editoriais. A experiência reduz a largura reservada às datas. Competências e serviços ganham mais espaço de leitura, e a fotografia noturna aparece com menos sobreposição na seção institucional. Formação passa a usar registros em linhas independentes. Certificações preservam as categorias e destacam a carga horária documentada.

A chamada de contato foi dividida em dois segmentos para controlar a quebra tipográfica, com o mesmo texto. O rodapé reaproveita o monograma e duplica os links profissionais de LinkedIn e GitHub. A comparação automatizada conferiu os 524 fragmentos textuais originais e 104 atributos de destino, datas, imagens, identificação e descrição. Nenhum registro foi removido. As fotografias, fontes locais, monograma, demos e configuração de plataformas coincidem byte a byte com a 3.0.

A direção mantém o manual 2.0 como referência institucional. O repertório visual retoma o uso de fotografia e espaço editorial das seleções de arquitetura da Awwwards, de tipografia do Siteinspire e de fotografia e metadados da CSS Design Awards, observadas na rodada anterior. [Awwwards](https://www.awwwards.com/websites/architecture/) · [Siteinspire](https://www.siteinspire.com/) · [CSS Design Awards](https://www.cssdesignawards.com/)

## Medição comparável

Três navegações frias por versão e largura, alternadas no mesmo Chromium, sem simulação de rede. As duas revisões foram servidas localmente sob as mesmas condições.

| Largura | LCP mediano 3.0 | LCP mediano 3.1 | CLS máximo 3.0 / 3.1 |
| --- | ---: | ---: | ---: |
| 390 px | 236 ms | 288 ms | 0 / 0 |
| 1440 px | 228 ms | 208 ms | 0 / 0 |

Os resultados são medições de laboratório. A medição na Hostinger depende da publicação da 3.1. INP e dados de campo ficaram fora deste ensaio.

## Capturas

Em cada comparação, a 3.0 fica à esquerda e a 3.1 à direita.

- [Desktop, 1440 px](evidencias/obsidian-v31-antes-depois-1440.jpg)
- [Mobile, 390 px](evidencias/obsidian-v31-antes-depois-390.jpg)

O workflow WK Portfolio QA gera capturas completas nas sete larguras e enquadramentos individuais das principais seções em desktop e mobile.
