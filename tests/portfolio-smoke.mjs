import {runInNewContext} from 'node:vm';
import {readFileSync, existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve, dirname} from 'node:path';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const origin='https://creativedigitallab.com.br';
const read=path=>readFileSync(resolve(root,path),'utf8');
const sitemap=read('sitemap.xml');
const routes=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]));
const pages=new Map(routes.map(url=>[url.pathname,read('.'+url.pathname+'index.html')]));
const home=pages.get('/'),gallery=pages.get('/projetos/'),skills=pages.get('/competencias/');
const lead=read('demos/lead-intelligence/index.html');
const html=[...pages.values()].join('\n');
const identifiers=doc=>[...doc.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
const css=readFileSync(resolve(root,'assets/obsidian-prism.css'),'utf8');
const studio=readFileSync(resolve(root,'demos/studio-visual/index.html'),'utf8');
const checks=[];
function check(name,fn){try{fn();checks.push(['PASS',name]);}catch(error){checks.push(['FAIL',name,error.message]);}}
check('Google Tag Manager once per public page, outside sign-in and personal workspaces',()=>{
 const published = [...pages.values(), lead, studio, read('cda/index.html'), read('lead-intelligence/index.html')];
 const excluded = [read('STUDIO VISUAL/index.html'), read('cda/area.html'), read('lead-intelligence/entrar/index.html')];
 for(const entry of ['index','dashboard','legacy','showcase','studio-v2']){
  published.push(read('studio-visual/'+entry+'.html'));
  excluded.push(read('studio-visual/pessoal/'+entry+'.html'));
 }
 for(const doc of published) {
  const head=doc.split('</head>')[0];
  assert.ok(head.includes('<script defer src="/assets/gtm-public.js?v=3" data-gtm="GTM-5GL9ZX7W"></script>'));
  assert.equal((doc.match(/GTM-5GL9ZX7W/g)||[]).length,1);
  assert.doesNotMatch(doc,/googletagmanager\.com\/(gtm\.js|gtag\/js)/);
 }
 for(const doc of excluded)assert.doesNotMatch(doc,/gtm-public|googletagmanager|GTM-5GL9ZX7W/);
 const loader=read('assets/gtm-public.js');
 assert.match(loader,/frame\.setAttribute\('sandbox','allow-scripts'\)/);
 assert.doesNotMatch(loader,/allow-same-origin/);
 assert.ok(read('assets/gtm-demo.html').includes('name="referrer" content="no-referrer"'));
});
check('Independent HTML documents, metadata, navigation and sitemap',()=>{
 assert.equal(pages.size,routes.length);
 assert.ok(pages.size>=20);
 assert.equal(new Set([...pages.values()].map(h=>h.match(/<title>(.*?)<\/title>/)[1])).size,pages.size);
 for(const url of routes){
  assert.equal(url.origin,origin);
  const path=url.pathname,doc=pages.get(path);
  assert.equal((doc.match(/<h1\b/g)||[]).length,1,path);
  assert.ok(doc.includes('<link rel="canonical" href="'+url.href+'">'),path);
  assert.ok(doc.includes('property="og:url" content="'+url.href+'"'),path);
  assert.ok(doc.includes('href="/blog/"')&&doc.includes('href="/contato/"')&&doc.includes('class="skip-link"'),path);
  const styles=[...doc.matchAll(/<link [^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(styles.length,1,path);
  assert.match(styles[0],/^\/assets\/obsidian-prism\.css\?v=.+$/);
  const graph=JSON.parse(doc.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1])['@graph'];
  assert.equal(graph[0].url,url.href);
  assert.ok(doc.includes('aria-expanded="false"')&&doc.includes('aria-controls="mobile-menu"'));
 }
 assert.ok(!/cdnjs|fonts\.googleapis|cdn\.tailwindcss|@import/i.test(html+css));
 for(const section of ['projetos','sobre','experiencia','formacao','certificacoes','contato','atuacao'])
   assert.ok(!home.includes('id="'+section+'"'),section+' must load separately');
 assert.equal((home.match(/<section\b/g)||[]).length,2);
});
check('All internal links, ids, controls, media and old hashes have destinations',()=>{
 const appPages = new Map(['', 'studio-v2.html', 'dashboard.html', 'legacy.html', 'showcase.html'].map(name =>
    ['/studio-visual/'+name,read('studio-visual/'+(name||'index.html'))]));
 const all=new Map([...pages,...appPages,['/lead-intelligence/',read('lead-intelligence/index.html')],['/lead-intelligence/entrar/',read('lead-intelligence/entrar/index.html')],['/demos/lead-intelligence/index.html',lead],['/demos/studio-visual/index.html',studio]]);
 all.set('/cda/',read('cda/index.html'));
 all.set('/lead-intelligence/teste/',read('lead-intelligence/teste/index.html'));
 for(const [alias,canonical] of Object.entries({about:'sobre',contact:'contato',terms:'termos',privacy:'privacidade'})) {
   const redirect=read(alias+'/index.html');
   assert.ok(redirect.includes('content="0;url=/'+canonical+'/"'));
   assert.ok(read('.htaccess').includes('RewriteRule ^'+alias+'/?$ /'+canonical+'/ [R=301,L]'));
   assert.ok(pages.has('/'+canonical+'/'));
   all.set('/'+alias+'/',redirect);
 }
 function target(href,path){
   const url=new URL(href,origin+path);
   if(url.origin!==origin)return;
   if(url.pathname==='/assets/retornos-crm.zip'){
     assert.equal(path,'/blog/bdd-e-tdd-na-pratica/');
     const pack=readFileSync(resolve(root,'.'+url.pathname));
     assert.equal(pack.subarray(0,2).toString(),'PK');
     for(const item of ['agenda.test.mjs','features/agenda.feature','features/steps/agenda.mjs','package-lock.json']) assert.ok(pack.includes('retornos-crm/'+item),item);
     return;
   }
   if(url.pathname==='/assets/pedidos.test.mjs'){
     assert.ok(existsSync(resolve(root,'.'+url.pathname)));
     assert.equal(path,'/blog/tdd-na-pratica/');
     return;
   }
   const doc=all.get(url.pathname);
   assert.ok(doc,path+' → '+href);
   if(url.pathname==='/studio-visual/' && url.hash==='#utm')return; // React module verified in Chromium
   if(url.hash)assert.ok(identifiers(doc).includes(url.hash.slice(1)),path+' → '+href);
 }
 for(const [path,doc] of all){
   const ids=identifiers(doc);
   assert.equal(ids.length,new Set(ids).size,path);
   for(const [,href] of doc.matchAll(/<a\s[^>]*?href="([^"]+)"/g))target(href,path);
   for(const [,label] of doc.matchAll(/aria-(?:controls|describedby|labelledby)="([^"]+)"/g))
    for(const id of label.split(/\s+/))assert.ok(ids.includes(id),path+' → '+id);
   for(const [,file] of doc.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))
      assert.ok(existsSync(resolve(root,'.'+file.split('?')[0])),file);
 }
 const legacy=JSON.parse(read('assets/legacy.js').match(/const pages = (\{[\s\S]*?\});/)[1]);
 for(const dest of Object.values(legacy))target(dest,'/');
 assert.equal(legacy.atuacao,'/servicos/');
 assert.equal(legacy.experiencia,'/experiencia/');
 assert.equal(legacy.projetos,'/projetos/');
});
check('Prior experience links have permanent redirects and an HTML fallback',()=>{
 const redirects={"/experiencia/softex/": "/experiencia/desenvolvimento-de-software/", "/experiencia/box-comunicacao/": "/experiencia/marketing-imobiliario/", "/experiencia/ifg/": "/experiencia/mobilidade-urbana/", "/experiencia/ciag3/": "/experiencia/midia-paga/", "/experiencia/soub-digital/": "/experiencia/gestao-de-marketing/"};
 for(const [from,to] of Object.entries(redirects)){
   assert.ok(!pages.has(from) && pages.has(to));
   assert.ok(read('.htaccess').includes('RewriteRule ^'+from.slice(1,-1)+'(?:/index') && read('.htaccess').includes(' '+to+' [R=301,L]'));
   const fallback=read('.'+from+'index.html');
   assert.ok(fallback.includes('noindex,follow') && fallback.includes('content="0;url='+to+'"'));
 }
});
check('TDD article offers the five runnable examples shown in the exercise',()=>{
 const article=pages.get('/blog/tdd-na-pratica/');
 const file='assets/pedidos.test.mjs';
 assert.ok(article.includes('href="/'+file+'" download="pedidos.test.mjs"'));
 const report=execFileSync(process.execPath,['--test','--test-reporter=tap',file],
   {cwd:root,encoding:'utf8',timeout:15000});
 assert.match(report,/^# tests 5$/m);
 assert.match(report,/^# pass 5$/m);
 assert.match(report,/^# fail 0$/m);
});
check('Blog index and standalone articles',()=>{
 const entries=[...pages.keys()].filter(k=>/^\/blog\/.+\/$/.test(k));
 assert.ok(entries.length>=17);
 for(const key of entries){
  const doc=pages.get(key);
  assert.ok(pages.get('/blog/').split('<main')[1].includes('href="'+key+'"'));
  assert.ok(doc.includes('BlogPosting')&&doc.includes('<time datetime=')&&doc.includes('class="reading"'));
  assert.ok(doc.includes('href="/blog/"') && doc.includes('Próxima leitura'));
 }
});
check('Lead Intelligence has no documentation panel or development links',()=>{
 assert.doesNotMatch(lead,/class="sources"|Documentação e código|drive\.google|github\.com|A implantação desta página|preparado a partir de documentos/);
 assert.doesNotMatch(html,/sprint-03-homologacao|Acompanhar testes|Documentação no Drive|Código e homologação/);
 assert.match(lead,/Dados sintéticos/);
 assert.equal((lead.match(/role="tab"/g)||[]).length,4);
 for(const demo of [lead,studio])assert.ok(demo.includes('href="/projetos/"'));
});
check('Lead Intelligence opens an offline demo with separate access for the team',()=>{
 const rootPage=read('lead-intelligence/index.html');
 assert.ok(rootPage.includes("connect-src 'none'"));
 assert.ok(rootPage.includes('href="/lead-intelligence/entrar/"'));
 assert.equal((rootPage.match(/href="\/lead-intelligence\/teste\/"/g)||[]).length,1);
 const trial=read('lead-intelligence/teste/index.html');
 const rules=read('lead-intelligence/teste/.htaccess');
 assert.ok(trial.includes('noindex') && rules.includes('no-store') && rules.includes("frame-ancestors 'none'"));
 const trialOrigin='https://lead-intelligence-trial-15-1018731261.us-central1.run.app';
 const apiOrigin='https://lead-intelligence-api-prod-1018731261.us-central1.run.app';
 assert.ok(rules.includes(trialOrigin) && !rules.includes(apiOrigin));
 const paths=[...trial.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(x=>x[1]);
 assert.ok(paths.length>4);
 for(const file of paths) {
  assert.ok(file.startsWith('/lead-intelligence/teste/_next/static/'),file);
  assert.ok(existsSync(resolve(root,'.'+file)),file);
 }
 const scripts=paths.filter(file=>file.endsWith('.js')).map(file=>read('.'+file)).join('\n');
 // The shared host validator compares both origins. Only the trial origin may be a configured endpoint.
 const customerRules=read('lead-intelligence/entrar/.htaccess');
 assert.ok(customerRules.includes(apiOrigin) && !customerRules.includes(trialOrigin));
 assert.ok(scripts.includes('"'+trialOrigin+'/api".trim('));
 const endpoints=scripts.split(apiOrigin).slice(1);
 for(const occurrence of endpoints) assert.match(occurrence,/^\/api"!==[a-zA-Z_$][\w$]*\)throw /);
 const demo=rootPage+read('lead-intelligence/demo.js')+read('lead-intelligence/planilha.js')+read('lead-intelligence/conversas.js');
 assert.doesNotMatch(demo,/firebase|localStorage|sessionStorage|indexedDB|XMLHttpRequest|fetch[(]|sendBeacon|run[.]app|_next/i);
 assert.ok(read('lead-intelligence/demo.css').includes('.stats'));
});
check('Lead Intelligence protects the dedicated sign-in bundle',()=>{
 const app=read('lead-intelligence/entrar/index.html');
 assert.ok(read('assets/project-links.js').includes('lead: "'+origin+'/lead-intelligence/"'));
 assert.ok(app.includes('noindex'));
 const files=[...app.matchAll(/(?:src|href)="([^"]+)"/g)].map(x=>x[1]);
 assert.ok(files.length>4);
 for(const path of files){
  assert.ok(path.startsWith('/lead-intelligence/entrar/_next/static/'),path);
  assert.ok(existsSync(resolve(root,'.'+path)),path);
 }
});
check('Portrait stays archived and is never requested, including on mobile',()=>{
 const nav=readFileSync(resolve(root,'assets/navigation.js'),'utf8');
 const projects=readFileSync(resolve(root,'assets/project-links.js'),'utf8');
 // A portrait orientation media query names a viewport, not an image.
 const assetCSS=css.replace(/\(orientation:\s*portrait\)/gi,'');
 assert.ok(!/retrato|portrait|profissional\.webp/i.test(html+assetCSS+nav+projects));
 for(const path of ['wk-editorial.svg','estudo-leads.webp','estudo-studio.webp'])assert.ok(html.includes('src="/assets/'+path+'"'));
 for(const [,asset] of css.matchAll(/url\(["']?\.\/([^"')]+)/g))assert.ok(existsSync(resolve(root,'assets',asset.split('?')[0])),asset);
});
check('The gallery opens the actual cases and the service questions expand without JS',()=>{
 const gallery=[...html.matchAll(/<a class="case-view" href="([^"]+)"[^>]*>([\s\S]+?)<\/a>/g)];
 assert.deepEqual(gallery.map(m=>m[1]),['/demos/lead-intelligence/index.html','/demos/studio-visual/index.html']);
 for (const [,url,card] of gallery){
  assert.ok(existsSync(resolve(root,'.'+url)));
  assert.match(card,/<img alt="" width="\d+" height="\d+" loading="lazy"[^>]*>/);
 }
 const services=pages.get('/servicos/');
 const areas=[...services.matchAll(/<article id="([^"]+)">\s*<details>([\s\S]*?)<\/details>/g)];
 assert.deepEqual(areas.map(m=>m[1]),['web','automacoes','campanhas','dados','produtos','ia']);
 for(const [,id,detail] of areas){
  assert.match(detail,/<summary>.*<span>[^<>]+<\/span><\/summary>/,id);
  assert.match(detail,/<h3>[^<>]+\?<\/h3>/,id);
  assert.match(detail,/class="service-example"/,id);
  assert.ok(detail.includes('href="https://wa.me/') && detail.includes('class="more" href="/'),id);
 }
 assert.ok(services.includes('src="/assets/elos-de-vidro.webp"'));
 assert.ok(css.includes('url("./placas-opticas.webp")'));
});
check('Brand home, internal profiles, project links and sitemap describe the same site',()=>{
 const graph=doc=>JSON.parse(doc.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1])['@graph'];
 const homeData=graph(home);
 const front=homeData.find(n=>n['@type']==='WebPage');
 const brand=homeData.find(n=>n['@type']==='Brand');
 assert.equal(front.url,origin+'/');
 assert.equal(brand.name,'Creative Digital Lab');
 assert.equal(front.mainEntity['@id'],brand['@id']);
 assert.equal(front.isPartOf['@id'],homeData.find(n=>n['@type']==='WebSite')['@id']);
 assert.ok(!homeData.some(n=>n['@type']==='Person'));
 const linkedin='https://www.linkedin.com/in/karen-pacheco-b70264272/';
 for(const [path,doc] of pages){
  if(path==='/')continue;
  const person=graph(doc).find(n=>n['@type']==='Person');
  assert.deepEqual(person.sameAs.filter(url=>new URL(url).hostname==='www.linkedin.com'),[linkedin],path);
 }
 assert.ok(pages.get('/contato/').includes('href="'+linkedin+'"'));
 assert.ok(read('README.md').includes('[LinkedIn]('+linkedin+')'));
 const projects=graph(gallery).find(n=>n['@type']==='ItemList').itemListElement;
 assert.equal(projects.length,3);
 for(const project of projects) {
  assert.equal(new URL(project.url).pathname,'/projetos/');
  assert.ok(identifiers(gallery).includes(new URL(project.url).hash.slice(1)));
 }
 assert.ok(read('robots.txt').includes(origin+'/sitemap.xml'));
});
check('One complete experience per area and dedicated education pages',()=>{
 const jobs=[...pages.keys()].filter(path=>path.startsWith('/experiencia/'));
 assert.equal(jobs.length,6);
 for(const key of jobs){
  const page=pages.get(key);
  assert.doesNotMatch(page,/BC Energia|SOUB Digital|CiaG3|Box Comunica|Softex|IFG|Instituto Federal de Goiás|box-comunicacao|soub-digital/i,key);
  assert.ok(page.includes('class="role-focus"') && page.includes('Atividades, ferramentas e decisões'));
  assert.ok((page.match(/<h4 /g)||[]).length>=4);
  assert.equal((page.match(/class="position"/g)||[]).length,1);
  assert.equal((page.match(/<details>/g)||[]).length,1);
  for(const job of jobs)assert.ok(page.includes('href="'+job+'"'));
 }
 assert.equal(pages.get('/formacao/').match(/class="wk-learning-card"/g).length,4);
 assert.equal(pages.get('/certificacoes/').match(/class="credential-record"/g).length,12);
});
check('Every portfolio page offers three distinct next destinations',()=>{
 for (const [route, doc] of pages) {
   const menus = [...doc.matchAll(/<nav class="read-next"[^>]*>([\s\S]*?)<\/nav>/g)];
   assert.equal(menus.length,1,route);
   const links = [...menus[0][1].matchAll(/<a href="([^"]+)"><span>[^<]+<\/span><small>[^<]+<\/small><\/a>/g)];
   assert.equal(links.length,3,route);
   const paths = new Set(links.map(link=>link[1]));
   assert.equal(paths.size,3,route);
   for (const href of paths) assert.ok(pages.has(href)&&href!==route,route+' → '+href);
 }
});
check('Home connects directly to both demos, the gallery and the skills page',()=>{
 const main=home.split('<main')[1].split('</main>')[0];
 const demos=[...main.matchAll(/class="selected-work" href="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(demos,['/demos/lead-intelligence/index.html','/demos/studio-visual/index.html']);
 for(const route of ['/competencias/','/projetos/','/blog/'])assert.ok(main.includes('href="'+route+'"'));
});
check('Home showcases the two current interfaces, CDA and three separate reads',()=>{
 const content=home.split('<main')[1].split('</main>')[0];
 assert.equal((content.match(/class="ed-gallery"/g)||[]).length,2);
 assert.ok(content.includes('href="#destaques"')&&content.includes('href="/projetos/#projeto-cda"'));
 assert.ok(content.indexOf('id="destaques"')<content.indexOf('id="especialidades"'));
 for(const file of ['marketing-os-painel.webp','marketing-os-editor.webp'])
   assert.ok(content.includes('src="/assets/'+file+'"'),file);
 assert.ok(!content.includes('/assets/estudo-studio.webp'));
 const reads=new Set([...content.matchAll(/class="front-story" href="([^"]+)"/g)].map(m=>m[1]));
 assert.equal(reads.size,3);
 for(const path of reads)assert.ok(path.startsWith('/blog/')&&pages.get(path)?.includes('BlogPosting'),path);
});
check('Experience periods and links to formative positions',()=>{
 const dates={
   '/experiencia/':['2026-05','2026-12'],
   '/experiencia/desenvolvimento-de-software/':['2026-04','2026-06'],
   '/experiencia/marketing-imobiliario/':['2026-02','2026-05'],
   '/experiencia/mobilidade-urbana/':['2024-10','2025-02'],
   '/experiencia/midia-paga/':['2023-04','2025-05'],
   '/experiencia/gestao-de-marketing/':['2017-12','2021-12']
 };
 for(const [route,months] of Object.entries(dates)){
   const main=pages.get(route).split('<main')[1].split('</main>')[0];
   assert.deepEqual([...main.matchAll(/<time datetime="([^"]+)"/g)].map(m=>m[1]),months,route);
   assert.ok(main.includes('href="'+route+'" aria-current="page"'),route);
 }
 const education=pages.get('/formacao/');
 for(const [key,hours] of [['desenvolvimento-de-software',240],['mobilidade-urbana',300]]){
   assert.ok(education.includes('href="/experiencia/'+key+'/"'));
   assert.ok(pages.get('/experiencia/'+key+'/').includes(hours+' horas'));
 }
 assert.ok(education.includes('Previsão de conclusão em 2029'));
});
check('Course providers and expired credentials are distinguished',()=>{
 const [current,history]=pages.get('/certificacoes/').split('<details class="credential-additional">');
 for(const provider of ['Conversion','Unibc','Staage','IFMS','DevMedia','Udemy','Alfahelix'])assert.ok(current.includes(provider),provider);
 assert.ok(!current.includes('Skillshop'));
 assert.ok(history.includes('Skillshop')&&history.includes('Validade encerrada em abril de 2025'));
});
check('All expected editorial sections remain',()=>{
 for(const id of ['inicio','projetos','sobre','perfil-detalhado','experiencia','competencias','atuacao','formacao','certificacoes','contato'])assert.ok(html.includes('id="'+id+'"'),id);
});
check('Documented career and education content remains',()=>{
 for(const phrase of ['Analista de Growth','Residente em Desenvolvimento de Software','Gestora de Marketing e Performance','Estagiária em Logística e Mobilidade Urbana','Gestora de Tráfego Pago','Gerente de Marketing Digital','Técnico Integrado em Transporte Rodoviário','Residência Tecnológica','CDA · Ciclo de Desempenho e Avaliação'])assert.ok(html.includes(phrase),phrase);
});
check('Two main portfolio projects',()=>assert.equal((html.match(/class="wk-redesign-project"/g)||[]).length,2));
check('Eight skills groups and Marketing OS live examples',()=>{
 assert.equal((html.match(/class="wk-skill-group"/g)||[]).length,8);
 for(const p of ['href="/studio-visual/"','Landing page institucional','Blog de tecnologia','Campanha de lançamento'])assert.ok(html.includes(p),p);
});
check('Skills, studio process and contact channels',()=>{
 const groups=[...skills.matchAll(/<article class="wk-skill-group"[^>]*>([\s\S]*?)<\/article>/g)];
 assert.equal(groups.length,8);
 for(const [,group] of groups){
   assert.equal((group.match(/<li>/g)||[]).length,4);
   assert.ok(group.includes('<summary>') && group.includes('<h3>') && group.includes('href="/'));
 }
 const method=pages.get('/estudio/').split('class="obsidian-method"')[1].split('</section>')[0];
 assert.equal((method.match(/<details>/g)||[]).length,4);
 const contact=pages.get('/contato/');
 assert.ok(contact.includes('href="mailto:creativedigitallabwanessakaren@gmail.com"'));
 assert.ok(contact.includes('href="https://wa.me/5562993079183"'));
 assert.ok(contact.includes('href="https://github.com/wanessakarenn-ship-it"'));
});
check('Static image assets exist',()=>{
 assert.ok(pages.size>0);
 for(const name of ['wk-office-reference.avif','retrato-profissional.webp'])assert.ok(existsSync(resolve(root,'assets',name)),name);
});
check('CSS blocks balanced and breakpoints present',()=>{
 let depth=0;for(const c of css){if(c==='{')depth++;if(c==='}')assert.ok(--depth>=0)}
 assert.equal(depth,0);
 for(const p of ['max-width: 799px','min-width: 800px','prefers-reduced-motion'])assert.ok(css.includes(p),p);
});
check('Accessibility foundations',()=>{
 assert.ok(html.includes('role="progressbar"')&&html.includes('aria-valuenow="46.93"'));
 for(const [,label] of html.matchAll(/aria-(?:controls|describedby|labelledby)="([^"]+)"/g))
  for(const id of label.split(/\s+/))assert.ok(html.includes('id="'+id+'"'),id);
 assert.ok(html.includes('aria-expanded="false"'));
 assert.ok(html.includes('aria-controls="mobile-menu"'));
 assert.ok(css.includes(':focus-visible'));
});
check('Studio case has no repository CTA and opens published frontend',()=>{
 assert.ok(!html.includes('>Ver repositório'),'main project repository CTA still present');
 assert.ok(!studio.includes('>Ver repositório'),'case repository CTA still present');
 assert.ok(studio.includes('href="/studio-visual/"'));
 assert.ok(studio.includes('href="/studio-visual/dashboard.html"'));
 assert.ok(studio.includes('href="/studio-visual/#utm"'));
 assert.ok(![gallery,studio].some(page=>page.includes('studio-visual-preview.vercel.app')));
 assert.ok(read('assets/project-links.js').includes('studio: "' + origin + '/studio-visual/"'));
 assert.ok(studio.includes('/studio-visual/studio-v2.html'));
});
check('Article dates, permanent public redirects and helpful 404',()=>{
 const index=read('blog/index.html');
 assert.equal((index.match(/"dateModified":/g)||[]).length,17);
 for(const [path,page] of pages){
  if(!/^\/blog\/[^/]+\/$/.test(path))continue;
  const published=page.match(/"datePublished": "([0-9-]+)"/)[1];
  const changed=page.match(/"dateModified": "([0-9-]+)"/)[1];
  assert.ok(changed>=published && sitemap.includes(path+'</loc><lastmod>'+changed+'</lastmod>'));
 }
 const rules=read('.htaccess');
 assert.match(rules,/ErrorDocument 404 \/404.html/);
 assert.ok(rules.includes('https://creativedigitallab.com.br/$1 [R=301,L]'));
 const recovery=read('404.html');
 for(const url of ['/','/blog/','/contato/'])assert.ok(recovery.includes('href="'+url+'"'));
 assert.ok(recovery.includes('noindex') && !recovery.includes('gtm-public'));
});
check('Marketing OS entry points use the deployed local bundles',()=>{
 for(const name of ['index','studio-v2','dashboard','legacy','showcase']){
  const doc=read('studio-visual/'+name+'.html');
  assert.ok(doc.includes('name="robots" content="noindex,nofollow"'),name);
  const urls=[...doc.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(match=>match[1]);
  assert.ok(urls.some(url=>url.endsWith('.js'))&&urls.some(url=>url.endsWith('.css')),name);
  for(const url of urls){
   assert.ok(url.startsWith('/studio-visual/assets/'),url);
   assert.ok(existsSync(resolve(root,'.'+url)),url);
  }
 }
 assert.ok(read('STUDIO VISUAL/index.html').includes('href="/studio-visual/"'));
});
check('Studio case editorial sections, controls and examples remain',()=>{
 for(const value of ['visao-geral','exemplos','blocos','experimentar'])assert.ok(studio.includes('id="'+value+'"'),value);
 for(const value of ['Landing page institucional','Blog de tecnologia','Campanha de lançamento'])assert.ok(studio.includes(value),value);
 for(const value of ['id="desktop"','id="mobile"','id="undo"','id="redo"','id="reset"','id="export"'])assert.ok(studio.includes(value),value);
 const ids=[...studio.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 for(const [,id] of studio.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(id),'Broken anchor '+id);
});
check('Recovery uses official WK mark and six compact specialties',()=>{
 assert.ok(html.includes('class="wk-approved-mark"'));
 assert.ok(html.includes('class="wk-header-official-mark"'));
 const hero=home.split('<main')[1].split('</main>')[0];
 assert.equal((hero.match(/<svg viewBox="0 0 24 24"/g)||[]).length,6);
 for(const phrase of ['Web e sistemas','Experiência e design','Engenharia de soluções','Inteligência aplicada','Processos e integrações','Negócios e performance'])assert.ok(hero.includes(phrase),phrase);
 assert.ok(!hero.includes('cdl-aurora'),'obsolete decorative SVG was not removed');
});
// O nome continua ausente da assinatura. As únicas exceções são os destinos oficiais.
const socialProfiles=['https://www.instagram.com/karenn.520/','https://www.facebook.com/WanessaKarenn'];
const studioAddress='creativedigitallabwanessakaren@gmail.com';
const withoutDestinations=markup=>[...socialProfiles,studioAddress,'mailto:'+studioAddress].reduce(
 (doc,destination)=>doc.replaceAll('"'+destination+'"','""'),markup);
check('Public identity and privacy choices are linked on every page',()=>{
 for(const [path,doc] of pages){
  const footer=doc.match(/<footer>[\s\S]*?<\/footer>/)[0];
  const data=JSON.parse(doc.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
  const studio=data['@graph'].find(node=>node['@type']==='Organization');
  assert.deepEqual(studio.sameAs,socialProfiles,path);
  assert.equal(studio.email,studioAddress,path);
  assert.ok(studio.logo && studio.url===origin+'/' && studio.contactPoint.telephone===studio.telephone,path);
  for(const url of socialProfiles) {
    assert.ok(footer.includes('href="'+url+'" target="_blank" rel="noopener noreferrer"'),path);
    if(path==='/contato/') assert.ok(doc.split('</main>')[0].includes('href="'+url+'"'),path);
  }
  assert.doesNotMatch(doc,/fbclid=/);
  const privacy=path==='/'?'privacy':'privacidade', terms=path==='/'?'terms':'termos';
  assert.ok(footer.includes('href="/'+privacy+'/"') && footer.includes('href="/'+terms+'/"') && footer.includes('data-cdl-cookies'),path);
  assert.equal(studio.address.addressCountry,'BR',path);
 }
});
check('Institutional footers on the full site and personal bylines on blog posts',()=>{
 for(const [path,doc] of pages){
  const footers=doc.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/g)||[];
  assert.equal(footers.length,1,path);
  assert.ok(footers[0].includes('<p>© 2026 Creative Digital Lab.</p>'),path);
  assert.doesNotMatch(withoutDestinations(footers[0]),/wanessa|karen/i,path);
  assert.ok(footers[0].includes('src="/assets/wk-editorial.svg"'),path);
  if(/^\/blog\/.+\/$/.test(path))assert.match(doc,/<p class="byline">Wanessa Karen /,path);
 }
 for(const demo of [lead,studio]){
  for(const footer of demo.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/g)||[]) assert.doesNotMatch(footer,/wanessa\s+karen/i);
 }
});
check('First fold semantic and text requirements',()=>{
 assert.ok(home.includes('<p class="signature">Marketing e tecnologia</p>'));
 assert.doesNotMatch(withoutDestinations(home),/wanessa|karen|wk-reference-masthead__name/i);
 assert.ok(home.includes('<title>Creative Digital Lab — Tecnologia e marketing</title>'));
 assert.ok(home.includes('property="og:title" content="Creative Digital Lab — Tecnologia e marketing"'));
 assert.ok(!html.includes('wk-reference-divider'));
 assert.ok(html.includes('class="wk-header-name"') || html.includes('wk-header-name'));
 const title=html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
 assert.equal(title,'Tecnologia, criatividade e inteligência em movimento.');
 assert.ok(html.includes('Desenvolvo experiências digitais, sistemas e soluções inteligentes que conectam estratégia, design e tecnologia.'));
 const hero=home.slice(home.indexOf('<section class="prism-hero'),home.indexOf('class="wk-expertise-band'));
 assert.ok(hero.includes('href="/projetos/"'));
 assert.ok(hero.includes('href="/contato/"'));
 assert.equal(hero.match(/<h1/g)?.length||0,1);
});
check('Editorial labels use names and whitespace, keeping the professional figures',()=>{
 assert.ok(!/data-index=|class="(?:project-index|service-number)"|<hr\b/.test(html));
 assert.ok(!/>\s*0\d\s*(?:<|\/)|>\s*1[01]\s*\//.test(html));
 assert.ok(!/attr\(data-index\)|counter\(|text-decoration:\s*underline/.test(css));
 const features=studio.match(/<div class="studio-feature-strip"[\s\S]+?<\/div>\s*<\/div>/)?.[0];
 assert.ok(features&&!/<span>\d+<\/span>/.test(features));
 for(const text of ['+7','46,93%','9,79 / 10','440 horas','8,57 / 10'])assert.ok(html.includes(text),text);
});
check('Case links stay with their descriptions and actions with their project',()=>{
 for(const project of ['lead','studio','cda']){
  const card=html.split('aria-labelledby="'+(project==='cda'?'cda-title':project+'-card-title')+'"')[1]?.split('</article>')[0];
  assert.ok(card&&card.includes('data-platform="'+project+'"'));
  if(project!=='cda')assert.ok(card.split('class="project-tech"')[0].includes('href="/demos/'));
 }
});
check('Home preloads the responsive WebP and declares the social JPEG size',()=>{
 const original=readFileSync(resolve(root,'assets/obsidian-hero.jpg'));
 assert.equal(original[0],255);assert.equal(original[1],216);
 assert.ok(original.length>10000);
 const cover=readFileSync(resolve(root,'assets/obsidian-social.jpg'));
 const header=cover.indexOf(Buffer.from([0xff,0xc2]));
 assert.ok(header>0);
 assert.equal(cover.readUInt16BE(header+5),675);
 assert.equal(cover.readUInt16BE(header+7),1200);
 for(const doc of pages.values())if(doc.includes('/assets/obsidian-social.jpg')){
  assert.ok(doc.includes('property="og:image:width" content="1200"'));
  assert.ok(doc.includes('property="og:image:height" content="675"'));
 }
 assert.ok(home.includes('property="og:image" content="'+origin+'/assets/obsidian-social.jpg"'));
 for(const width of [820,1360]){
  const variant='assets/obsidian-hero-luz-'+width+'.webp';
  assert.ok(home.includes(variant+' '+width+'w'));
  assert.ok(readFileSync(resolve(root,variant)).length<50000);
 }
 const backdrop=readFileSync(resolve(root,'assets/obsidian-hero-luz.webp'));
 assert.equal(backdrop.toString('ascii',0,4),'RIFF');
 assert.equal(backdrop.toString('ascii',8,12),'WEBP');
 assert.ok(backdrop.length<original.length);
 assert.ok(home.includes('rel="preload" as="image" href="/assets/obsidian-hero-luz.webp"'));
 assert.ok(home.includes('class="studio-scene" src="/assets/obsidian-hero-luz.webp"'));
 assert.ok(!home.includes('href="/assets/obsidian-hero.jpg"'));
});
check('The plant, books and prism share a single decorative photograph',()=>{
 const start=home.indexOf('<section class="prism-hero');
 const hero=home.slice(start,home.indexOf('</section>',start));
 assert.equal((hero.match(/<img\b/g)||[]).length,1);
 assert.ok(hero.includes('alt="" fetchpriority="high"'));
 assert.doesNotMatch(home+css,/prisma-optico\.webp|class="optic"/);
});
check('Obsidian styles linked and inline styles externalized',()=>{
 assert.ok(!html.includes('cdn.tailwindcss.com'));
 assert.ok(css.includes('url("./wk-office-reference.avif")'));
 assert.ok(!/<style\b/.test(html));assert.ok(html.includes('obsidian-prism'));
});
check('Studio preview remains accessible without project repository CTA',()=>{
 const studio=html.slice(html.indexOf('id="studio-card-title"'),html.indexOf('</article>',html.indexOf('id="studio-card-title"')));
 assert.ok(studio.includes('href="/studio-visual/"'));
 assert.ok(!studio.includes('>Ver repositório'));
 assert.ok(studio.includes('wk-studio-examples'));
});
check('Public projects do not include a Git project card',()=>{
 const area=gallery.split('<main')[1].split('</main>')[0];
 const titles=[...area.matchAll(/<h2(?:\s[^>]*)?>([\s\S]*?)<\/h2>/g)].map(x=>x[1].replace(/<[^>]*>/g,'').replace(/^\d+ \/ /,'').trim());
 assert.ok(!titles.some(x=>/^git(?:hub)?$/i.test(x)),'Git project still visible');
 assert.ok(titles.includes('Lead Intelligence AI'));
 assert.ok(titles.includes('Marketing OS'));
 assert.equal((area.match(/class="wk-redesign-project"/g)||[]).length,2);
});
check('Git versioning remains a technical skill',()=>{

 assert.ok(skills.includes('Git, GitHub e GitLab'));
});
check('Immersive hero and three configurable platform buttons',()=>{assert.ok(!html.includes('class="obsidian-hero-media"'));assert.ok(!html.includes('class="wk-redesign-project__visual '));assert.equal((html.match(/data-platform="[^"]+" disabled/g)||[]).length,3);assert.ok(existsSync(resolve(root,'assets/project-links.js')));});
check('Complete editorial covers, stable bookmarks and local exercises',()=>{
 const index=pages.get('/blog/');
 const articles=[...pages].filter(([path])=>/^\/blog\/.+\/$/.test(path));
 const labs=new Set();
 const covers=new Set();
 for(const [path,doc] of articles) {
   const key=path.split('/')[2];
   assert.ok(index.includes('data-entry="'+key+'"'));
   assert.ok([index,doc].every(d=>d.includes('data-save="'+key+'"')));
   assert.ok(doc.includes('value="'+origin+path+'" data-address'));
   assert.doesNotMatch(doc,/\{icon\(|<form\b/);
   const cover=doc.match(/property="og:image" content="([^"]+)"/)[1];
   assert.ok([index,doc].every(d=>d.includes('src="'+new URL(cover).pathname+'"')),cover);
   assert.ok(doc.includes('id="pratica"')&&doc.includes('href="#pratica"'));
   covers.add(cover);
   labs.add(doc.match(/data-lab="([^"]+)"/)[1]);
 }
 assert.equal(covers.size,articles.length);
 assert.equal(articles.filter(([,doc])=>doc.includes('data-caderno hidden')).length,12);
 assert.doesNotMatch(read('assets/caderno.js'),/fetch\(|sendBeacon\(|XMLHttpRequest|innerHTML|localStorage/);
 assert.deepEqual([...labs].sort(),['bdd', 'campanha', 'campos', 'contagem', 'crm', 'custos', 'distribuicao', 'duplicata', 'evidencias', 'feedback', 'navigation', 'perdas', 'promessa', 'retorno', 'tdd', 'tempo', 'utm']);
 assert.equal((gallery.match(/ data-caption="/g)||[]).length,6);
 assert.equal((html.match(/src="\/assets\/gravura-[^"]+\.svg"/g)||[]).length,6);
 assert.doesNotMatch(read('assets/editorial.js'),/fetch\(|sendBeacon\(|XMLHttpRequest|innerHTML/);
});
check('Public catalogue only covers published pages, including all posts',()=>{
 const catalog=read('llms.txt'), markdown=read('index.md');
 assert.ok(catalog.startsWith('# Creative Digital Lab\n\n> '));
 for(const path of pages.keys()) if(/^\/blog\/.+\/$/.test(path)) assert.ok(catalog.includes(origin+path+')'),path);
 for(const [,href] of (catalog+'\n'+markdown).matchAll(/\]\((https:[^)]+)\)/g)){
  const url=new URL(href);
  if(url.origin!==origin || url.pathname==='/llms.txt')continue;
  assert.ok(pages.has(url.pathname),href);
  if(url.hash)assert.ok(identifiers(pages.get(url.pathname)).includes(url.hash.slice(1)),href);
 }
 const card=JSON.parse(read('.well-known/mcp/server-card.json'));
 assert.equal(card.remotes[0].url,origin+'/mcp/');
 assert.deepEqual(card.capabilities,{tools:{listChanged:false}});
 assert.equal(card.endpoint,card.remotes[0].url);
 assert.ok(home.includes('action="/llms.txt" toolname="abrir_indice"'));
 assert.equal(JSON.parse(read('.well-known/ai-catalog.json')).entries[0].url,origin+'/.well-known/mcp/server-card.json');
 for(const path of ['assets/webmcp.js','mcp/index.php']) {
  const source=read(path);
  assert.match(source,/consultar_catalogo/);
  assert.match(source,/llms\.txt/);
 }
 assert.match(read('robots.txt'),/Content-Signal: search=yes, ai-input=yes, ai-train=no/);
});
for(const [status,name,error] of checks)console.log(status+' '+name+(error?': '+error:''));
if(checks.some(x=>x[0]==='FAIL'))process.exitCode=1;
{
 const entry = read('cda/index.html');
 const secure = read('cda/area.html');
 assert.match(entry, /connect-src 'none'/);
 assert.match(entry, /form-action 'none'/);
 assert.doesNotMatch(entry, /firebase|vercel|identitytoolkit/i);
 assert.match(secure, /identitytoolkit/);
 const cdaRules=read('cda/.htaccess');
 assert.ok(cdaRules.includes('area.html [L]'));
 assert.match(cdaRules, /<Files "index[.]html">\s+Header set Cache-Control "public, max-age=60, s-maxage=300, stale-while-revalidate=30"/);
 assert.match(cdaRules, /<FilesMatch "[^"]*area[^"]*">\s+Header set Cache-Control "no-store"/);
 assert.ok(gallery.includes('data-platform="cda" disabled>Abrir demonstração'));
 for(const [,file] of entry.matchAll(/src="(\/cda\/[^"]+\.js)"/g)){
   assert.doesNotMatch(read('.'+file), /@CDA:|firebase-config|identitytoolkit|\.vercel\.app|localStorage|sessionStorage|XMLHttpRequest|\/auth\/login|\/usuarios\/me/i);
 }
 assert.ok(read('assets/project-links.js').includes('cda: "' + origin + '/cda/"'));
 assert.ok(!sitemap.includes('/cda/'));
 assert.match(entry, /name="robots" content="noindex/);
 assert.match(entry, /src="\/cda\/static\/js\/index\./);
 assert.match(read('cda/.htaccess'), /RewriteBase \/cda\//);
 assert.match(read('cda/modelos/modelo_importacao_cda.csv'), /matricula;nome;email;cargo;perfil;gestor_email/);
 for(const [,file] of (entry+secure).matchAll(/(?:src|href)="(\/cda\/[^"]+)"/g)){
   assert.ok(existsSync(resolve(root,'.'+file)),file);
   if(file.endsWith('.js'))assert.doesNotMatch(read('.'+file),/AIza[\w-]{35}|postgres(?:ql)?:\/\/|BEGIN PRIVATE KEY|@gmail\.com/);
 }
 console.log('PASS CDA public demo, isolated assets, import template and private login');
}
{
 // A ferramenta da home deve funcionar antes do CSS e dos scripts de navegação.
 const match=home.match(/<script id="cdl-webmcp">([\s\S]*?)<\/script>/);
 assert.ok(match && match.index < home.indexOf('<link rel="stylesheet"'));
 assert.doesNotMatch(home,/src="\/assets\/webmcp\.js/);
 const catalog=read('llms.txt');
 for(const mode of ['document','navigator','toolManager','off','iframe','rejected']){
   const tools=[], requests=[];
   const registry={registerTool(tool){
     if(mode==='rejected')return Promise.reject(new Error('API indisponível'));
     tools.push(tool);
   }};
   const self={};
   const context={
     window:{self,top:mode==='iframe'?{}:self},
     document:{},navigator:{},
     async fetch(url,options){
       requests.push([url,options.credentials,options.redirect]);
       return {ok:true,text:async()=>catalog};
     }
   };
   if(['document','iframe','rejected'].includes(mode))context.document.modelContext=registry;
   if(['document','navigator'].includes(mode))context.navigator.modelContext=registry;
   if(mode==='toolManager')context.window.toolManager=registry;
   await runInNewContext(match[1],context);
   assert.equal(requests.length,0);
   assert.equal(tools.length,['off','iframe','rejected'].includes(mode)?0:1,mode);
   if(!tools.length)continue;
   const [tool]=tools, info=tool.naturalLanguageProperties??tool;
   assert.equal(tool.name,'consultar_catalogo');
   assert.ok(info.description && info.annotations.readOnlyHint);
   assert.equal(info.inputSchema.type,'object');
   assert.equal(info.inputSchema.additionalProperties,false);
   assert.equal((await tool.execute({})).content[0].text,catalog);
   assert.deepEqual(requests,[['/llms.txt','omit','error']]);
 }
 console.log('PASS early WebMCP registration, read-only catalogue and browser fallbacks');
}
