# E-mail da área de membros

O SMTP autenticado atende ao cadastro, à recuperação de acesso e aos convites. A newsletter e as plataformas mantêm os próprios meios de envio. O portal preserva o envio local até a instalação da credencial. Uma credencial presente e inválida interrompe o envio de membros. Não há alterações em tabelas ou prazos de teste.

## Ativar sem SSH

Use o gerenciador do domínio e um executor PHP CLI da hospedagem. É necessário PHP com cURL e SMTPS, configuração privada de produção e envio habilitado. Os comandos abaixo partem da pasta do domínio, que contém a pasta pública e a privada.

1. Na pasta privada `.cdl-private`, ao lado de `public_html`, use o arquivo `members-smtp.preparar` com permissão 0600. Confira o nome, o proprietário e a permissão antes de preencher o arquivo. A pasta e a configuração devem ter o mesmo proprietário e a pasta não pode permitir escrita de outros usuários ou grupos.
2. A titular deve gravar diretamente nesse arquivo privado apenas a senha da caixa `acesso@creativedigitallab.com.br` em uma linha. Não coloque a senha em comandos, tarefas agendadas, capturas, Git, pastas públicas ou conversas.
3. Execute uma vez `php public_html/cdl/ativar-smtp.php --preparado`. Se usar o agendador da hospedagem, escolha o caminho absoluto do script no domínio e remova a tarefa após a execução. Não agende envios recorrentes.
4. Confira o resultado. O script só move o arquivo para `.cdl-private/members-smtp.secret` após validar o certificado TLS, a autenticação e a resposta ao comando NOOP. Não envia e-mail nessa etapa. Se já houver uma credencial ativa, ela é preservada. Para conferir a credencial já instalada, execute `php public_html/cdl/ativar-smtp.php` sem argumentos.

O transporte usa o [SMTP da Hostinger](https://www.hostinger.com/support/1575756-how-to-get-email-account-configuration-details-for-hostinger-email/) na porta 465. O modo com arquivo privado dispensa as funções PHP `exec`, `shell_exec` e `link`. Se a autenticação falhar, confira a caixa de origem e a configuração de TLS. Proteja ou remova pessoalmente o arquivo provisório se desistir da instalação.

## Alternativa em terminal privado

Em um terminal interativo já autorizado com `stty` e `exec` disponíveis, `php public_html/cdl/ativar-smtp.php` oferece um prompt oculto se a credencial estiver ausente. Informe a senha somente quando o prompt oculto aparecer. Não é preciso habilitar o SSH para usar o procedimento com arquivo privado.

## Testar uma única entrega autorizada

Depois da validação, execute uma vez `php public_html/cdl/ativar-smtp.php --teste-unico destinatario@example.test`, trocando o endereço fictício pelo único endereço autorizado. O endereço pode aparecer no histórico de comandos da hospedagem. O diagnóstico aceita um só destinatário e exige a credencial SMTP ativa. Não aciona cadastro, redefinição de senha, campanhas, links, permissões ou testes de produtos.

O arquivo privado `.members-smtp-teste-unico` reserva a tentativa antes do envio e registra apenas data e resultado. Mesmo que haja interrupção ou resposta incerta, uma repetição do comando não dispara outra mensagem. Preserve o marcador. Não existe reenvio por transporte local. Confira o registro de entrega do provedor e a caixa de destino separadamente. O aceite pelo servidor de saída não confirma a chegada ao Gmail.

## Reverter

Para voltar ao envio local, retire a credencial ativa do caminho esperado e guarde-a em local privado fora da raiz pública. Para reverter o código, reverta o commit da integração pelo GitHub e publique com o fluxo normal. Os registros, as sessões e os cadastros permanecem no mesmo banco.

## Homologar

Execute `python3 .github/tests/member-smtp.py` com Python 3, OpenSSL e PHP CLI com cURL. A opção `--tty` também testa o prompt oculto e requer pexpect e acesso a stty. A suíte cria um servidor TLS local e usa apenas uma cópia temporária do código, uma credencial fictícia e um domínio reservado. Para o teste de concorrência, use o ambiente descartável do portal com MariaDB local, banco cdl_stage e variáveis CDL_TESTE_LOCAL, CDL_DB_DSN, CDL_DB_USER e CDL_DB_PASSWORD. Execute `python3 .github/tests/member-cooldown.py`. Nunca use o banco de produção.
