import {checkUsability} from './usabilidade.mjs';
import {checkConsent} from "./consent.mjs";
import {chromium} from 'playwright';
import {checkNotebook} from './caderno.mjs';
import {checkLeadDemo} from './lead-demo.mjs';
import {checkDemo} from './cda-demo.mjs';
import {mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

const widths=[320,390,768,1024,1280,1440,1920];
const base=process.env.PORTFOLIO_QA_URL || 'http://127.0.0.1:4173/';
const out=process.env.PORTFOLIO_QA_OUTPUT || 'qa-screenshots';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true, executablePath:process.env.PORTFOLIO_CHROMIUM || undefined});
const ignoreHTTPSErrors=process.env.PORTFOLIO_IGNORE_TLS==='1';
const routes=[...readFileSync('sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
const cases=['/demos/lead-intelligence/index.html','/demos/studio-visual/index.html'];
let errors=[];
for(const width of widths){
 const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,ignoreHTTPSErrors});
 const faults=[];
 page.on('pageerror',e=>faults.push(e.message));
 // Only the legacy entry point immediately replaces the home document.
 // Chromium may cancel its lazy images, already checked on the normal home.
 const legacyEntry=new URL('/?origem=teste#atuacao',base);
 const homeImages=new Set();
 const redirectImages=new WeakSet();
 const cancelledOnRedirect=[];
 page.on('request',r=>{
   if(r.resourceType()==='image' && homeImages.has(r.url()) &&
      (r.headers().referer===legacyEntry.href.split('#')[0] || page.url()===legacyEntry.href)){
     redirectImages.add(r);
   }
 });
 page.on('requestfailed',r=>{
   const reason=r.failure().errorText;
   if(redirectImages.has(r)&&reason==='net::ERR_ABORTED')cancelledOnRedirect.push(r.url());
   else faults.push(r.url()+' '+reason+' (document: '+(r.headers().referer||page.url())+')');
 });
 page.on('response',r=>{if(r.status()>=400)faults.push(r.url()+' '+r.status());});
 await page.addInitScript(()=>{
  window.portfolioMetrics={lcp:0,cls:0};
  new PerformanceObserver(list=>{window.portfolioMetrics.lcp=list.getEntries().at(-1).startTime;}).observe({type:'largest-contentful-paint',buffered:true});
  new PerformanceObserver(list=>{for(const entry of list.getEntries()){if(!entry.hadRecentInput)window.portfolioMetrics.cls+=entry.value;}}).observe({type:'layout-shift',buffered:true});
 });
 const response=await page.goto(base,{waitUntil:'networkidle',timeout:45000});
 await page.evaluate(()=>document.fonts.ready);
 await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode().catch(()=>{});}));});
 for(const src of await page.locator('img').evaluateAll(images=>
   images.filter(img=>img.complete&&img.naturalWidth>0).map(img=>img.currentSrc)
 ))homeImages.add(src);
 const metrics=await page.evaluate(()=>({
  ...window.portfolioMetrics,
  fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime
 }));
 console.log(JSON.stringify({metrics:true,width,...metrics}));
 await page.screenshot({path:join(out,`portfolio-${width}.png`),fullPage:true,animations:'disabled'});
 await page.locator('#inicio').screenshot({path:join(out,`obsidian-hero-${width}.png`),animations:'disabled'});
 const fold=await page.evaluate(()=>{
  const hero=document.querySelector('#inicio');
  const top=document.querySelector('header.sticky');
  const mark=top.querySelector('.wk-approved-mark');
  const scene=hero.querySelector('.studio-scene');
  const bounds=scene.getBoundingClientRect();
  const actions=hero.querySelector('.wk-reference-actions').getBoundingClientRect();
  const brand=mark.getBoundingClientRect();
  return {
   heroHeight:Math.round(hero?.getBoundingClientRect().height||0),
   headerHeight:Math.round(top?.getBoundingClientRect().height||0),
   layout:getComputedStyle(hero).gridTemplateColumns,
   photoLoaded:performance.getEntriesByType('resource').filter(entry=>entry.name.includes('/assets/obsidian-hero-luz')).length===1 &&
     performance.getEntriesByName(scene.currentSrc,'resource').length===1,
   photoSource:scene.currentSrc,
   brandAsset:mark.getAttribute('src'),
   visibleMark:brand.top>=0&&brand.width>0&&brand.height>0&&brand.bottom<=innerHeight,
   // The leaves, book spines and glass occupy 49–94% of the image width.
   framed:scene.complete&&scene.naturalWidth>0&&Math.abs(scene.naturalWidth-2*scene.naturalHeight)<=2&&bounds.width>0&&
     bounds.left+bounds.width*.49>=0&&bounds.left+bounds.width*.94<=innerWidth+1&&
     bounds.top+bounds.height*.9<=hero.getBoundingClientRect().bottom+1&&
     (innerWidth>=760||bounds.top+bounds.height*.1>=actions.bottom),
   heading:document.querySelector('#inicio h1')?.textContent?.trim(),
   firstFoldBg:getComputedStyle(hero,'::before').backgroundImage
  };
 });
 if(!fold.photoLoaded||!/\/obsidian-hero-luz(?:-820|-1360)?\.webp$/.test(fold.photoSource) || (width<=390 && !fold.photoSource.endsWith('-820.webp')))errors.push(`${width}: studio backdrop missing or loaded more than once`);
 if(fold.layout.split(' ').length!==1)errors.push(`${width}: invalid responsive hero columns`);
 if(!fold.framed)errors.push(`${width}: studio still life is missing, cropped or covers the mobile actions`);
 if(fold.heading!=='Tecnologia, criatividade e inteligência em movimento.')errors.push(`${width}: signature changed`);
 if(!fold.visibleMark||fold.brandAsset!=='/assets/wk-editorial.svg')errors.push(`${width}: incorrect brand asset`);
 if(fold.heroHeight<360)errors.push(`${width}: hero too short`);
 console.log(JSON.stringify({firstFold:true,viewport:width,...fold}));
 if(!response.ok())errors.push(width+'px: home did not load');
 if(await page.locator('.wk-expertise-band__grid a').count()!==6)errors.push(width+'px: expected six specialties');
 if(await page.locator('.wk-redesign-project__visual,.obsidian-hero-media').count())errors.push(width+'px: obsolete visual panels remain');
 if(await page.locator('a.selected-work').count()!==2)errors.push(width+'px: featured demonstrations missing');
 if(width===1440||width===390){
   const actions=await page.locator('.wk-reference-actions a').evaluateAll(links=>links.map(a=>{
     const r=a.getBoundingClientRect();
     return {top:r.top,left:r.left,right:r.right,height:r.height};
   }));
   if(actions.length!==2||actions.some(a=>a.height<44)||actions[0].right>actions[1].left||Math.abs(actions[0].top-actions[1].top)>2)
     errors.push(width+'px: action links overlap or wrap unexpectedly');
   await page.emulateMedia({reducedMotion:'reduce'});
   const motion=await page.evaluate(()=>[getComputedStyle(document.documentElement).scrollBehavior,
     getComputedStyle(document.querySelector('.wk-reference-actions a')).transitionDuration]);
   if(motion[0]!=='auto'||motion[1]!=='0s')errors.push(width+'px: motion preference was ignored');
   await page.emulateMedia({reducedMotion:'no-preference'});
 }
 {
  const skip=page.locator('.skip-link');
  const clipped=()=>skip.evaluate(e=>getComputedStyle(e).clipPath!=='none');
  if(!await clipped())errors.push(width+'px: skip link visible out of focus');
  await page.keyboard.press('Tab');
  if(await clipped()||!await skip.evaluate(e=>e===document.activeElement)){
    errors.push(width+'px: skip link did not appear on first Tab');
  }
  const menu=page.locator('#menu-toggle');
  await menu.focus();
  if(!await clipped())errors.push(width+'px: skip link still visible after focus left');
  await page.keyboard.press('Enter');
  if(await menu.getAttribute('aria-expanded')!=='true')errors.push(`${width}: mobile menu did not expand`);
  await page.keyboard.press('Tab');
  if(!await page.evaluate(()=>document.querySelector('#mobile-menu').contains(document.activeElement))){
    errors.push(width+'px: menu cannot be entered with Tab');
  }
  await page.keyboard.press('Escape');
  if(await menu.getAttribute('aria-expanded')!=='false')errors.push(`${width}: mobile menu did not close`);
  if(!await menu.evaluate(el=>el===document.activeElement))errors.push(`${width}: mobile menu did not restore focus`);
 }
 // Enlarge all content without losing the original resting-state screenshots.

 let detailsCount=0, serviceTabs=0;
 for(const route of [...routes,...cases]){
   if(route!=='/'){
     const res=await page.goto(new URL(route,base).href,{waitUntil:'load'});
     if(!res?.ok())errors.push(width+'px: '+route+' HTTP '+res?.status());
   }
   // Let the browser finish its own visible covers before forcing offscreen images.
   // Changing loading while the first request is in flight can cancel that request.
   if(route.startsWith('/blog/'))await page.waitForLoadState('networkidle');
   await page.evaluate(async()=>{
     await document.fonts.ready;
     await Promise.all([...document.images].map(i=>{if(!i.complete)i.loading='eager';return i.decode().catch(()=>{});}));
   });
   const result=await page.evaluate(()=>{
     const all=s=>[...document.querySelectorAll(s)];
     const rules=all('main article,main section,main nav,main details,main summary,main a,main .terms > *, main .search-notes > *,header nav,footer')
       .filter(e=>{const style=getComputedStyle(e);return ['Top','Bottom','Left','Right'].some(side=>parseFloat(style['border'+side+'Width'])>0)||style.textDecorationLine.includes('underline');});
     const labels=all('.lab-eyebrow,.wk-learning-card__eyebrow,.service-register span,.lab-workflow span,.obsidian-method small');
     return {
       overflow:document.documentElement.scrollWidth>innerWidth+1,
       h1:all('h1').length,broken:all('img').filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src),
       portrait:performance.getEntriesByType('resource').some(r=>/retrato|portrait/i.test(r.name)),
       rules:rules.length,numbered:labels.filter(e=>/^\s*\d+\b/.test(e.textContent)).length,
       nav:all('.top-line .nav-link').some(e=>e.offsetHeight>60),
       current:all('#mobile-menu [aria-current]').length
     };
   });
   const isCase=cases.includes(route);
   if(result.overflow||result.h1!==1||result.broken.length||result.portrait||result.nav||
      (!isCase&&(result.current!==1||result.rules||result.numbered))){
     errors.push(width+'px: '+route+' '+JSON.stringify(result));
   }
   if([390,1440].includes(width)&&route!=='/'){
     const name=route.split('/').filter(Boolean).join('-');
     await page.screenshot({path:join(out,name+'-'+width+'.png'),fullPage:true,animations:'disabled'});
   }
   if(!isCase) {
     const targets = page.locator('.read-next .next-links a');
     const usable = await targets.evaluateAll(links=>links.length===3 && links.every(link=>{
       const box=link.getBoundingClientRect();
       return box.height>=44 && box.left>=0 && box.right<=innerWidth+1 && link.scrollWidth<=link.clientWidth+1;
     }));
     if(!usable) errors.push(width+'px: next links on '+route);
   }
   if(route==='/' && [390,1440].includes(width)){
     const box=page.locator('dialog.ed-lightbox');
     for(const gallery of await page.locator('.home-work .ed-gallery').all()){
       const shown=gallery.locator('img:not([hidden])');
       const first=await shown.getAttribute('src');
       await gallery.locator('[data-next]').click();
       const next=await shown.getAttribute('src');
       const expand=gallery.locator('[data-expand]');
       await expand.click();
       const preview=box.locator('.ed-viewport img');
       if(first===next || !await box.isVisible() || await preview.getAttribute('src')!==next)
         errors.push(width+'px: featured gallery did not open the selected image');
       await page.keyboard.press('ArrowLeft');
       if(await preview.getAttribute('src')!==first)errors.push(width+'px: gallery keyboard navigation');
       await box.locator('[data-zoom]').click();
       if(await box.locator('[data-zoom]').getAttribute('aria-pressed')!=='true')
         errors.push(width+'px: gallery zoom');
       await page.keyboard.press('Escape');
       await box.waitFor({state:'hidden'});
       if(!await expand.evaluate(el=>el===document.activeElement))errors.push(width+'px: gallery focus');
     }
   }
   if(route==='/formacao/') {
     const study = page.locator('.study-nav a');
     if(await study.count()!==4 || await page.locator('.study-nav [aria-current="location"]').count()!==1)
       errors.push(width+'px: education index');
     if(!await study.evaluateAll(links=>links.every(a=>document.getElementById(a.hash.slice(1))?.matches('.wk-learning-card'))))
       errors.push(width+'px: education anchor');
   }
   if(route==='/certificacoes/') {
     const input = page.locator('#busca-curso');
     const count = async expected => {
       const found = await page.locator('.credential-record:visible').count();
       if(found!==expected) errors.push(width+'px: expected '+expected+' courses, found '+found);
     };
     await count(12);
     await input.fill('programacao');
     await count(1);
     await input.fill('udemy');
     await count(2);
     await page.locator('[data-filter="marketing"]').click();
     await count(1);
     await input.fill('');
     await count(4);
     await page.locator('[data-filter="validar"]').click();
     await count(2);
     if(await page.locator('.credential-record:visible a').count()!==2) errors.push(width+'px: validation links');
     await input.fill('sem-resultado');
     await count(0);
     await page.locator('.course-empty button').click();
     await count(12);
   }
   if(route==='/competencias/'){
     const tabs=page.locator('.wk-skill-groups [role=tab]');
     const details=page.locator('.wk-skill-groups details');
     if(await tabs.count()!==(width>=900?8:0) || await details.count()!==(width>=900?0:8))
       errors.push(width+'px: skills controls');
     if(await tabs.count()===8){
       for(let i=0;i<8;i++){
         const current=tabs.nth(i);
         const panel=page.locator('.wk-skill-groups [role=tabpanel]:visible');
         if(await panel.count()!==1 || await panel.getAttribute('id')!==await current.getAttribute('aria-controls') ||
            await current.getAttribute('aria-selected')!=='true' || await panel.locator('li').count()!==4)
           errors.push(width+'px: skills panel '+i);
         await current.press('ArrowDown');
       }
       if(await tabs.first().getAttribute('aria-selected')!=='true')errors.push('Skills tabs wrap');
     }
   }
   if(route==='/estudio/'&&!await page.locator('#creative-digital-lab').evaluate(e=>getComputedStyle(e).backgroundImage.includes('wk-office-reference.avif')))errors.push('Institutional photo missing');
   if(route==='/trabalhos/'){
     const intact=await page.locator('.search-notes').evaluate(notes=>{
       const labels=[...notes.querySelectorAll('strong')];
       if(labels.map(el=>el.textContent).join(' ')!=='SEO GEO AIO')return false;
       const root=document.documentElement;
       const original=root.style.fontSize;
       try{
         return ['100%','150%'].every(size=>{
           root.style.fontSize=size;
           return labels.every(el=>{
             const range=document.createRange();
             range.selectNodeContents(el);
             const text=range.getBoundingClientRect();
             const description=el.nextElementSibling.getBoundingClientRect();
             return range.getClientRects().length===1 && text.right<=notes.getBoundingClientRect().right+1 &&
               (text.right<=description.left+1 || text.bottom<=description.top+1);
           });
         });
       }finally{root.style.fontSize=original;}
     });
     if(!intact)errors.push(width+'px: broken or overlapping SEO, GEO or AIO label');
   }
   if(route==='/contato/'){
     const email='creativedigitallabwanessakaren@gmail.com';
     const link=page.locator('#studio-email');
     if(!await link.isVisible() || await link.getAttribute('href')!=='mailto:'+email || await link.textContent()!==email)
       errors.push(width+'px: contact address');
     await page.evaluate(()=>{
       Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
         writeText:async text=>{window.copiedAddress=text;}
       }});
     });
     await page.getByRole('button',{name:'Copiar e-mail'}).press('Enter');
     if(await page.evaluate(()=>window.copiedAddress)!==email || !await page.locator('.copy-message').textContent())
       errors.push(width+'px: copy address');
     const profile=page.getByRole('link',{name:'LinkedIn',exact:true});
     if(!await profile.isVisible()||await profile.getAttribute('href')!=='https://www.linkedin.com/in/karen-pacheco-b70264272/')
       errors.push(width+'px: incorrect or hidden LinkedIn link');
   }
   if(route==='/blog/'){
     const overlap = await page.locator('.ed-entry').evaluateAll(entries=>entries.some(entry=>{
       const button=entry.querySelector('[data-save]').getBoundingClientRect();
       const cover=entry.querySelector('img').getBoundingClientRect();
       return cover.height<110 || button.bottom>cover.bottom || button.right>cover.right;
     }));
     if (overlap) errors.push(width+'px: article bookmark outside its cover');
   }
   if(route==='/projetos/'){
     const action=page.locator('button[data-platform]:disabled, a[data-platform]');
     const studioLink=page.locator('a[data-platform="studio"]');
     const cdaLink=page.locator('a[data-platform="cda"]');
     if(await cdaLink.count()!==1 || await cdaLink.getAttribute('href')!=='https://creativedigitallab.com.br/cda/' ||
        await page.locator('[data-platform-status="cda"]').count())errors.push('CDA platform link');
     const leadPlatform=page.locator('a[data-platform="lead"]');
     if(await leadPlatform.count()!==1 || await leadPlatform.getAttribute('href')!=='https://creativedigitallab.com.br/lead-intelligence/' ||
        await page.locator('[data-platform-status="lead"]').count())errors.push('Lead Intelligence platform link');
     if(await page.locator('button[data-platform]:disabled').count()!==0||
        await studioLink.count()!==1||await studioLink.getAttribute('href')!=='https://creativedigitallab.com.br/studio-visual/'||
        await page.locator('[data-platform-status="studio"]').count())errors.push('Marketing OS platform link');
     if(await action.count()!==3||await action.evaluateAll(list=>list.some(b=>b.offsetHeight<44||parseFloat(getComputedStyle(b).paddingInlineStart)<12)))errors.push('Platform buttons');
     if(await page.locator('.wk-redesign-project').count()!==2)errors.push('Missing project');
   }
   if(route.startsWith('/experiencia/')){
     if(await page.locator('.position').count()!==1)errors.push('Missing experience at '+route);
     const choices=page.locator('.choices a');
     const selected=page.locator('.choices [aria-current="page"]');
     if(await choices.count()!==6||await selected.count()!==1||await selected.getAttribute('href')!==route)
       errors.push('Inconsistent experience navigation at '+route);
   }
   if(route==='/servicos/'){
     const tab = page.locator('.service-register [role=tab]');
     serviceTabs = await tab.count();
     const native = page.locator('.service-register details');
     if(serviceTabs + await native.count() !== 6 || (width >= 900 ? serviceTabs !== 6 : serviceTabs !== 0))
       errors.push(width+'px: missing service controls');
     if(serviceTabs){
       await tab.first().focus();
       for(let i=0;i<serviceTabs;i++){
         const current = tab.nth(i);
         const panel = page.locator('.service-register [role=tabpanel]:visible');
         if(await panel.count()!==1 || await current.getAttribute('aria-selected')!=='true' ||
            await current.getAttribute('aria-controls')!==await panel.getAttribute('id') ||
            await panel.locator('.ed-actions a').count()!==2)errors.push(width+'px: service panel '+i);
         await current.press('ArrowDown');
       }
       if(await tab.first().getAttribute('aria-selected')!=='true')errors.push('Service tabs wrap');
     }
     for(const y of [0,240,550,1000]){
       await page.evaluate(top=>scrollTo({top,behavior:'instant'}),y);
       const spaced=await page.evaluate(()=>{
         const rect=s=>document.querySelector(s).getBoundingClientRect();
         const a=rect('#atuacao .section-intro'),b=rect('.service-register'),c=rect('.lab-workflow');
         return b.top-a.bottom>=24&&c.top-b.bottom>=24;
       });
       if(!spaced)errors.push(width+'px: service introduction overlaps process at '+y);
     }
   }
   if(route===cases[0]){
     await page.locator('#tab-audit').click();
     if(!await page.locator('#pane-audit').isVisible()||await page.locator('.sources').count())errors.push('Lead Intelligence case');
   }
   if(isCase)continue;
   const disclosures=await page.locator('main details').all();
   detailsCount+=disclosures.length;
   for(const item of disclosures){
     await item.locator('summary').first().press('Enter');
     if(!await item.evaluate(e=>e.open))errors.push(route+' disclosure did not expand');
   }
   if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))errors.push(route+' overflow after expansion at '+width);
   for(const item of disclosures){
     await item.locator('summary').first().press('Space');
     if(await item.evaluate(e=>e.open))errors.push(route+' disclosure did not close');
   }
 }
 if(detailsCount+serviceTabs<20)errors.push('Incomplete details or tabs: '+(detailsCount+serviceTabs));
 // Await lazy covers before leaving each document in this short round trip.
 // Decode failures and non-2xx responses must still fail the suite.
 async function finishNavigation(url) {
   await page.waitForURL(url);
   await page.waitForLoadState('networkidle');
   await page.evaluate(async () => {
     await document.fonts.ready;
     await Promise.all(Array.from(document.images, image => {
       if(!image.complete)image.loading = 'eager';
       return image.decode().catch(() => { throw new Error('Cannot decode ' + image.currentSrc); });
     }));
   });
 }
 await page.goto(legacyEntry.href,{waitUntil:'commit'});
 await finishNavigation('**/servicos/?origem=teste');
 await page.locator('#menu-toggle').click();
 await page.locator('#mobile-menu a[href="/blog/"]').click();
 await finishNavigation('**/blog/');
 await page.locator('.story.feature').click();
 await finishNavigation('**/blog/bdd-e-tdd-na-pratica/');
 await page.locator('.post-lead .back').click();
 await finishNavigation('**/blog/');
 errors.push(...faults.map(e=>width+'px '+e));
 console.log(JSON.stringify({width,pages:routes.length+cases.length,detailsCount,serviceTabs,faults,cancelledOnRedirect}));
 await page.close();
}
// Marketing OS case study: verify responsive editorial layout and live demo controls.
for(const width of [390,768,1440]){
 const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,ignoreHTTPSErrors});
 const faults=[];
 page.on('pageerror',error=>faults.push(error.message));
 const response=await page.goto(new URL('demos/studio-visual/index.html',base).toString(),{waitUntil:'networkidle',timeout:45000});
 await page.screenshot({path:join(out,`studio-case-${width}.png`),fullPage:true,animations:'disabled'});
 const details=await page.evaluate(()=>({
  width:document.documentElement.scrollWidth,
  viewport:window.innerWidth,
  h1:document.querySelectorAll('h1').length,
  examples:document.querySelectorAll('.studio-example-card').length,
  hasRepositoryCTA:[...document.querySelectorAll('a')].some(a=>a.textContent.includes('Ver repositório'))
 }));
 if(!response?.ok())errors.push(`Studio ${width}: HTTP ${response?.status()}`);
 if(details.width>width+2)errors.push(`Studio ${width}: horizontal overflow ${details.width}px`);
 if(details.h1!==1||details.examples!==3||details.hasRepositoryCTA)errors.push(`Studio ${width}: invalid main content ${JSON.stringify(details)}`);
 await page.locator('[data-block="hero-split"]').click();
 if(await page.locator('[data-block="hero-split"]').getAttribute('aria-pressed')!=='true')errors.push(`Studio ${width}: block selection did not update`);
 await page.locator('#title').fill('Teste de edição local');
 if(await page.locator('#hero-title').textContent()!=='Teste de edição local')errors.push(`Studio ${width}: text edit did not update preview`);
 errors.push(...faults.map(e=>`Studio ${width}: JS ${e}`));
 console.log(JSON.stringify({caseStudy:true,viewport:width,...details,jsErrors:faults.length}));
 await page.close();
}
// Follow the installed product's links within the site, including the spelling with a space.
for (const width of [390,1440]) {
 const app=await browser.newPage({viewport:{width,height:900},ignoreHTTPSErrors});
 app.on('pageerror',error=>errors.push('Marketing OS: '+error.message));
 await app.goto(new URL('/STUDIO%20VISUAL/?utm_source=portfolio#utm',base).href);
 await app.getByRole('heading',{name:'Gerador de UTMs'}).waitFor();
 if(app.url()!==new URL('/studio-visual/?utm_source=portfolio#utm',base).href)errors.push('Studio entry alias');
 if(width<901)await app.getByRole('button',{name:'Abrir menu'}).click();
 await app.getByRole('button',{name:'Visão geral'}).click();
 await app.getByRole('heading',{name:'Marketing OS'}).waitFor();
 if(await app.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))errors.push('Marketing OS width '+width);
 await app.screenshot({path:join(out,'workspace-'+width+'.png'),fullPage:true});
 await app.getByRole('link',{name:'Criar página'}).click();
 await app.getByRole('button',{name:'Página em branco'}).waitFor();
 await app.locator('a.brand').click();
 await app.getByRole('link',{name:'Novo artigo'}).click();
 await app.getByRole('button',{name:'Novo artigo',exact:true}).waitFor();
 await app.getByRole('link',{name:'Voltar à visão geral'}).click();
 if(width<901)await app.getByRole('button',{name:'Abrir menu'}).click();
 await app.getByRole('link',{name:'Voltar aos projetos'}).click();
 if(new URL(app.url()).pathname!=='/projetos/')errors.push('Studio return to projects');
 await app.close();
}
// Interaction and rendering checks for the editorial pages, using only local test data.
for (const width of [390,1440]) {
 const reader = await browser.newPage({viewport:{width,height:900},ignoreHTTPSErrors});
 const select = s => reader.locator(s).first();
 const fail = description => errors.push(width + 'px: ' + description);
 reader.setDefaultTimeout(6000);
 reader.on('pageerror', error => fail(error.message));
 await reader.addInitScript(() => {
  window.editorialMetrics = {lcp:0,cls:0};
  new PerformanceObserver(list => {
   window.editorialMetrics.lcp = list.getEntries().at(-1).startTime;
  }).observe({type:'largest-contentful-paint',buffered:true});
  new PerformanceObserver(list => {
   for(const entry of list.getEntries()) if (!entry.hadRecentInput) window.editorialMetrics.cls += entry.value;
  }).observe({type:'layout-shift',buffered:true});
 });
 const visit = async route => {
  await reader.goto(new URL(route,base).href,{waitUntil:'networkidle'});
  const metrics = await reader.evaluate(() => ({
   ...window.editorialMetrics, resources:performance.getEntriesByType('resource').length,
   bytes:performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0)
  }));
  console.log('EDITORIAL', width, route, JSON.stringify(metrics));
 };
 await visit('/projetos/');
 for(const gallery of await reader.locator('.ed-gallery').all()){
  const button = gallery.locator('[data-expand]');
  const caption = gallery.locator('figcaption span');
  const first = await caption.innerText();
  await gallery.locator('[data-next]').press('Enter');
  if (await caption.innerText()===first) fail('No next image');
  await button.press('Enter');
  await reader.locator('dialog[open]').waitFor();
  await reader.keyboard.press('ArrowLeft');
  if (await caption.innerText()!==first) fail('Gallery keyboard navigation');
  await select('[data-zoom]').press('Enter');
  if (!await select('.ed-viewport').evaluate(v => v.scrollWidth>v.clientWidth && v===document.activeElement)) fail('Magnification and pan');
  await select('[data-zoom]').press('Enter');
  await reader.keyboard.press('Escape');
  if (!(await button.evaluate(b=>b===document.activeElement))) fail('Gallery focus');
 }
 await visit('/experiencia/');
 for (const path of ['/experiencia/', '/experiencia/index.html']) {
  await reader.goto(new URL(path+'?origem=teste#bc-area-3',base).href);
  if (!reader.url().endsWith(path+'?origem=teste#growth-5') || !await select('details[open] #growth-5').isVisible()) fail('Experience deep link '+path);
 }
 await visit('/servicos/#automacoes');
 if (!await select('#automacoes .service-copy').isVisible()) fail('Direct service link');
 if (!await select('#automacoes [data-practice]').getAttribute('href').then(t=>t.endsWith('/#pratica'))) fail('Integration shortcut');
 await visit('/blog/');
 const tool=select('.tool-print[data-place=front]');
 for(const slug of ['utms-de-campanha','do-formulario-ao-crm','quando-dividir-uma-pagina']){
   if(await tool.getAttribute('href')!=='/blog/'+slug+'/#pratica') fail('Incorrect tool link');
   await select('[data-step="1"]').click();
 }
 await tool.click();
 await reader.waitForURL('**/blog/utms-de-campanha/#pratica');
 if (!await select('#pratica').isVisible()) fail('UTM tool is hidden');
 await visit('/blog/');
 await select('[data-view="lista"]').click();
 if(!await reader.locator('.ed-entries.ed-listing').count()) fail('List unavailable');
 await select('[data-view="grade"]').click();
 await select('[data-show-saved]').click();
 if(!await select('[data-empty]').isVisible()) fail('Initial saved articles');
 await select('[data-clear]').click();
 const search = select('input[type=search]');
 const visibleEntries = reader.locator('[data-entry]:visible');
 await search.fill('pago trafego');
 if (await visibleEntries.count()!==1 || await visibleEntries.first().getAttribute('data-topic')!=='Dados') fail('Multiword article search');
 await select('[data-reset-search]').click();
 await search.fill('automacao');
 if (await visibleEntries.count()!==5) fail('Article search');
 await select('[data-filter="Design"]').click();
 if (!await select('[data-empty]').isVisible()) fail('Empty state');
 await select('[data-clear]').click();
 await select('[data-save="do-formulario-ao-crm"]').click();
 await select('[data-filter="Salvos"]').click();
 if (await visibleEntries.count()!==1) fail('Saved list');
 await visit('/blog/do-formulario-ao-crm/');
 if (await select('[data-save]').getAttribute('aria-pressed')!=='true') fail('Bookmark storage');
 await select('[data-share]').press('Enter');
 if (!await select('dialog[open]').isVisible() ||
     await select('[data-address]').inputValue()!=='https://creativedigitallab.com.br/blog/do-formulario-ao-crm/') fail('Shared URL');
 await reader.keyboard.press('Escape');
 await select('[data-size]').click();
 await select('.ed-list input').check();
 if (!await select('.ed-answer strong').innerText().then(t=>t.startsWith('1 de 4'))) fail('CRM checklist');
 await select('[data-reset]').click();
 if (await reader.locator('.ed-list :checked').count()) fail('Checklist reset');
 await visit('/blog/quando-dividir-uma-pagina/');
 for (const [field,value] of [['task','nao'],['link','sim'],['extra','nao']]) {
  await select('input[name="'+field+'"][value="'+value+'"]').check();
 }
 if (!(await select('.ed-answer strong').innerText()).includes('âncora')) fail('Navigation recommendation');
 await visit('/blog/utms-de-campanha/');
 const dest = select('[name=destino]');
 await dest.fill('https://example.test/a?c=1&utm_source=old#fim');
 const u = new URL(await select('[data-url]').inputValue());
 if (u.searchParams.getAll('utm_source').join()!=='linkedin' || u.hash!=='#fim' || u.searchParams.get('c')!=='1') fail('UTM parameters');
 await dest.fill('/incompleto');
 if (!await select('[data-lab] [data-copy]').isDisabled() || await select('[data-url]').inputValue()) fail('Incomplete URL');
 await reader.emulateMedia({reducedMotion:'reduce'});
 await checkNotebook(reader,base);
 await reader.close();
}
// As chamadas dos dois artigos devem abrir o editor. A criação é apenas local.
for (const [slug,width] of [['promessa-do-anuncio-e-landing-page',320],['checklist-antes-de-publicar-landing-page',390]]) {
 const app=await browser.newPage({viewport:{width,height:width===320?568:844},ignoreHTTPSErrors});
 app.on('pageerror',error=>errors.push('Marketing OS: '+error.message));
 await app.goto(new URL('/blog/'+slug+'/',base).href);
 await app.getByRole('link',{name:/^Abrir o editor do Marketing OS/}).click();
 if(new URL(app.url()).pathname!=='/studio-visual/studio-v2.html')errors.push('Destino do editor: '+slug);
 await app.getByRole('button',{name:'Página em branco',exact:true}).click();
 await app.getByRole('button',{name:/Revisar/}).waitFor();
 await app.goto(new URL('/studio-visual/#forms',base).href);
 await app.getByRole('button',{name:'+ WhatsApp',exact:true}).click();
 await app.locator('.mf-q[aria-expanded="true"]:focus').waitFor();
 const reachable=await app.locator('.mf-q').evaluateAll(rows=>rows.length===4 && rows.every(el=>{
   const b=el.getBoundingClientRect();
   return b.height>=44 && b.top>=0 && b.bottom<=innerHeight &&
     el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
 }));
 if(!reachable)errors.push('Controles do formulário em '+width);
 await app.reload();
 await app.locator('.mf-q').filter({hasText:'WhatsApp'}).waitFor();
 await app.close();
}
console.log('PASS editorial calls to the editor and local form checks');
// Verify real transition from unavailable to configured without contacting a platform.
const configured = await browser.newPage({ignoreHTTPSErrors});
await configured.route('**/assets/project-links.js*', async route => {
 const response = await route.fetch();
 const source = await response.text();
 await route.fulfill({response, body:source.replace('lead: "https://creativedigitallab.com.br/lead-intelligence/"', 'lead: "https://example.test/"').replace('cda: "https://creativedigitallab.com.br/cda/"', 'cda: "http://example.test/"')});
});
await configured.goto(new URL('/projetos/',base).href);
const leadLink = configured.locator('a[data-platform="lead"]');
if(await leadLink.getAttribute('href')!=='https://example.test/' ||
   await configured.locator('[data-platform-status="lead"]').count() ||
   !await configured.locator('button[data-platform="cda"]').isDisabled()){
 errors.push('Project access: expected HTTPS link and disabled HTTP alternative');
}
await checkUsability(browser,base,ignoreHTTPSErrors);
await checkLeadDemo(browser,base,ignoreHTTPSErrors);
await checkDemo(browser,base,ignoreHTTPSErrors);
await checkConsent(browser,base);
await browser.close();
if(errors.length){console.error('FAIL',errors.join('\n'));process.exitCode=1;}
else console.log('PASS all 7 viewport checks');
