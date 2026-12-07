import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

const widths=[320,390,768,1024,1280,1440,1920];
const base=process.env.PORTFOLIO_QA_URL || 'http://127.0.0.1:4173/';
const out='qa-screenshots';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true});
let errors=[];
for(const width of widths){
 const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
 const faults=[];
 page.on('pageerror',e=>faults.push(e.message));
 const response=await page.goto(base,{waitUntil:'networkidle',timeout:45000});
 await page.evaluate(()=>document.fonts.ready);
 await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode().catch(()=>{});}));});
 await page.screenshot({path:join(out,`portfolio-${width}.png`),fullPage:true,animations:'disabled'});
 await page.locator('#inicio').screenshot({path:join(out,`obsidian-hero-${width}.png`),animations:'disabled'});
 const fold=await page.evaluate(()=>{
  const hero=document.querySelector('#inicio');
  const top=document.querySelector('header.sticky');
  const masthead=hero?.querySelector('.wk-reference-masthead');
  return {
   heroHeight:Math.round(hero?.getBoundingClientRect().height||0),
   headerHeight:Math.round(top?.getBoundingClientRect().height||0),
   layout:getComputedStyle(hero).gridTemplateColumns,
   photoLoaded:getComputedStyle(hero).backgroundImage.includes('obsidian-hero.jpg'),
   photoSource:getComputedStyle(hero).backgroundImage,
   brandAsset:document.querySelector('#inicio .wk-approved-mark')?.getAttribute('src'),
   heading:document.querySelector('#inicio h1')?.textContent?.trim(),
   firstFoldBg:getComputedStyle(hero,'::before').backgroundImage
  };
 });
 if(!fold.photoLoaded||!fold.photoSource.includes('obsidian-hero.jpg'))errors.push(`${width}: original prism photo missing`);
 if(fold.layout.split(' ').length!==1)errors.push(`${width}: invalid responsive hero columns`);
 if(fold.brandAsset!=='assets/wk-editorial.svg')errors.push(`${width}: incorrect brand asset`);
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
 if(width<1024){
  const menu=page.locator('#menu-toggle');
  await menu.click();
  if(await menu.getAttribute('aria-expanded')!=='true')errors.push(`${width}: mobile menu did not expand`);
  await menu.click();
  if(await menu.getAttribute('aria-expanded')!=='false')errors.push(`${width}: mobile menu did not close`);
 }
 if(width===390||width===1440){
   await page.locator('#inicio .wk-reference-masthead').screenshot({path:join(out,`wk-recovery-hero-${width}.png`),animations:'disabled'});
   await page.locator('.wk-expertise-band').screenshot({path:join(out,`wk-recovery-expertise-${width}.png`),animations:'disabled'});
   await page.locator('#projetos .wk-redesign-projects').screenshot({path:join(out,`wk-recovery-projects-${width}.png`),animations:'disabled'});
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
 const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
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
await browser.close();
if(errors.length){console.error('FAIL',errors.join('\n'));process.exitCode=1;}
else console.log('PASS all 7 viewport checks');
