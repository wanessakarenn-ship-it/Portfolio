(() => {
  if (window.cdlApi) return;
  let pending;
  async function json(res) {
    const object=await res.json().catch(()=>null);
    if (!res.ok||!object||object.error) {
      const e=new Error(object?.error||'Não foi possível concluir agora. Tente novamente.');
      e.status=res.status; throw e;
    }
    return object;
  }
  const post = (action,data,csrf='') => fetch('/cdl/api.php',{
    method:'POST',cache:'no-store',credentials:'same-origin',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json','X-CDL-CSRF':csrf},
    body:JSON.stringify({...data,action})
  });
  window.cdlApi=async (action,data={})=>{
    if (!pending) pending=post('session',{}).then(json).finally(()=>{pending=null});
    const session=await pending;
    if(action==='session') return session;
    if (action==='cdlLink'||action==='cdlEnter') {
      return json(await fetch('/studio-visual/pessoal/conta.php',{
        method:'POST',credentials:'same-origin',cache:'no-store',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json','X-MOS-Client':'pessoal'},
        body:JSON.stringify({action,cdlCsrf:session.csrf,confirm:data.confirm===true})
      }));
    }
    const res=await post(action,data,session.csrf);
    if (action==='admin.news.export'&&res.ok&&!res.headers.get('Content-Type')?.includes('json'))return res.blob();
    return json(res);
  };
})();
