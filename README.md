# Wanessa Karen | Creative Digital Lab

O portfólio usa documentos HTML independentes no domínio [creativedigitallab.com.br](https://creativedigitallab.com.br/). A Hostinger serve os arquivos da raiz da branch `main`. A publicação dispensa instalação de dependências ou build no servidor.

## Navegação

- A capa apresenta a assinatura, seis especialidades, dois estudos com acesso direto às plataformas, o CDA e três leituras do blog.
- `/projetos/` contém Lead Intelligence AI, Marketing OS e CDA. `/trabalhos/` reúne as contribuições profissionais.
- `/lead-intelligence/` abre sem login a demonstração de CSV/XLSX, fila, evidência simulada, revisão e reprocessamento. Os dados ficam em memória até o recarregamento e a política bloqueia conexões de dados do aplicativo, com a medição da visita em documento separado. Use apenas dados fictícios.
- `/lead-intelligence/entrar/` mantém o aplicativo da equipe com login Firebase e API de produção no Cloud Run. A exportação fica restrita ao HTML, cabeçalhos e `_next/static` do diretório de acesso. Para reverter, reverta o commit da entrega e confira a galeria. A demonstração não depende de alterações no banco de dados.
- `/demos/lead-intelligence/index.html` e `/demos/studio-visual/index.html` são demonstrações locais com dados de exemplo. Ambas retornam à galeria. As referências de desenvolvimento do Lead Intelligence foram retiradas da galeria e do estudo.
- `/studio-visual/` abre os nove módulos do aplicativo em modo local. As páginas, os artigos, as versões, as preferências, as UTMs, os eventos e os contatos criados no Studio ficam no navegador. A publicação direta, a leitura dos envios do site e os relatórios de tráfego do servidor ficam desativados neste pacote estático. O endereço `/STUDIO%20VISUAL/` encaminha para a mesma versão, mantendo os parâmetros de campanha. Em Projetos, os três acessos têm alternativas de navegação sem JavaScript.
- `/sobre/`, `/competencias/`, `/servicos/`, `/estudio/` e `/contato/` têm endereços próprios.
- `/experiencia/` apresenta seis relatos por área. As rotas e o texto identificam as funções e as atividades. Os cinco caminhos antigos redirecionam em `.htaccess` e têm uma alternativa HTML fora do sitemap.
- `/formacao/` e `/certificacoes/` separam o percurso acadêmico, os cursos e a validação das credenciais. O histórico identifica as credenciais vencidas. A página de competências liga oito áreas à formação, aos projetos e às experiências.
- `/blog/` apresenta o índice e 17 artigos. Os endereços podem ser compartilhados individualmente.

## Manutenção

Os caminhos internos começam em `/`. Sirva a raiz com `python3 -m http.server 4173 --bind 127.0.0.1` e acesse [o endereço local](http://127.0.0.1:4173/). Use um servidor HTTP para resolver os caminhos e os índices de diretório.

- Cada pasta pública contém um `index.html` com título, descrição, URL canônica, Open Graph e JSON-LD. O menu e o rodapé estão nos documentos, inclusive para navegação sem scripts. Mantenha os links equivalentes ao editar o índice.
- `assets/obsidian-prism.css` e `assets/navigation.js` são compartilhados. Atualize a versão da referência em todos os documentos quando alterar esses recursos. O menu responde ao teclado e ao toque.
- `assets/legacy.js` na capa envia os links antigos com fragmentos para as páginas correspondentes. A lista é explícita e preserva os parâmetros da URL. Inclua novos mapeamentos quando mover um conteúdo.
- `assets/project-links.js` controla os três acessos às plataformas. Apenas endereços HTTPS definitivos fornecidos pela proprietária devem ser ativados. As demonstrações funcionam independentemente dessa configuração.
- O monograma WK, as fontes Inter, Cormorant Garamond e JetBrains Mono, o prisma, o vidro e os ambientes aprovados são locais. Nenhum retrato pessoal é referenciado. As seis gravuras da trajetória são vetores locais. As capas do blog são imagens conceituais em WebP. As galerias usam capturas reais das demonstrações.
- Para publicar um artigo, copie a estrutura de uma pasta do blog para um novo endereço, altere metadados, texto, autoria, data e duração da leitura. Atualize o índice e seu JSON-LD, a próxima leitura e o mapa do site. Se for destaque, ajuste a chamada na capa e o teste de navegação.
- O mapa do site contém somente páginas públicas indexáveis. Os estudos de caso e o Studio Visual preservam a diretiva `noindex`.
- Para atualizar o Studio Visual, compile a interface em modo de produção com `npm run build -- --base=/studio-visual/` e mantenha os links entre as telas relativos à pasta. Copie apenas os arquivos finais para `studio-visual/`. Preserve o retorno à galeria, o atalho `#utm` e o redirecionamento com espaço. A edição é local ao navegador. O servidor de desenvolvimento, os dados e as configurações de acesso ficam fora da publicação.

### Acessibilidade nas próximas compilações

Os arquivos de distribuição das demonstrações usam nomes versionados. Ao atualizar um aplicativo a partir do projeto de origem, confira estes comportamentos antes de substituir a distribuição.

- No Marketing OS, use o texto visível e o estado da aba social como nome acessível. O campo deve indicar seu tipo, e o botão de envio deve incluir o texto personalizável. Separe “Revisar” e a contagem com um espaço no texto e informe o total de pendências. Ao inserir um campo, dê foco ao controle novo e deixe os botões de edição fora da barra fixa.
- No CDA, mantenha nome e cargo, valores dos gráficos e textos de pendências no nome acessível dos links. Conserve a descrição das métricas. Confira também o contraste do rodapé de entrada, da legenda da demonstração de leads e do botão Salvar do editor legado.
- Teste os acessos públicos em janela limpa, com e sem a escolha de cookies. Os testes locais devem preservar o isolamento entre demonstrações e contas pessoais.

## Medição das páginas públicas

O script local `/assets/gtm-public.js?v=3` inicializa o contêiner `GTM-5GL9ZX7W` no domínio de produção. Ao criar uma página pública, mantenha uma cópia do elemento no `head`. O redirecionamento de `/STUDIO%20VISUAL/` conta a visita no destino. Exclua sempre `studio-visual/pessoal/`, `lead-intelligence/entrar/` e a área autenticada do CDA.

O carregador define o consentimento inicial de armazenamento analítico e publicitário, dados de anúncios e personalização como negado. A medição pode enviar sinais sem cookies. O site não concede consentimento automaticamente. As demonstrações interativas abrem a medição num quadro isolado que recebe apenas o caminho público fixo e as quatro escolhas de consentimento, sem acesso ao documento do aplicativo, aos parâmetros, às planilhas ou às conversas. As telas internas das demonstrações não geram visualizações adicionais.

O aviso oferece recusa, aceitação ou seleção individual. A escolha fica em `cdl.consent.v1` por até 180 dias no navegador. O carregador envia o padrão negado antes de carregar o contêiner e aplica a decisão válida via `consent update`. O rodapé e `/privacidade/` permitem rever a decisão. As demonstrações têm um botão próprio. Teste as combinações em `tests/consent.mjs`, que intercepta as solicitações e não registra visitas reais.

O aviso aparece logo após o salto para o conteúdo. Os testes em `tests/consent.mjs` simulam a origem pública e bloqueiam o tráfego externo.

Com a análise de visitas autorizada, o portfólio envia os eventos abaixo pela tag existente. O caminho da página segue sem consulta ou fragmento. Os aplicativos ficam fora desses eventos.

| Evento | Momento | Parâmetros adicionais |
| --- | --- | --- |
| `contact_intent` | Clique em e-mail ou WhatsApp | `channel` e, em Serviços, `service` quando identificado |
| `copy_email` | Cópia do endereço confirmada pelo navegador | Nenhum |
| `save_article` | Artigo salvo com sucesso no navegador | `article_id` com o identificador público |

Um clique indica intenção de contato. Para comparar os parâmetros no GA4, verifique os eventos em DebugView e as dimensões personalizadas da propriedade. Evite duplicar os eventos com disparadores no contêiner.

## Identidade e catálogo público

Mantenha o rodapé, as redes em `/contato/` e o JSON-LD de Organization em sincronia. Os destinos oficiais não usam parâmetros de campanha. O site informa que os valores dos serviços dependem do escopo. O atalho de e-mail usa o endereço público do estúdio.

Ao alterar páginas e artigos, mantenha `sitemap.xml`, `llms.txt` e a seleção de destaques em `index.md` atualizados. A negociação de Markdown para a capa e os cabeçalhos Link e Vary usam a configuração Apache/LiteSpeed na raiz. O servidor local simples entrega apenas os arquivos estáticos. Use PHP 8 para testar `/mcp/`.

O rodapé da página inicial oferece atalhos internacionais `/about/`, `/contact/`, `/terms/` e `/privacy/` com redirecionamento permanente para os endereços originais em português. Em servidores estáticos sem regras de reescrita há páginas de redirecionamento equivalentes. A organização informa somente o país na localização pública.

O botão Índice em texto abre o catálogo mesmo sem JavaScript e oferece a ação declarativa WebMCP `abrir_indice`. A ferramenta `consultar_catalogo` retorna exclusivamente o texto público de `llms.txt`, via WebMCP em navegadores compatíveis ou por MCP sobre HTTP. Não há escrita, sessão, argumentos ou acesso aos aplicativos. Confira a descoberta em `/.well-known/ai-catalog.json` e `/.well-known/mcp/server-card.json`. O endpoint aceita POST JSON-RPC, com GET 405 por não oferecer fluxo de eventos.

## Interações editoriais

- Em Projetos, a imagem abre o respectivo estudo. As setas percorrem as capturas, e o botão de ampliar abre a galeria. A galeria aceita setas, gesto lateral e Escape. No modo ampliado, use as setas ou deslize a imagem para ler os detalhes. O botão Ajustar volta à visão geral.
- Em Experiência, preserve a navegação por área, sem nomes de empregadores em títulos, links ou metadados.
- Em `/blog/bdd-e-tdd-na-pratica/`, o leitor compara três regras em quatro cenários. Extraia `assets/retornos-crm.zip` e rode `node --test agenda.test.mjs` na pasta retornos-crm com Node 24. Para executar também os cenários, use `npm ci --ignore-scripts` e `npm run cenarios`.
- Em `/blog/tdd-na-pratica/`, o leitor compara três regras de contagem com o mesmo conjunto de exemplos. Execute `node --test assets/pedidos.test.mjs` para validar o arquivo oferecido para download.
- No Blog, a lista de salvos usa somente chaves locais com o prefixo `cdl:leitura:`. O navegador guarda apenas o identificador do texto. Busca e filtro se combinam. Os links de compartilhamento apontam para o artigo publicado, sem os parâmetros da visita.
- O script `assets/editorial.js` ativa galeria, filtros, leitura e exercícios. As páginas, datas, textos, atalhos para os estudos e detalhes nativos continuam disponíveis sem JavaScript.
- Mantenha o identificador de `data-save` igual ao de `data-entry` no índice. Associe cada exercício ao tratamento de `data-lab` e confira a prévia de compartilhamento. Exercícios não enviam dados. A cópia manual fica disponível se a área de transferência estiver bloqueada.

## Validação e publicação

Execute `node tests/portfolio-smoke.mjs` e `node tests/projects-only.mjs` na raiz. O workflow WK Portfolio QA instala o Playwright, serve o site, executa `node tests/portfolio-visual.mjs` em Chromium e anexa as capturas. O teste também aceita `PORTFOLIO_QA_URL` e `PORTFOLIO_QA_OUTPUT`.

O endereço `/cda/` abre a demonstração sem cadastro. Os dados fictícios ficam na memória da página. As rotas da demonstração usam fragmentos, por exemplo `/cda/#/gestao/nine-box`. A tela pública não utiliza a API, o Firebase ou o armazenamento do navegador. O acesso privado em `/cda/login` e os caminhos reais do aplicativo carregam `cda/area.html` pela regra em `cda/.htaccess`. Mantenha os dois documentos separados e fora do mapa de páginas indexáveis.

Para atualizar apenas a demonstração, use `npm run build:demo` no projeto privado do CDA e copie `dist-demo/index.html` e os novos arquivos estáticos para `cda/`, preservando os recursos privados. Para atualizar as duas versões, siga `docs/hostinger.md` e use `npm run build:portfolio`. O teste `tests/cda-demo.mjs` faz parte da validação visual. Antes de publicar, confirme o acesso imediato, a troca de perfil, o reinício, o isolamento dos dados e as rotas privadas.


Os dois estudos usam `assets/estudos.css`. O atalho Projetos retorna ao produto de origem e a assinatura leva à lista completa. Os testes de usabilidade conferem esses destinos e as alternativas de navegação sem JavaScript. Em `tests/consent.mjs`, a primeira visita deve deixar visíveis as ações da capa e o menu nas oito dimensões previstas. O aviso informa ao menu a área que ocupa pela variável CSS `--cdl-consent-gap`.

A revisão visual vem antes da incorporação a `main`. Após aprovação, confira os endereços no domínio, os links de retorno, o menu e o blog. O ponto de recuperação anterior a esta mudança é a branch [backup/studio-53f91a7](https://github.com/wanessakarenn-ship-it/Portfolio/tree/backup/studio-53f91a7). Para desfazer a publicação, reverta o commit de integração em outra revisão, preservando as mudanças posteriores.

[Instagram](https://www.instagram.com/karenn.520/) · [Facebook](https://www.facebook.com/WanessaKarenn) · [LinkedIn](https://www.linkedin.com/in/karen-pacheco-b70264272/) · [GitHub](https://github.com/wanessakarenn-ship-it) · [WhatsApp](https://wa.me/5562993079183)
