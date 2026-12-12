import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

const widths=[320,390,768,1024,1280,1440,1920];
const base=process.env.PORTFOLIO_QA_URL || 'http://127.0.0.1:4173/';
const out=process.env.PORTFOLIO_QA_OUTPUT || 'qa-screenshots';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true, executablePath:process.env.PORTFOLIO_CHROMIUM || undefined});
const ignoreHTTPSErrors=process.env.PORTFOLIO_IGNORE_TLS==='1';
let errors=[];
for(const width of widths){
 const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,ignoreHTTPSErrors});
 const faults=[];
 page.on('pageerror',e=>faults.push(e.message));
 page.on('requestfailed',r=>faults.push(r.url()+' '+r.failure().errorText));
 page.on('response',r=>{if(r.status()>=400)faults.push(r.url()+' '+r.status());});
 await page.addInitScript(()=>{
  window.portfolioMetrics={lcp:0,cls:0};
  new PerformanceObserver(list=>{window.portfolioMetrics.lcp=list.getEntries().at(-1).startTime;}).observe({type:'largest-contentful-paint',buffered:true});
  new PerformanceObserver(list=>{for(const entry of list.getEntries()){if(!entry.hadRecentInput)window.portfolioMetrics.cls+=entry.value;}}).observe({type:'layout-shift',buffered:true});
 });
 const response=await page.goto(base,{waitUntil:'networkidle',timeout:45000});
 await page.evaluate(()=>document.fonts.ready);
 await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode().catch(()=>{});}));});
 const metrics=await page.evaluate(()=>({
  ...window.portfolioMetrics,
  fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
  lab:getComputedStyle(document.querySelector('#creative-digital-lab')).backgroundImage
 }));
 if(!metrics.lab.includes('wk-office-reference.avif'))errors.push(`${width}: institutional photo missing`);
 console.log(JSON.stringify({metrics:true,width,...metrics}));
 await page.screenshot({path:join(out,`portfolio-${width}.png`),fullPage:true,animations:'disabled'});
 await page.locator('#inicio').screenshot({path:join(out,`obsidian-hero-${width}.png`),animations:'disabled'});
 const fold=await page.evaluate(()=>{
  const hero=document.querySelector('#inicio');
  const top=document.querySelector('header.sticky');
  const mark=top.querySelector('.wk-approved-mark');
  const optic=hero.querySelector('.optic');
  const bounds=optic.getBoundingClientRect();
  const brand=mark.getBoundingClientRect();
  return {
   heroHeight:Math.round(hero?.getBoundingClientRect().height||0),
   headerHeight:Math.round(top?.getBoundingClientRect().height||0),
   layout:getComputedStyle(hero).gridTemplateColumns,
   photoLoaded:getComputedStyle(hero).backgroundImage.includes('obsidian-hero.jpg'),
   photoSource:getComputedStyle(hero).backgroundImage,
   brandAsset:mark.getAttribute('src'),
   visibleMark:brand.top>=0&&brand.width>0&&brand.height>0&&brand.bottom<=innerHeight,
   opticalArt:getComputedStyle(optic).backgroundImage.includes('prisma-optico.webp')&&
     getComputedStyle(optic).mixBlendMode==='screen'&&bounds.width>0&&bounds.height>0&&
     bounds.left>=0&&bounds.right<=innerWidth+1,
   heading:document.querySelector('#inicio h1')?.textContent?.trim(),
   firstFoldBg:getComputedStyle(hero,'::before').backgroundImage
  };
 });
 if(!fold.photoLoaded||!fold.photoSource.includes('obsidian-hero.jpg'))errors.push(`${width}: original prism photo missing`);
 if(fold.layout.split(' ').length!==1)errors.push(`${width}: invalid responsive hero columns`);
 if(!fold.opticalArt)errors.push(`${width}: optical art missing, cropped or unblended`);
 if(fold.heading!=='Tecnologia, criatividade e inteligência em movimento.')errors.push(`${width}: signature changed`);
 if(!fold.visibleMark||fold.brandAsset!=='assets/wk-editorial.svg')errors.push(`${width}: incorrect brand asset`);
 if(fold.heroHeight<360)errors.push(`${width}: hero too short`);
 console.log(JSON.stringify({firstFold:true,viewport:width,...fold}));
 const buttons=await page.locator('button[data-platform]:disabled').count();
 if(buttons!==3)errors.push(`${width}: expected three unconfigured platform buttons`);
 if(await page.locator('.wk-redesign-project__visual,.obsidian-hero-media').count())errors.push(`${width}: obsolete visual panels remain`);
 const result=await page.evaluate(()=>{
  const root=document.documentElement;
  const images=[...document.images];
  return {
   overflowing:root.scrollWidth>window.innerWidth+2,
   contentWidth:root.scrollWidth,
   h1:document.querySelectorAll('h1').length,
   brokenImages:images.filter(i=>!i.complete || i.naturalWidth===0).map(i=>i.src),
   projectCount:document.querySelectorAll('.wk-redesign-project').length,
   professionalRecords:document.querySelectorAll('#experiencia > .site-container > .space-y-6 > article').length
  };
 });
 if(!response?.ok())errors.push(`${width}: HTTP ${response?.status()}`);
 if(result.overflowing)errors.push(`${width}: horizontal overflow, content ${result.contentWidth}px`);
 if(result.h1!==1)errors.push(`${width}: wrong h1 count ${result.h1}`);
 if(result.brokenImages.length)errors.push(`${width}: missing images ${result.brokenImages.join(', ')}`);
 if(result.projectCount!==2)errors.push(`${width}: expected two projects`);
 if(result.professionalRecords<4)errors.push(`${width}: professional records missing`);
 const clutter=await page.evaluate(()=>{
   const boxes=document.querySelectorAll('main article, main section, main nav, main details, main summary, main a, main .terms > *, main .search-notes > *, header nav, footer');
   const rules=[...boxes].filter(e=>{
     const style=getComputedStyle(e);
     return ['Top','Bottom','Left','Right'].some(side=>parseFloat(style['border'+side+'Width'])>0)||
       style.textDecorationLine.includes('underline');
   });
   const labels=[...document.querySelectorAll('.lab-eyebrow,.wk-learning-card__eyebrow,.service-register span,.lab-workflow span,.obsidian-method small')];
   return {rules:rules.length,numbered:labels.filter(e=>/^\s*\d+\b/.test(e.textContent)).length};
 });
 if(clutter.rules||clutter.numbered)errors.push(width+'px: unexpected dividers or numbering '+JSON.stringify(clutter));
 const badActions=await page.locator('button[data-platform]').evaluateAll(buttons=>
   buttons.filter(b=>b.offsetHeight<44 || parseFloat(getComputedStyle(b).paddingInlineStart)<12).length);
 if(badActions)errors.push(width+'px: review platform button size and inset');
 if(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>/retrato|portrait/i.test(r.name)))){
   errors.push(width+'px: portrait requested');
 }
 if(width===1440||width===390){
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
 const sectionsToTest = page.locator('.case-notes, .story-more, .service-register details, .academic-project');
 if(await sectionsToTest.count()!==11)errors.push(width+'px: missing disclosure');
 for(const item of await sectionsToTest.all()){
   await item.locator('summary').press('Enter');
   if(!await item.evaluate(el=>el.open))errors.push(width+'px: inaccessible detail');
 }
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))errors.push(width+'px: overflow after expansion');
 for(const item of await sectionsToTest.all()){
   await item.locator('summary').press('Space');
   if(await item.evaluate(el=>el.open))errors.push(width+'px: detail did not close');
 }
 await page.locator('#projetos').evaluate(section=>window.scrollTo({top:section.offsetTop,behavior:'instant'}));
 await page.waitForFunction(()=>document.querySelector('.nav-link[href="#projetos"][aria-current="location"]'));
 if(width===390||width===1440){
   const sections = ['projetos','sobre','perfil-detalhado','experiencia','competencias','atuacao','creative-digital-lab','formacao','certificacoes','contato'];
   await page.addStyleTag({content:'header.sticky { visibility: hidden }'});
   for (const id of sections) {
     await page.locator('#'+id).screenshot({path:join(out,`${id}-${width}.png`),animations:'disabled'});
   }
   await page.locator('style').last().evaluate(el=>el.remove());
   const specialties=await page.locator('.wk-expertise-band__grid a').count();
   if(specialties!==6)errors.push(`Recovery ${width}: expected six specialties, got ${specialties}`);
   const source=await page.locator('.wk-approved-mark').getAttribute('src');
   if(source!=='assets/wk-editorial.svg')errors.push(`Recovery ${width}: official brand missing`);
 }
 errors.push(...faults.map(e=>`${width}: JS ${e}`));
 console.log(JSON.stringify({width,...result,jsErrors:faults.length}));
 await page.close();
}
// Studio Visual case study: verify responsive editorial layout and live demo controls.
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
// Verify real transition from unavailable to configured without contacting a platform.
const configured = await browser.newPage({ignoreHTTPSErrors});
await configured.route('**/assets/project-links.js', async route => {
 const response = await route.fetch();
 const source = await response.text();
 await route.fulfill({response, body:source.replace('lead: ""', 'lead: "https://example.test/"').replace('studio: ""', 'studio: "http://example.test/"')});
});
await configured.goto(base);
const leadLink = configured.locator('a[data-platform="lead"]');
if(await leadLink.getAttribute('href')!=='https://example.test/' ||
   await configured.locator('[data-platform-status="lead"]').count() ||
   !await configured.locator('button[data-platform="studio"]').isDisabled()){
 errors.push('Project access: expected HTTPS link and disabled HTTP alternative');
}
await browser.close();
if(errors.length){console.error('FAIL',errors.join('\n'));process.exitCode=1;}
else console.log('PASS all 7 viewport checks');
