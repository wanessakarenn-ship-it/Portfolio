# Wanessa Karen | Creative Digital Lab

**Obsidian Prism · Intelligent Digital Atelier**

[Site oficial](https://creativedigitallab.com.br/) · Estúdio digital independente de Wanessa Karen. O índice reúne projetos, trajetória, competências, serviços e formação. As contribuições para outras organizações são identificadas separadamente.

## Sistema visual

A página inicial usa HTML semântico, CSS e JavaScript nativos. O sistema de 12, 8 e 4 colunas adapta a leitura aos capítulos. As fontes Cormorant Garamond, Inter e JetBrains Mono, o monograma WK e as fotografias ambientais são locais. Os arquivos de retratos ficam preservados no repositório, sem referência na apresentação.

A abertura usa o monograma do cabeçalho, o nome de Wanessa e a assinatura em um único título. A composição alterna Inter e Cormorant Garamond em itálico. A fotografia `assets/obsidian-hero.jpg` cobre toda a seção. O prisma de vidro, uma ilustração original gerada com IA e otimizada em `assets/prisma-optico.webp`, recebe mesclagem de luz por CSS. É decorativo, sem foco e sem texto alternativo. Em telas pequenas, entra no fluxo entre o título e a descrição. A fotografia do estúdio continua em `assets/wk-office-reference.avif`.

A página carrega apenas a folha de estilo de Obsidian Prism. A folha utilitária compilada foi preservada como histórico. Os estudos de caso continuam independentes e podem ter dependências externas.

## Navegação e conteúdo

- Índice responsivo, indicação da seção ativa e fechamento com Escape e retorno de foco.
- Expansões nativas para atividades, exemplos e cursos anteriores. Resumos e links essenciais ficam visíveis.
- Estados de foco e preferência por movimento reduzido.
- Canonical, Open Graph e JSON-LD de perfil, marca e projetos. O mapa lista a página principal.

## Estrutura e execução

- `index.html` reúne o conteúdo editorial do portfólio.
- `assets/obsidian-prism.css` define o sistema visual. Atualize a chave de versão no HTML ao alterar CSS ou navegação.
- `assets/navigation.js` controla o menu e a indicação da seção ativa.
- `assets/project-links.js` aceita as URLs HTTPS definitivas de Lead Intelligence AI, Studio Visual e CDA. Os endereços começam vazios.
- `demos/` contém os estudos de caso, independentes da folha de estilo da página principal.
- `tests/` contém as verificações estruturais e de navegador.

Sirva a raiz com `python3 -m http.server 4173 --bind 127.0.0.1` e abra `http://127.0.0.1:4173/`. O site publicado dispensa build no servidor.

Os testes estruturais rodam com `node tests/portfolio-smoke.mjs` e `node tests/projects-only.mjs`. O workflow WK Portfolio QA executa as verificações de navegador e disponibiliza as capturas como artefato.

## Publicação

Revise a prévia com a proprietária antes de incorporar a proposta à produção. Os links públicos das plataformas só devem ser ativados quando os endereços definitivos forem fornecidos.

- **Domínio oficial** · https://creativedigitallab.com.br/
- **Hospedagem** · Hostinger
- **Branch de produção** · `main`
- **Código-fonte** · https://github.com/wanessakarenn-ship-it/Portfolio

## Contato

- [LinkedIn](https://www.linkedin.com/in/wanessa-karen-b70264272)
- [GitHub](https://github.com/wanessakarenn-ship-it)
- [WhatsApp](https://wa.me/5562993079183)

---

**Wanessa Karen** · Tecnologia, Marketing Digital e Automação

*Projeto pessoal em evolução contínua.*
