/* Fill in the final HTTPS deployment URLs when ready. Existing study-case links remain independent. */
const projectUrls = { lead: "", studio: "", cda: "" };
for (const button of document.querySelectorAll('button[data-platform]')) {
 const key=button.dataset.platform;
 const value=projectUrls[key];
 if(!value) continue;
 try {
  const url=new URL(value);
  if(url.protocol!=='https:') continue;
  const link=document.createElement('a');
  link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
  link.textContent=button.textContent;link.dataset.platform=key;
  button.replaceWith(link);
  document.querySelector('[data-platform-status="'+key+'"]')?.remove();
 } catch {}
}
const header=document.querySelector('header.sticky');
const syncHeader=()=>header?.classList.toggle('obsidian-scrolled',window.scrollY>16);
syncHeader();window.addEventListener('scroll',syncHeader,{passive:true});
