# Wanessa Karen | Portfólio Profissional

Portfólio pessoal desenvolvido para apresentar minha trajetória e projetos em **tecnologia, desenvolvimento web, marketing digital, dados e automação**.

O projeto também é um espaço para experimentar soluções de interface, organização de conteúdo e experiências responsivas.

**[Acessar o portfólio](https://creativedigitallab.com.br/)**

## Sobre o projeto

A interface segue a identidade **Creative Digital Lab**, com a paleta mineral Obsidian Prism, fotografia prismática, tipografia editorial e transições discretas.

O site reúne apresentação profissional, áreas de atuação, rotina de trabalho, projetos, experiências, formação, certificações e contato. O conteúdo é organizado em seções navegáveis, com atenção à leitura em telas de diferentes tamanhos.

## Tecnologias utilizadas

| Tecnologia | Aplicação no projeto |
| --- | --- |
| **HTML5** | Estrutura e organização semântica das seções |
| **CSS3** | Estilos personalizados, gradientes, transições, animações e media queries |
| **Tailwind CSS** | Classes utilitárias, componentes e layouts responsivos |
| **JavaScript (vanilla)** | Menu móvel, navegação ativa e retorno de foco |
| **Font Awesome 6.7.2** | Símbolos SVG locais, com licença CC BY 4.0 em `assets/licenses/` |
| **Cormorant Garamond, Inter e JetBrains Mono** | Fontes WOFF2 locais |
| **Git e GitHub** | Versionamento e publicação do código |
| **Hostinger** | Hospedagem do site público |

O projeto é uma **página estática**, sem necessidade de servidor de aplicação ou processo de build para execução local. O CSS utilitário é compilado e versionado. As três famílias da página principal são servidas localmente. Os ícones do portfólio são símbolos SVG incorporados ao HTML. Os estudos de caso têm carregamento independente.

## Funcionalidades e cuidados de interface

- **Design responsivo:** adaptação de layout, imagens, tipografia e navegação para celular, tablet e desktop.
- **Navegação por seções:** links internos e indicação visual da seção ativa.
- **Menu móvel:** abertura e fechamento por botão, links de navegação e tecla Esc.
- **Interações visuais:** estados de navegação, foco e hover.
- **Acessibilidade:** rótulos em controles, estados de foco visíveis e respeito à preferência por movimento reduzido (`prefers-reduced-motion`).
- **Metadados básicos:** título, descrição e configuração de viewport.

## Estrutura e execução

- `index.html` reúne o conteúdo editorial do portfólio.
- `assets/obsidian-prism.css` define o sistema visual. `assets/obsidian-utilities.css` contém as utilidades compiladas usadas na página principal.
- `assets/navigation.js` controla o menu e a indicação da seção ativa.
- `assets/project-links.js` aceita as URLs HTTPS definitivas de Lead Intelligence AI, Studio Visual e CDA. Os endereços começam vazios.
- `demos/` contém os estudos de caso, independentes da folha de estilo da página principal.
- `tests/` contém as verificações estruturais e de navegador.
- `robots.txt`, `sitemap.xml` e os metadados em `index.html` definem a descoberta da página institucional. Os estudos de caso mantêm seu controle de indexação.

Sirva a raiz com `python3 -m http.server 4173 --bind 127.0.0.1` e abra `http://127.0.0.1:4173/`. O site publicado dispensa build no servidor. Após alterar as classes utilitárias no HTML, regenere o CSS local com:

```sh
npx --yes tailwindcss@3.4.19 -i assets/obsidian-utilities.input.css -o assets/obsidian-utilities.css --minify
```

Os testes estruturais rodam com `node tests/portfolio-smoke.mjs` e `node tests/projects-only.mjs`. O workflow WK Portfolio QA executa as verificações de navegador e disponibiliza as capturas como artefato.

## Publicação

- **Domínio oficial** · https://creativedigitallab.com.br/
- **Hospedagem** · Hostinger
- **Branch de produção** · `main`
- **Código-fonte** · https://github.com/wanessakarenn-ship-it/Portfolio

A Hostinger acompanha a `main` por implantação automática. Atualize o conteúdo no HTML, mantenha âncoras e escopos profissionais consistentes e rode o QA no PR. Após aprovação expressa, incorpore o PR e confira o commit servido no domínio oficial. Para voltar à 3.0, abra um PR de reversão do merge da 3.1 e confira o resultado contra `backup/obsidian-prism-v30-998774c` antes de publicar.

Veja a [homologação da 3.1](docs/obsidian-prism-v31-homologacao.md) para os tokens de identidade, evidências, métricas e limitações.

## Contato

- [LinkedIn](https://www.linkedin.com/in/wanessa-karen-b70264272)
- [GitHub](https://github.com/wanessakarenn-ship-it)
- [WhatsApp](https://wa.me/5562993079183)

---

**Wanessa Karen** · Tecnologia, Marketing Digital e Automação

*Projeto pessoal em evolução contínua.*
