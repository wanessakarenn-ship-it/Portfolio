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
check('Public discovery uses the production canonical and documented profile',()=>{
 const canonical = 'https://creativedigitallab.com.br/';
 assert.ok(html.includes(`<link rel="canonical" href="${canonical}"`));
 assert.ok(html.includes('name="twitter:card"'));
 const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
 assert.equal(graph.find(node=>node['@type']==='ProfilePage').url, canonical);
 assert.equal(graph.find(node=>node['@type']==='Person').name, 'Wanessa Karen');
 assert.ok(readFileSync(resolve(root,'robots.txt'),'utf8').includes(`Sitemap: ${canonical}sitemap.xml`));
 assert.ok(readFileSync(resolve(root,'sitemap.xml'),'utf8').includes(`<loc>${canonical}</loc>`));
});
check('One primary heading',()=>assert.equal((html.match(/<h1\b/g)||[]).length,1));
check('Compiled utility CSS and the design system load locally',()=>assert.deepEqual([...html.matchAll(/href="(assets\/[^"]+\.css)"/g)].map(x=>x[1]),['assets/obsidian-utilities.css','assets/obsidian-prism.css']));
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
 for(const phrase of ['Grupo BC Energia','SOUB Digital','CiaG3','Técnico Integrado em Transporte Rodoviário','Residência Tecnológica','CDA | Ciclo de Desempenho e Avaliação'])assert.ok(html.includes(phrase),phrase);
});
check('Two main portfolio projects',()=>assert.equal((html.match(/class="wk-redesign-project"/g)||[]).length,2));
check('Five skills groups and Studio Visual live examples',()=>{
 assert.equal((html.match(/class="wk-skill-group reveal"/g)||[]).length,5);
 for(const p of ['studio-visual-preview.vercel.app','Landing page institucional','Blog de tecnologia','Campanha de lançamento'])assert.ok(html.includes(p),p);
});
check('Static image assets exist',()=>{
 for(const [,asset] of html.matchAll(/(?:src|href)="assets\/([^"]+)"/g))assert.ok(existsSync(resolve(root,'assets',asset)),asset);
 for(const name of ['wk-office-reference.avif','retrato-profissional.webp'])assert.ok(existsSync(resolve(root,'assets',name)),name);
});
check('CSS blocks balanced and breakpoints present',()=>{
 let depth=0;for(const c of css){if(c==='{')depth++;if(c==='}')assert.ok(--depth>=0)}
 assert.equal(depth,0);
 for(const p of ['max-width: 639px','min-width: 640px','min-width: 1024px','prefers-reduced-motion'])assert.ok(css.includes(p),p);
});
check('Accessibility foundations',()=>{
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
 assert.ok(html.includes('class="wk-reference-divider"'));
 assert.ok(html.includes('class="wk-header-name"') || html.includes('wk-header-name'));
 assert.ok(html.includes('Tecnologia, criatividade e inteligência <em>em movimento.</em>'));
 assert.ok(html.includes('Desenvolvo experiências digitais, sistemas e soluções inteligentes que conectam estratégia, design e tecnologia.'));
 const hero=html.slice(html.indexOf('<section class="prism-hero'),html.indexOf('class="wk-expertise-band'));
 assert.ok(hero.includes('href="#projetos"'));
 assert.ok(hero.includes('href="#contato"'));
 assert.equal(hero.match(/<h1/g)?.length||0,1);
});
check('Original prism photograph exists and is JPEG',()=>{
 const p=resolve(root,'assets/obsidian-hero.jpg');assert.ok(existsSync(p));
 const b=readFileSync(p);assert.equal(b[0],255);assert.equal(b[1],216);
 assert.ok(b.length>10000);assert.ok(html.includes('href="assets/obsidian-hero.jpg"'));assert.ok(css.includes('url("./obsidian-hero.jpg")'));
});
check('Obsidian styles linked and inline styles externalized',()=>{
 assert.ok(!html.includes('cdn.tailwindcss.com'));
 assert.ok(css.includes('url("./wk-office-reference.avif")'));
 assert.ok(!/<style\b/.test(html));assert.ok(html.includes('obsidian-prism'));
});
check('Studio preview remains accessible without project repository CTA',()=>{
 const studio=html.slice(html.indexOf('id="studio-card-title"'),html.indexOf('wk-redesign-project__disclaimer',html.indexOf('id="studio-card-title"')));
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
