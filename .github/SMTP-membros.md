# E-mail da área de membros

O portal pode usar SMTP autenticado para cadastro, recuperação e convites. A newsletter e as plataformas continuam com seus próprios meios de envio. O portal preserva o envio local existente até a instalação da credencial. Não há alteração de tabelas nem de prazos de teste.

## Ativar na hospedagem

No terminal interativo do domínio, a partir de `public_html`, execute `php cdl/ativar-smtp.php`. O comando exige PHP com cURL e SMTPS, terminal com `stty` e a configuração privada de produção com envio habilitado. Informe a senha da caixa `acesso@creativedigitallab.com.br` apenas no prompt oculto. Não use argumentos, Git, chat ou variáveis do navegador para transmitir a senha.

O comando usa o servidor [SMTP da Hostinger](https://www.hostinger.com/support/1575756-how-to-get-email-account-configuration-details-for-hostinger-email/) com TLS na porta 465. Testa a conexão e a autenticação com NOOP, sem enviar uma mensagem. Em caso de sucesso, instala a credencial em `.cdl-private/members-smtp.secret` fora da raiz pública, com permissão 0600. A pasta privada e sua configuração devem pertencer ao mesmo usuário. A pasta não pode aceitar gravação de outros usuários ou grupos. Uma segunda execução valida a configuração existente sem sobrescrevê-la.

Se não houver terminal, o responsável pela hospedagem pode provisionar esse arquivo privadamente com a senha em uma linha e permissão 0600. Use nome temporário e renomeie após definir as permissões. Não altere a pasta de outro projeto. Esse método exige conferir a autenticação no primeiro envio autorizado.

## Conferir

Solicite uma única confirmação para o endereço de titular autorizado. Valide a chegada na própria caixa. Os registros do PHP distinguem aceite pelo servidor, recusa e resultado incerto pelo identificador aleatório da mensagem. Nunca registre a senha, o endereço do destinatário ou o link de confirmação. Um aceite SMTP não comprova entrega ao destinatário.

Após uma resposta incerta, preserve a mensagem e o link até o vencimento. Se necessário, faça novo pedido manual depois de verificar a caixa. Não há segundo envio automático. Uma credencial ilegível ou inválida interrompe o SMTP sem tentar outro transporte.

## Reverter

Para voltar ao envio local, remova o arquivo de ativação do caminho esperado, mantendo a cópia protegida fora da raiz pública. Para reverter o código, reverta o commit da integração pelo GitHub e publique com o fluxo normal. Os registros, as sessões e os cadastros permanecem no mesmo banco.

## Homologar

Execute `python3 .github/tests/member-smtp.py --tty` em ambiente isolado com Python 3, pexpect, OpenSSL e PHP CLI com cURL. O teste cria um servidor TLS local e usa apenas uma cópia temporária do código e uma credencial fictícia. Para o teste de concorrência, use o ambiente descartável do portal com MariaDB local, banco cdl_stage e variáveis CDL_TESTE_LOCAL, CDL_DB_DSN, CDL_DB_USER e CDL_DB_PASSWORD. Execute `python3 .github/tests/member-cooldown.py`. Nunca use o banco de produção.
