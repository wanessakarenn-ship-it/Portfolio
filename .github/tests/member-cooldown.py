"""Check concurrent account requests on disposable local MariaDB only."""
import os, subprocess, json, secrets
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory

base=Path(__file__).resolve().parents[2]
if os.environ.get('CDL_TESTE_LOCAL')!='SIM' or os.environ.get('CDL_DB_DSN')!='mysql:host=127.0.0.1;port=33481;dbname=cdl_stage;charset=utf8mb4':
    raise SystemExit('Use the disposable local cdl_stage fixture.')
with TemporaryDirectory() as tmp:
    cfg=Path(tmp)/'fixture.php'
    cfg.write_text("""<?php
return ['mode'=>'stage','base_url'=>'http://127.0.0.1:8220','mail'=>false,'capture'=>__DIR__,
'secret'=>getenv('CDL_LOCAL_SECRET'),'dsn'=>getenv('CDL_DB_DSN'),'user'=>getenv('CDL_DB_USER'),
'password'=>getenv('CDL_DB_PASSWORD')];
""")
    env=dict(os.environ,CDL_CONFIG=str(cfg),CDL_LOCAL_SECRET=secrets.token_hex(32),
             CDL_SUBJECT='cooldown-'+secrets.token_hex(12)+'@example.test')
    def run(code):
        src="""require 'cdl/bootstrap.php';require 'cdl/members.php';
        if(!cdl_stage() || cdl_one('SELECT DATABASE() d')['d']!=='cdl_stage') exit(2);
        $email=getenv('CDL_SUBJECT');"""+code
        return subprocess.check_output(['php','-r',src],cwd=base,env=env,text=True)
    try:
        with ThreadPoolExecutor(max_workers=8) as pool:
            out=list(pool.map(run,["echo json_encode(cdl_mail_action($email,'create'));"]*8))
        assert len(set(out))==1 and 'message' in json.loads(out[0])
        assert len(list(Path(tmp).glob('*.json')))==1
        assert run("""echo cdl_one("SELECT COUNT(*) n FROM cdl_challenges WHERE email=? AND consumed_at IS NULL",[$email])['n'];""")=='1'
        print('PASS eight simultaneous requests, one challenge and one local capture')
    finally:
        run("""cdl_q('DELETE FROM cdl_challenges WHERE email=?',[$email]);
        cdl_q('DELETE FROM cdl_limits WHERE bucket=?',[hash_hmac('sha256','mail-reserve|'.$email,config('secret'))]);""")
