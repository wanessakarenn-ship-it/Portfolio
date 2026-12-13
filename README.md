# Wanessa Karen | Creative Digital Lab

O portfólio usa documentos HTML independentes no domínio [creativedigitallab.com.br](https://creativedigitallab.com.br/). A Hostinger serve os arquivos da raiz da branch `main`. A publicação dispensa instalação de dependências ou build no servidor.

## Navegação

- A capa apresenta a assinatura, seis especialidades, atalhos para as duas demonstrações e uma leitura do blog.
- `/projetos/` contém Lead Intelligence AI, Studio Visual e CDA. `/trabalhos/` reúne as contribuições profissionais.
- `/demos/lead-intelligence/index.html` e `/demos/studio-visual/index.html` são demonstrações locais com dados de exemplo. Ambas retornam à galeria. As referências de desenvolvimento do Lead Intelligence foram retiradas da galeria e do estudo.
- `/studio-visual/` abre a demonstração do aplicativo. O endereço `/STUDIO%20VISUAL/` encaminha para a mesma versão, mantendo os parâmetros de campanha. Em Projetos, somente o acesso ao Studio Visual foi ativado.
- `/sobre/`, `/competencias/`, `/servicos/`, `/estudio/` e `/contato/` têm endereços próprios.
- `/experiencia/` abre a ficha do Grupo BC Energia. Os caminhos `softex/`, `box-comunicacao/`, `ifg/`, `ciag3/` e `soub-digital/` dentro dessa pasta apresentam a residência, o estágio e as demais experiências. Sincronize as opções de navegação ao acrescentar uma organização.
- `/formacao/` e `/certificacoes/` separam o percurso acadêmico, os cursos e a validação das credenciais. O histórico identifica as credenciais vencidas. A página de competências liga oito áreas à formação, aos projetos e às experiências.
- `/blog/` apresenta o índice e três artigos. Os endereços podem ser compartilhados individualmente.

## Manutenção

Os caminhos internos começam em `/`. Sirva a raiz com `python3 -m http.server 4173 --bind 127.0.0.1` e acesse [o endereço local](http://127.0.0.1:4173/). Use um servidor HTTP para resolver os caminhos e os índices de diretório.

- Cada pasta pública contém um `index.html` com título, descrição, URL canônica, Open Graph e JSON-LD. O menu e o rodapé estão nos documentos, inclusive para navegação sem scripts. Mantenha os links equivalentes ao editar o índice.
- `assets/obsidian-prism.css` e `assets/navigation.js` são compartilhados. Atualize a versão da referência em todos os documentos quando alterar esses recursos. O menu responde ao teclado e ao toque.
- `assets/legacy.js` na capa envia os links antigos com fragmentos para as páginas correspondentes. A lista é explícita e preserva os parâmetros da URL. Inclua novos mapeamentos quando mover um conteúdo.
- `assets/project-links.js` controla os três acessos às plataformas. Apenas endereços HTTPS definitivos fornecidos pela proprietária devem ser ativados. As demonstrações funcionam independentemente dessa configuração.
- O monograma WK, as fontes Inter, Cormorant Garamond e JetBrains Mono, o prisma, o vidro e os ambientes aprovados são locais. Nenhum retrato pessoal é referenciado. As ilustrações do blog são composições vetoriais originais.
- Para publicar um artigo, copie a estrutura de uma pasta do blog para um novo endereço, altere metadados, texto, autoria, data e duração da leitura. Atualize o índice e seu JSON-LD, a próxima leitura e o mapa do site. Se for destaque, ajuste a chamada na capa e o teste de navegação.
- O mapa do site contém somente páginas públicas indexáveis. Os estudos de caso e o Studio Visual preservam a diretiva `noindex`.
- Para atualizar o Studio Visual, compile a interface em modo de produção com `npm run build -- --base=/studio-visual/` e mantenha os links entre as telas relativos à pasta. Copie apenas os arquivos finais para `studio-visual/`. Preserve o retorno à galeria, o atalho `#utm` e o redirecionamento com espaço. A edição é local ao navegador. O servidor de desenvolvimento, os dados e as configurações de acesso ficam fora da publicação.

## Validação e publicação

Execute `node tests/portfolio-smoke.mjs` e `node tests/projects-only.mjs` na raiz. O workflow WK Portfolio QA instala o Playwright, serve o site, executa `node tests/portfolio-visual.mjs` em Chromium e anexa as capturas. O teste também aceita `PORTFOLIO_QA_URL` e `PORTFOLIO_QA_OUTPUT`.

A revisão visual vem antes da incorporação a `main`. Após aprovação, confira os endereços no domínio, os links de retorno, o menu e o blog. O ponto de recuperação anterior a esta mudança é a branch [backup/paginas-d26fdac](https://github.com/wanessakarenn-ship-it/Portfolio/tree/backup/paginas-d26fdac). Para desfazer a publicação, reverta o commit de integração em outra revisão, preservando as mudanças posteriores.

[LinkedIn](https://www.linkedin.com/in/karen-pacheco-b70264272/) · [GitHub](https://github.com/wanessakarenn-ship-it) · [WhatsApp](https://wa.me/5562993079183)
