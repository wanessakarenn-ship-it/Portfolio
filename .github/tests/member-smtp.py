"""Local integration. Python 3, openssl, PHP CLI with cURL/SMTPS. No live configuration or real mail."""
import os, re, ssl, socketserver, tempfile, threading, subprocess, secrets, shutil, base64, sys
from email.parser import BytesParser
from email import policy
from pathlib import Path

SRC=Path(__file__).resolve().parents[2]/'cdl'
os.environ.pop('CDL_CONFIG',None)
TO='member@example.test'
FROM='acesso@creativedigitallab.com.br'
SECRET=secrets.token_hex(24)
messages=[]
commands=[]
class TestMail(socketserver.StreamRequestHandler):
    def handle(self):
        def send(b): self.wfile.write(b+b'\r\n')
        send(b'220 localhost')
        auth=False
        while True:
            cmd=self.rfile.readline(2048).rstrip()
            if not cmd: return
            op=cmd.split()[0]
            if op==b'EHLO':
                send(b'250-localhost')
                send(b'250 HELP' if self.server.mode=='noauth' else b'250 AUTH PLAIN')
            elif op==b'AUTH':
                assert cmd.startswith(b'AUTH PLAIN')
                if cmd==b'AUTH PLAIN':
                    send(b'334 ')
                    line=self.rfile.readline(4096)
                else: line=cmd.split()[-1]
                auth=base64.b64decode(line).split(b'\0')[-2:]==[FROM.encode(),SECRET.encode()]
                send(b'235 OK' if auth else b'535 REFUSED')
            elif op==b'QUIT':
                send(b'221 BYE')
                return
            else:
                assert auth or (self.server.mode=="noauth" and op==b"NOOP")
                commands.append(op)
                if op==b'DATA':
                    send(b'354 Continue')
                    lines=[]
                    while True:
                        line=self.rfile.readline(4096)
                        if line==b'.\r\n': break
                        assert line
                        lines.append(line)
                    messages.append(b''.join(lines))
                    if self.server.mode=='uncertain': return
                    send(b'550 refused' if self.server.mode=='reject' else b'250 accepted')
                elif op==b'RCPT':
                    assert cmd==b'RCPT TO:<member@example.test>'
                    send(b'250 OK')
                elif op==b'MAIL':
                    assert cmd.startswith(b'MAIL FROM:<acesso@creativedigitallab.com.br>')
                    send(b'250 OK')
                else:
                    assert op==b'NOOP'
                    send(b'250 OK')
class Server(socketserver.TCPServer):
    mode='ok'
    problem=False
    def handle_error(self,request,client_address):
        self.problem=True

