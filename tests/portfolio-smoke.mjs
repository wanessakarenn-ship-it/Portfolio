import {readFileSync, existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {resolve, dirname} from 'node:path';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const html=readFileSync(resolve(root,'index.html'),'utf8');
const css=readFileSync(resolve(root,'assets/obsidian-prism.css'),'utf8');
const studio=readFileSync(resolve(root,'demos/studio-visual/index.html'),'utf8');
const checks=[];
function check(name,fn){try{fn();checks.push(['PASS',name]);}catch(error){checks.push(['FAIL',name,error.message]);}}
check('One primary heading',()=>assert.equal((html.match(/<h1\b/g)||[]).length,1));
check('The home page loads a single local stylesheet including its cache key',()=>{
 const styles=[...html.matchAll(/<link [^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
 assert.deepEqual(styles,['assets/obsidian-prism.css']);
 assert.ok(!/cdnjs|fonts\.googleapis|cdn\.tailwindcss|@import/i.test(html+css));
});
check('Portrait stays archived and is never requested, including on mobile',()=>{
 const nav=readFileSync(resolve(root,'assets/navigation.js'),'utf8');
 const projects=readFileSync(resolve(root,'assets/project-links.js'),'utf8');
 // A portrait orientation media query names a viewport, not an image.
 const assetCSS=css.replace(/\(orientation:\s*portrait\)/gi,'');
 assert.ok(!/retrato|portrait|profissional\.webp/i.test(html+assetCSS+nav+projects));
 assert.deepEqual([...html.matchAll(/<img [^>]*src="([^"]+)"/g)].map(m=>m[1]),[
   'assets/wk-editorial.svg','assets/estudo-leads.webp','assets/estudo-studio.webp','assets/wk-editorial.svg'
 ]);
 for(const [,asset] of css.matchAll(/url\(["']?\.\/([^"')]+)/g))assert.ok(existsSync(resolve(root,'assets',asset.split('?')[0])),asset);
});
check('The gallery opens the actual cases and the service questions expand without JS',()=>{
 const gallery=[...html.matchAll(/<a class="case-view" href="([^"]+)"[^>]*>([\s\S]+?)<\/a>/g)];
 assert.deepEqual(gallery.map(m=>m[1]),['demos/lead-intelligence/index.html','demos/studio-visual/index.html']);
 for (const [,url,card] of gallery){
  assert.ok(existsSync(resolve(root,url)));
  assert.match(card,/<img alt="" width="\d+" height="\d+" loading="lazy"[^>]*>/);
 }
 assert.equal((html.match(/<summary><h3>.*?<span class="question">/g)||[]).length,6);
 assert.ok(css.includes('url("./placas-opticas.webp")'));
});
check('Profile schema, project links and sitemap describe the same site',()=>{
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1])['@graph'];
 const url='https://creativedigitallab.com.br/';
 assert.equal(graph.find(n=>n['@type']==='ProfilePage').url,url);
 const projects=graph.find(n=>n['@type']==='ItemList').itemListElement;
 assert.equal(projects.length,3);
 for(const project of projects)assert.ok(html.includes('id="'+new URL(project.url).hash.slice(1)+'"'));
 assert.ok(readFileSync(resolve(root,'robots.txt'),'utf8').includes(url+'sitemap.xml'));
 assert.ok(readFileSync(resolve(root,'sitemap.xml'),'utf8').includes('<loc>'+url+'</loc>'));
});
check('No duplicate element ids',()=>{
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,new Set(ids).size);
});
check('Every in-page anchor has a destination',()=>{
 const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
 for(const [,anchor] of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.has(anchor),'Missing #'+anchor);
});
check('All expected editorial sections remain',()=>{
 for(const id of ['inicio','projetos','sobre','perfil-detalhado','experiencia','competencias','atuacao','formacao','certificacoes','contato'])assert.ok(html.includes('id="'+id+'"'),id);
});
check('Documented career and education content remains',()=>{
 for(const phrase of ['Grupo BC Energia','SOUB Digital','CiaG3','Técnico Integrado em Transporte Rodoviário','Residência Tecnológica','CDA · Ciclo de Desempenho e Avaliação'])assert.ok(html.includes(phrase),phrase);
});
check('Two main portfolio projects',()=>assert.equal((html.match(/class="wk-redesign-project"/g)||[]).length,2));
check('Five skills groups and Studio Visual live examples',()=>{
 assert.equal((html.match(/class="wk-skill-group"/g)||[]).length,5);
 for(const p of ['studio-visual-preview.vercel.app','Landing page institucional','Blog de tecnologia','Campanha de lançamento'])assert.ok(html.includes(p),p);
});
check('Static image assets exist',()=>{
 for(const [,asset] of html.matchAll(/(?:src|href)="assets\/([^"]+)"/g))assert.ok(existsSync(resolve(root,'assets',asset.split('?')[0])),asset);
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
 assert.ok(studio.includes('https://studio-visual-preview.vercel.app/'));
 assert.ok(studio.includes('https://studio-visual-preview.vercel.app/studio-v2.html'));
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
 const hero=html.slice(html.indexOf('id="inicio"'),html.indexOf('id="projetos"'));
 assert.equal((hero.match(/<svg viewBox="0 0 24 24"/g)||[]).length,6);
 for(const phrase of ['Web e sistemas','Experiência e design','Engenharia de soluções','Inteligência aplicada','Processos e integrações','Negócios e performance'])assert.ok(hero.includes(phrase),phrase);
 assert.ok(!hero.includes('cdl-aurora'),'obsolete decorative SVG was not removed');
});
check('First fold semantic and text requirements',()=>{
 assert.ok(html.includes('<p class="wk-reference-masthead__name">Wanessa Karen</p>'));
 assert.ok(!html.includes('wk-reference-divider'));
 assert.ok(html.includes('class="wk-header-name"') || html.includes('wk-header-name'));
 const title=html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
 assert.equal(title,'Tecnologia, criatividade e inteligência em movimento.');
 assert.ok(html.includes('Desenvolvo experiências digitais, sistemas e soluções inteligentes que conectam estratégia, design e tecnologia.'));
 const hero=html.slice(html.indexOf('<section class="prism-hero'),html.indexOf('class="wk-expertise-band'));
 assert.ok(hero.includes('href="#projetos"'));
 assert.ok(hero.includes('href="#contato"'));
 assert.equal(hero.match(/<h1/g)?.length||0,1);
});
check('Editorial labels use names and whitespace, keeping the professional figures',()=>{
 assert.ok(!/data-index=|class="(?:project-index|service-number)"|<hr\b/.test(html));
 assert.ok(!/>\s*0\d\s*(?:<|\/)|>\s*1[01]\s*\//.test(html));
 assert.ok(!/attr\(data-index\)|counter\(|text-decoration:\s*underline/.test(css));
 const features=studio.match(/<div class="studio-feature-strip"[\s\S]+?<\/div>\s*<\/div>/)?.[0];
 assert.ok(features&&!/<span>\d+<\/span>/.test(features));
 for(const text of ['+7','46,93%','9,79 / 10','440 horas','2026-11'])assert.ok(html.includes(text),text);
});
check('Case links stay with their descriptions and actions with their project',()=>{
 for(const project of ['lead','studio','cda']){
  const card=html.split('aria-labelledby="'+(project==='cda'?'cda-title':project+'-card-title')+'"')[1]?.split('</article>')[0];
  assert.ok(card&&card.includes('data-platform="'+project+'"'));
  if(project!=='cda')assert.ok(card.split('class="project-tech"')[0].includes('href="demos/'));
 }
});
check('Original prism photograph exists and is JPEG',()=>{
 const p=resolve(root,'assets/obsidian-hero.jpg');assert.ok(existsSync(p));
 const b=readFileSync(p);assert.equal(b[0],255);assert.equal(b[1],216);
 assert.ok(b.length>10000);assert.ok(html.includes('href="assets/obsidian-hero.jpg"'));assert.ok(css.includes('url("./obsidian-hero.jpg")'));
});
check('Decorative prism complements the full-width environment',()=>{
 const webp=readFileSync(resolve(root,'assets/prisma-optico.webp'));
 assert.equal(webp.toString('ascii',0,4),'RIFF');
 assert.equal(webp.toString('ascii',8,12),'WEBP');
 assert.ok(html.includes('class="optic" aria-hidden="true"'));
 assert.ok(css.includes('url("./prisma-optico.webp")'));
 assert.ok(html.includes('href="assets/prisma-optico.webp"'));
});
check('Obsidian styles linked and inline styles externalized',()=>{
 assert.ok(!html.includes('cdn.tailwindcss.com'));
 assert.ok(css.includes('url("./wk-office-reference.avif")'));
 assert.ok(!/<style\b/.test(html));assert.ok(html.includes('obsidian-prism'));
});
check('Studio preview remains accessible without project repository CTA',()=>{
 const studio=html.slice(html.indexOf('id="studio-card-title"'),html.indexOf('</article>',html.indexOf('id="studio-card-title"')));
 assert.ok(studio.includes('studio-visual-preview.vercel.app'));
 assert.ok(!studio.includes('>Ver repositório'));
 assert.ok(studio.includes('wk-studio-examples'));
});
check('Public projects do not include a Git project card',()=>{
 const start=html.indexOf('<section id="projetos"');
 const end=html.indexOf('<section id="sobre"',start);
 assert.ok(start>=0&&end>start,'project boundaries');
 const area=html.slice(start,end);
 const titles=[...area.matchAll(/<h3(?:\s[^>]*)?>([\s\S]*?)<\/h3>/g)].map(x=>x[1].replace(/<[^>]*>/g,'').replace(/^\d+ \/ /,'').trim());
 assert.ok(!titles.some(x=>/^git(?:hub)?$/i.test(x)),'Git project still visible');
 assert.ok(titles.includes('Lead Intelligence AI'));
 assert.ok(titles.includes('Studio Visual'));
 assert.equal((area.match(/class="wk-redesign-project"/g)||[]).length,2);
});
check('Git versioning remains a technical skill',()=>{
 const skills=html.slice(html.indexOf('<section id="competencias"'),html.indexOf('<section id="atuacao"'));
 assert.ok(skills.includes('Git, GitHub e GitLab'));
});
check('Immersive hero and three configurable platform buttons',()=>{assert.ok(!html.includes('class="obsidian-hero-media"'));assert.ok(!html.includes('class="wk-redesign-project__visual '));assert.equal((html.match(/data-platform="[^"]+" disabled/g)||[]).length,3);assert.ok(existsSync(resolve(root,'assets/project-links.js')));});
for(const [status,name,error] of checks)console.log(status+' '+name+(error?': '+error:''));
if(checks.some(x=>x[0]==='FAIL'))process.exitCode=1;