with tempfile.TemporaryDirectory() as loc:
    base=Path(loc)
    www=base/'public_html'
    app=www/'cdl'
    app.mkdir(parents=True)
    private=base/'.cdl-private'
    private.mkdir(mode=0o700)
    cred=private/'members-smtp.secret'
    for name in ['bootstrap.php','member-mail.php','ativar-smtp.php']:
        shutil.copyfile(SRC/name,app/name)
    cfg=private/'config.php'
    cfg.write_text("<?php return ['mode'=>'live','mail'=>true];")
    pem=base/'cert.pem'
    key=base/'key.pem'
    subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1',
                    '-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1',
                    '-keyout',str(key),'-out',str(pem)],check=True,stderr=subprocess.DEVNULL)
    ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(pem,key)
    srv=Server(('127.0.0.1',0),TestMail)
    srv.socket=ctx.wrap_socket(srv.socket,server_side=True)
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    path=app/'member-mail.php'
    original=path.read_text()
    assert original.count('smtps://smtp.hostinger.com:465')==1
    copy=original.replace('smtps://smtp.hostinger.com:465','smtps://127.0.0.1:'+str(srv.server_address[1]))
    assert 'smtp.hostinger.com' not in copy
    path.write_text(copy)
    # Detect any unwanted second delivery without using a system mail agent.
    sink=base/'sink'
    sink.write_text('#!/bin/sh\ncat >>"'+str(base/'sent-local')+'"\n')
    sink.chmod(0o700)
    php=['php','-d','sendmail_path='+str(sink),'-d','curl.cainfo='+str(pem)]
    def deliver(expected,mode='ok',trust=True,subject="'Confirmação'",recipient="'member@example.test'"):
        srv.mode=mode
        code="""require 'bootstrap.php';require 'member-mail.php';
        echo json_encode(cdl_member_delivery(%s,%s,'<p>Confirme sua conta</p>'));"""%(recipient,subject)
        args=php if trust else php[:-2]
        result=subprocess.run([*args,'-r',code],cwd=app,capture_output=True,text=True,timeout=16)
        assert SECRET not in result.stdout+result.stderr and TO not in result.stderr
        assert result.returncode==0 and result.stdout==expected,(mode,result.stdout,result.stderr)
    def setup(success,interactive=False):
        if interactive:
            import pexpect
            child=pexpect.spawn(php[0],php[1:]+['ativar-smtp.php'],cwd=str(app),encoding='utf-8',timeout=16)
            child.expect_exact('(oculta): ')
            assert not child.getecho()
            child.sendline(SECRET)
            child.expect(pexpect.EOF)
            child.close()
            assert SECRET not in child.before and (child.exitstatus==0)==success
        else:
            r=subprocess.run(php+['ativar-smtp.php'],cwd=app,capture_output=True,text=True,timeout=16,stdin=subprocess.DEVNULL)
            assert SECRET not in r.stdout+r.stderr and (r.returncode==0)==success
    setup(False)
    assert not cred.exists()
    deliver('true')
    assert (base/'sent-local').exists() and not commands
    (base/'sent-local').unlink()
    print('PASS no credential: original mail path only, non-interactive setup refused')
    if '--tty' in sys.argv:
        setup(True,True)
        assert cred.read_text()==SECRET and cred.stat().st_mode & 0o777==0o600
        assert commands==[b'NOOP']
        print('PASS setup via hidden TTY, validation before storing, private permissions')
    else:
        cred.write_text(SECRET)
        cred.chmod(0o600)
    commands.clear()
    setup(True)
    assert commands==[b'NOOP'] and not messages
    print('PASS authenticated NOOP without sending a message')
    deliver('true')
    assert len(messages)==1
    msg=BytesParser(policy=policy.default).parsebytes(messages[0])
    assert msg['To'].addresses[0].addr_spec==TO and msg['From'].addresses[0].addr_spec==FROM
    assert msg['Subject']=='Confirmação' and msg.get_content_type()=='text/html' and msg['Message-ID']
    assert msg.get_content()=='<p>Confirme sua conta</p>'
    print('PASS SMTPS, 250, envelope, HTML, Unicode, Message-ID')
    deliver('false','reject')
    deliver('null','uncertain')
    assert len(messages)==3
    print('PASS refusal and ambiguous disconnect with no fallback or duplicate')
    deliver('false',trust=False)
    cred.write_text('invalid')
    setup(False)
    deliver('false')
    assert cred.read_text()=='invalid'
    print('PASS untrusted certificate and invalid synthetic credential refused')
    cred.write_text(SECRET)
    private.chmod(0o770)
    deliver('false')
    private.chmod(0o700)
    cred.chmod(0o644)
    deliver('false')
    cred.chmod(0o600)
    os.link(cred,base/'copy')
    deliver('false')
    cred.unlink()
    cred.symlink_to(base/'copy')
    deliver('false')
    cred.unlink()
    cred.write_text('a\nb')
    cred.chmod(0o600)
    deliver('false')
    cred.write_text(SECRET)
    deliver('false',subject='"Test\\r\\nBcc: x@example.test"')
    deliver('false',recipient="'invalid'")
    print('PASS file permissions, hard link, symlink, malformed file, headers and address')

    # Non-interactive activation and the one-time diagnostic never use local mail.
    cred.unlink()
    prepared=private/'members-smtp.preparar'
    marker=private/'.members-smtp-teste-unico'
    def command(*args):
        result=subprocess.run(php+['ativar-smtp.php',*args],cwd=app,capture_output=True,
                              text=True,timeout=16,stdin=subprocess.DEVNULL)
        assert SECRET not in result.stdout+result.stderr and TO not in result.stdout+result.stderr
        return result.returncode
    assert command('--teste-unico',TO)!=0 and not marker.exists()
    assert command('--preparado')!=0
    prepared.touch(mode=0o600)
    assert command('--preparado')!=0
    prepared.write_text(SECRET)
    prepared.chmod(0o644)
    assert command('--preparado')!=0
    prepared.unlink()
    prepared.symlink_to(base/'copy')
    assert command('--preparado')!=0
    prepared.unlink()
    prepared.write_text('invalid')
    prepared.chmod(0o600)
    assert command('--preparado')!=0 and prepared.read_text()=='invalid'
    assert not cred.exists() and len(messages)==3 and not (base/'sent-local').exists()
    print('PASS absent, empty, linked, insecure or unauthenticated candidate stays inactive')
    prepared.write_text(SECRET+'\n')
    srv.mode='noauth'
    assert command('--preparado')!=0 and not cred.exists() and prepared.exists()
    print('PASS an SMTP server without AUTH never activates a credential')
    srv.mode='ok'
    commands.clear()
    assert command('--preparado')==0 and not prepared.exists()
    assert cred.read_text().strip()==SECRET and cred.stat().st_mode & 0o777==0o600
    assert commands==[b'NOOP'] and len(messages)==3
    prepared.touch(mode=0o600)
    prepared.write_text('other')
    assert command('--preparado')!=0 and cred.read_text().strip()==SECRET
    assert prepared.read_text()=='other' and commands==[b'NOOP']
    print('PASS private file activated by NOOP only, existing credentials preserved')
    commands.clear()
    deliver('false','noauth')
    assert not commands and len(messages)==3
    srv.mode='ok'
    assert command('--teste-unico',TO+',other@example.test')!=0
    assert command('--teste-unico',TO+'\r\nBcc: other@example.test')!=0
    assert command('--teste-unico',TO,'other@example.test')!=0 and not marker.exists()
    assert command('--teste-unico',TO)==0 and len(messages)==4
    assert marker.stat().st_mode & 0o777==0o600 and marker.read_text().strip().endswith(' aceito')
    assert command('--teste-unico',TO)==2 and len(messages)==4
    msg=BytesParser(policy=policy.default).parsebytes(messages[-1])
    assert msg['Subject']=='Creative Digital Lab | Teste de envio SMTP'
    assert [addr.addr_spec for addr in msg['To'].addresses]==[TO]
    assert not msg['Bcc'] and not msg['Cc'] and 'href=' not in msg.get_content()
    print('PASS single recipient, unique reservation and neutral test message')
    marker.unlink() # New isolated scenario
    srv.mode='uncertain'
    assert command('--teste-unico',TO)==1 and len(messages)==5
    assert marker.read_text().strip().endswith(' incerto')
    assert command('--teste-unico',TO)==2 and len(messages)==5
    print('PASS ambiguous SMTP status blocks retries and any local fallback')
    srv.mode='ok'
    marker.unlink()
    cfg.write_text("<?php return ['mode'=>'stage','mail'=>true,'capture'=>__DIR__];")
    deliver('true')
    assert command('--teste-unico',TO)!=0 and not marker.exists()
    assert len(list(private.glob('*.json')))==1
    cfg.write_text("<?php return ['mode'=>'live','mail'=>false];")
    deliver('false')
    assert command('--teste-unico',TO)!=0 and not marker.exists()
    assert not srv.problem and len(messages)==5 and not (base/'sent-local').exists()
    print('PASS capture mode and disabled transport isolated, no real deliveries')
    srv.shutdown()
    srv.server_close()
