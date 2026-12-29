export const pillars =
[
  {
    "id": 1,
    "area": "Aquisição",
    "title": "Captação e rastreamento",
    "checks": [
      {
        "label": "Volume por origem",
        "how": "Compare conversões de cada plataforma, eventos do Analytics e entradas únicas no CRM no mesmo período, fuso e janela de atribuição.",
        "action": "Rastreie a diferença por formulário e identifique em qual passagem os registros se perdem."
      },
      {
        "label": "Integridade das UTMs",
        "how": "Meça a presença de utm_source, utm_medium, utm_campaign e utm_content no formulário e no CRM para campanhas que usam esses parâmetros.",
        "action": "Corrija o mapeamento de cada parâmetro perdido e repita o percurso."
      },
      {
        "label": "Teste de ponta a ponta",
        "how": "Em homologação, acompanhe um envio fictício identificado por formulário e botão de WhatsApp. Anote campos ausentes e segundos até o CRM.",
        "action": "Corrija o trecho com falha e exclua testes dos indicadores comerciais."
      }
    ]
  },
  {
    "id": 2,
    "area": "Dados",
    "title": "Qualidade da base e perfil ideal",
    "checks": [
      {
        "label": "Contatos inválidos",
        "how": "Calcule a parcela de cadastros com telefone inválido, e-mail devolvido, spam ou região fora da cobertura. Conte cada cadastro uma vez no total.",
        "action": "Separe erros de contato de incompatibilidade comercial e revise a origem de maior incidência."
      },
      {
        "label": "Registros repetidos",
        "how": "Conte duplicatas prováveis por identificador e revise amostras de novos pedidos da mesma pessoa e de filiais da mesma empresa.",
        "action": "Defina quando vincular uma nova oportunidade ao contato sem apagar o histórico."
      },
      {
        "label": "Perfil de cliente ideal",
        "how": "Compare, por campanha, a proporção de leads no perfil ideal, qualificados pelo marketing (MQL) e aceitos por vendas (SQL).",
        "action": "Revise a segmentação das campanhas com alto volume e baixa aceitação comercial."
      }
    ]
  },
  {
    "id": 3,
    "area": "Vendas",
    "title": "Distribuição e tempo de resposta",
    "checks": [
      {
        "label": "Prazo de atendimento",
        "how": "Meça a espera até a atribuição e até a primeira tentativa humana. Conte leads sem resposta após o prazo acordado (SLA).",
        "action": "Crie uma fila de atrasos com responsável pela redistribuição."
      },
      {
        "label": "Equilíbrio da fila",
        "how": "Compare leads por responsável, turno, região e especialidade com a capacidade disponível. Conte os que ficaram sem dono.",
        "action": "Ajuste as regras de distribuição e defina uma fila de contingência."
      },
      {
        "label": "Tentativas de contato",
        "how": "Nos descartes por falta de resposta, conte quantos ficaram abaixo do mínimo de tentativas combinado. Separe recusas explícitas.",
        "action": "Revise os encerramentos prematuros e respeite os pedidos de interrupção."
      }
    ]
  },
  {
    "id": 4,
    "area": "Vendas",
    "title": "Avanço no funil e perdas",
    "checks": [
      {
        "label": "Oportunidades paradas",
        "how": "Conte negócios abertos cujo tempo na etapa supera o prazo de referência de vendas semelhantes. Registre quantos não têm próxima atividade.",
        "action": "Atribua uma próxima ação ou revise o estágio com o responsável."
      },
      {
        "label": "Motivos de perda",
        "how": "Calcule a proporção de perdas sem motivo ou com justificativas genéricas como “outros”. Compare as equipes no mesmo período.",
        "action": "Padronize os motivos e exija um detalhe quando a categoria for genérica."
      },
      {
        "label": "Promessa e abordagem",
        "how": "Em amostras autorizadas e anonimizadas de ligações e conversas, conte divergências entre anúncio, atendimento e motivo da perda.",
        "action": "Alinhe o roteiro à oferta e revise as perdas com evidência contraditória."
      }
    ]
  },
  {
    "id": 5,
    "area": "Gestão",
    "title": "Indicadores e plano de ação",
    "checks": [
      {
        "label": "Conversão entre etapas",
        "how": "Para a mesma geração de leads, compare visitantes, cadastros, MQLs, SQLs, propostas e vendas. Calcule cada avanço sobre a etapa anterior elegível.",
        "action": "Investigue a maior queda com volume suficiente e acompanhe o efeito da correção."
      },
      {
        "label": "Aquisição e retorno por canal",
        "how": "Compare custos de aquisição por novo cliente (CAC) e retorno líquido sobre o investimento (ROI) usando vendas atribuídas ao mesmo período de captação.",
        "action": "Reavalie os canais de menor retorno após conferir custos e maturação das vendas."
      },
      {
        "label": "Prioridade das correções",
        "how": "Agrupe pendências por tecnologia, mídia e processo comercial. Conte as que ainda não têm impacto, esforço, responsável ou prazo definidos.",
        "action": "Ordene por impacto e esforço e agende a medição após cada correção."
      }
    ]
  },
  {
    "id": 6,
    "area": "Privacidade",
    "title": "LGPD, consentimento, retenção e acesso",
    "checks": [
      {
        "label": "Evidência de consentimento",
        "how": "Nos fluxos que usam consentimento, confira a proporção com finalidade, data, hora e versão do aviso aceito. Verifique se cada dado adicional tem finalidade.",
        "action": "Complete a trilha do aceite e evite coletar identificadores desnecessários."
      },
      {
        "label": "Retenção e descarte",
        "how": "Conte registros inativos além do prazo da política interna e pedidos de exclusão pendentes. Separe casos com motivo documentado para conservação.",
        "action": "Encaminhe os casos vencidos à revisão de privacidade antes de qualquer descarte."
      },
      {
        "label": "Exportação do CRM",
        "how": "Compare os perfis que podem exportar a base completa com a lista de funções autorizadas. Quantifique acessos sem justificativa atual.",
        "action": "Solicite revisão das permissões excedentes e registre quem aprovou cada exceção."
      }
    ]
  },
  {
    "id": 7,
    "area": "Experiência",
    "title": "Usabilidade da página de captação",
    "checks": [
      {
        "label": "Formulário no celular",
        "how": "Registre a taxa de conclusão em testes de iOS e Android por navegador. Conte falhas de máscara, teclado ou botão encoberto.",
        "action": "Ajuste os campos e reteste o envio nas combinações com falha."
      },
      {
        "label": "Desempenho e estabilidade",
        "how": "Compare carregamento, resposta às interações e deslocamentos de layout pelos indicadores LCP, INP e CLS no percentil 75, por dispositivo.",
        "action": "Corrija o principal atraso ou salto visual e compare a nova taxa de conclusão."
      },
      {
        "label": "Coerência da oferta",
        "how": "Conte anúncios ativos em que produto, benefício ou condição anunciada divergem do título e da oferta da página de destino.",
        "action": "Ajuste a página ou direcione cada anúncio à oferta correspondente."
      }
    ]
  },
  {
    "id": 8,
    "area": "Aquisição",
    "title": "Atribuição e conversões offline",
    "checks": [
      {
        "label": "Identificadores de clique",
        "how": "Entre acessos elegíveis com gclid ou fbclid na entrada, meça quantos mantêm o identificador correto até o CRM.",
        "action": "Revise o mapeamento dos identificadores conforme as preferências de privacidade."
      },
      {
        "label": "Retorno para as plataformas",
        "how": "Compare qualificações e vendas elegíveis no CRM com eventos aceitos, recusados ou duplicados na Meta e no Google Ads.",
        "action": "Corrija os motivos de recusa e use uma chave única por evento para evitar duplicação."
      },
      {
        "label": "Maturação das vendas",
        "how": "Compare vendas acumuladas em 30, 60 e 90 dias por mês de captação e canal. Inclua apenas grupos que já completaram cada janela.",
        "action": "Ajuste o prazo de análise ao ciclo observado antes de recomendar cortes de campanha."
      }
    ]
  },
  {
    "id": 9,
    "area": "Integrações",
    "title": "Confirmação e reengajamento",
    "checks": [
      {
        "label": "Entrega da confirmação",
        "how": "Em caixas de teste autorizadas, registre tempo até a chegada, remetente, destino na caixa de entrada ou spam e funcionamento do link.",
        "action": "Corrija o envio e repita a verificação em uma conta de teste."
      },
      {
        "label": "Retomada de contatos",
        "how": "Calcule a parcela de leads elegíveis sem resposta ou com compra futura que têm próxima atividade prevista. Exclua quem recusou contato.",
        "action": "Revise as regras de entrada, pausa e saída antes de ativar qualquer fluxo."
      }
    ]
  },
  {
    "id": 10,
    "area": "Dados",
    "title": "Tráfego inválido e cadastros suspeitos",
    "checks": [
      {
        "label": "Sinais de automação",
        "how": "Conte envios simultâneos, endereços descartáveis e padrões repetidos por origem. Revise uma amostra para estimar quantos alertas são indevidos.",
        "action": "Ajuste a proteção do formulário sem descartar automaticamente contatos legítimos."
      },
      {
        "label": "Cliques inválidos",
        "how": "Compare cliques classificados como inválidos, créditos recebidos e volume de cadastros suspeitos por campanha e data.",
        "action": "Documente discrepâncias para revisão com a plataforma antes de propor bloqueios."
      },
      {
        "label": "Validação de contato",
        "how": "Meça quantos cadastros passam pela validação de formato e quantos têm confirmação de entrega autorizada. Separe domínios pessoais e corporativos quando relevante.",
        "action": "Sinalize contatos sem confirmação e ofereça correção de erros de digitação."
      }
    ]
  },
  {
    "id": 11,
    "area": "Integrações",
    "title": "Monitoramento e recuperação de falhas",
    "checks": [
      {
        "label": "Interrupção das entradas",
        "how": "Compare o intervalo sem novos leads com o padrão do mesmo canal e horário. Meça o tempo até o alerta nos incidentes registrados.",
        "action": "Defina limites por horário e teste o aviso em ambiente controlado."
      },
      {
        "label": "Fila de contingência",
        "how": "Em homologação, compare envios fictícios pendentes durante uma interrupção simulada com registros recuperados e duplicados na retomada.",
        "action": "Mantenha uma fila de reprocessamento com identificador único por envio."
      },
      {
        "label": "Versões de tags e pixels",
        "how": "Conte eventos duplicados por ação e compare as tags ativas do GTM com a última versão aprovada.",
        "action": "Revise disparos redundantes e documente uma versão de retorno antes de publicar."
      }
    ]
  },
  {
    "id": 12,
    "area": "Aquisição",
    "title": "Sazonalidade e mercado",
    "checks": [
      {
        "label": "Comparação anual",
        "how": "Compare volume, custo por lead e conversão com o mesmo período do ano anterior, alinhando dias úteis, orçamento e promoções.",
        "action": "Separe a variação sazonal das quedas que exigem investigação técnica."
      },
      {
        "label": "Pressão no leilão",
        "how": "Compare o custo por lead com impressões perdidas por orçamento ou classificação no Google e com frequência e CPM na Meta.",
        "action": "Teste uma hipótese por vez sobre público, orçamento ou desgaste do anúncio."
      },
      {
        "label": "Objeções à oferta",
        "how": "Calcule a participação de preço, entrega, prazo e condições nas perdas por produto e campanha. Revise a quantidade sem classificação.",
        "action": "Leve a objeção mais frequente à equipe de produto com exemplos anonimizados."
      }
    ]
  },
  {
    "id": 13,
    "area": "Finanças",
    "title": "Valor do cliente e custo de aquisição",
    "checks": [
      {
        "label": "Cancelamento e inadimplência",
        "how": "Por origem, meça cancelamentos e pagamentos em atraso nos primeiros 90 dias entre clientes com tempo de observação suficiente.",
        "action": "Reavalie a qualidade do canal considerando os recebimentos efetivos."
      },
      {
        "label": "Ticket médio e valor do cliente",
        "how": "Compare ticket médio, margem acumulada por cliente ao longo do relacionamento (LTV) e CAC por origem em janelas equivalentes.",
        "action": "Destaque os canais cuja margem observada ainda não cobre a aquisição."
      }
    ]
  },
  {
    "id": 14,
    "area": "Gestão",
    "title": "Acordo entre marketing e vendas",
    "checks": [
      {
        "label": "Critérios de passagem",
        "how": "Compare uma amostra de mudanças de lead para MQL e de MQL para SQL com os critérios documentados. Conte exceções por etapa.",
        "action": "Formalize critérios de aceite e recusa com responsáveis das duas equipes."
      },
      {
        "label": "Retorno entre equipes",
        "how": "Conte reuniões de revisão previstas e realizadas, exemplos de recusas avaliados e ajustes de segmentação concluídos no período.",
        "action": "Inclua as recusas recorrentes na pauta e registre uma decisão por causa."
      },
      {
        "label": "Capacidade de atendimento",
        "how": "Compare entradas por turno com a quantidade de contatos que a equipe consegue atender dentro do prazo. Meça a fila acumulada.",
        "action": "Ajuste cobertura e ritmo de captação nos turnos com excesso de demanda."
      }
    ]
  },
  {
    "id": 15,
    "area": "Dados",
    "title": "Pontuação e enriquecimento",
    "checks": [
      {
        "label": "Perfil e intenção",
        "how": "Compare conversão e tempo de atendimento por faixa de pontuação. Confira separadamente os sinais de intenção e os critérios de perfil.",
        "action": "Revise pesos que não diferenciam as faixas em amostras posteriores."
      },
      {
        "label": "Qualidade do enriquecimento",
        "how": "Em dados de fontes autorizadas, meça a cobertura dos campos úteis e a taxa de divergência em relação ao cadastro confirmado.",
        "action": "Revise a fonte dos campos inconsistentes e preserve dados confirmados pela pessoa."
      }
    ]
  },
  {
    "id": 16,
    "area": "Integrações",
    "title": "Reputação e entrega por canal",
    "checks": [
      {
        "label": "Autenticação de e-mail",
        "how": "Confira SPF, DKIM e DMARC nos relatórios do provedor e nos cabeçalhos de testes. Meça rejeições, spam e alertas de reputação.",
        "action": "Revise a autenticação do remetente e investigue as rejeições mais frequentes."
      },
      {
        "label": "Saúde das linhas comerciais",
        "how": "Por linha, acompanhe a classificação oficial do WhatsApp, denúncias, bloqueios e sinalizações de spam na telefonia.",
        "action": "Revise frequência, identificação e permissões antes de ampliar os contatos."
      }
    ]
  },
  {
    "id": 17,
    "area": "Aquisição",
    "title": "Jornada por canal e indicação privada",
    "checks": [
      {
        "label": "Primeiro e último contato",
        "how": "Compare participações de cada canal na descoberta, nas interações intermediárias e no último clique das vendas rastreáveis.",
        "action": "Mostre os canais que auxiliaram a conversão sem contabilizar a venda duas vezes."
      },
      {
        "label": "Origem declarada",
        "how": "Entre entradas diretas, conte indicações por mensagens privadas informadas espontaneamente na pergunta sobre como a pessoa conheceu a marca.",
        "action": "Inclua uma pergunta opcional e mantenha a origem declarada separada da técnica."
      }
    ]
  },
  {
    "id": 18,
    "area": "Vendas",
    "title": "Qualificação por IA e atendimento humano",
    "checks": [
      {
        "label": "Abandono por pergunta",
        "how": "Por etapa do assistente, divida conversas interrompidas pelo total que recebeu a pergunta. Separe atendimentos concluídos e transferidos.",
        "action": "Simplifique a pergunta de maior abandono e teste a nova versão em simulação."
      },
      {
        "label": "Transferência para a equipe",
        "how": "Meça o tempo até a resposta humana após solicitação de transferência ou sinal de compra. Conte transferências sem contexto disponível.",
        "action": "Encaminhe a solicitação à fila correta com um resumo autorizado da conversa."
      },
      {
        "label": "Precisão das respostas da IA",
        "how": "Em conversas simuladas ou amostras autorizadas, conte preços, prazos e condições divergentes da versão da oferta vigente na data.",
        "action": "Atualize a base de referência e encaminhe as dúvidas sem resposta segura à equipe."
      }
    ]
  },
  {
    "id": 19,
    "area": "Vendas",
    "title": "Retomada de oportunidades antigas",
    "checks": [
      {
        "label": "Compra adiada",
        "how": "Conte oportunidades elegíveis com projeto adiado e sem revisão agendada em 60, 90 ou 180 dias, conforme o prazo informado.",
        "action": "Programe uma revisão interna na data combinada e respeite recusas de contato."
      },
      {
        "label": "Potencial de reativação",
        "how": "Separe contatos antigos elegíveis que ainda não receberam uma oferta atualizada. Compare tamanho do grupo e receita observada em reativações anteriores.",
        "action": "Priorize a revisão das ofertas que voltaram a atender às necessidades registradas."
      }
    ]
  },
  {
    "id": 20,
    "area": "Experiência",
    "title": "Acessibilidade dos formulários",
    "checks": [
      {
        "label": "Teclado e leitor de tela",
        "how": "Conte campos sem rótulo, falhas de contraste e etapas inacessíveis ao completar o formulário com teclado e leitor de tela.",
        "action": "Associe rótulos aos campos, ajuste o contraste e corrija a ordem do foco."
      },
      {
        "label": "Mensagens de erro",
        "how": "Teste entradas fictícias inválidas e conte mensagens que não indicam qual campo corrigir ou qual formato usar.",
        "action": "Escreva uma orientação específica junto de cada campo e preserve os demais valores."
      }
    ]
  },
  {
    "id": 21,
    "area": "Dados",
    "title": "Padronização e identificação",
    "checks": [
      {
        "label": "Valores padronizados",
        "how": "Conte variações de escrita para o mesmo estado, cidade, cargo ou segmento. Meça a parcela fora do dicionário adotado.",
        "action": "Crie um mapeamento de valores equivalentes e preserve a informação de origem."
      },
      {
        "label": "Identificador compartilhado",
        "how": "Meça quantos registros do formulário, CRM, e-mail e ERP podem ser associados sem ambiguidade por uma chave estável.",
        "action": "Defina uma chave interna e trate vínculos ambíguos antes de unir registros."
      }
    ]
  },
  {
    "id": 22,
    "area": "Integrações",
    "title": "Escala e capacidade técnica",
    "checks": [
      {
        "label": "Limites das APIs",
        "how": "Compare solicitações por minuto no pico com as cotas de CRM, automação e WhatsApp. Conte recusas por limite e tentativas pendentes.",
        "action": "Ajuste o ritmo de processamento e o intervalo das novas tentativas."
      },
      {
        "label": "Carga do site e do banco",
        "how": "Nos picos registrados, compare tempo de envio no percentil 95, uso do banco e frequência de erros 502 ou 504.",
        "action": "Reproduza a carga prevista em homologação e corrija o recurso que saturou primeiro."
      }
    ]
  },
  {
    "id": 23,
    "area": "Dados",
    "title": "Propensão de compra e risco de perda",
    "checks": [
      {
        "label": "Padrões de conversão",
        "how": "Compare fechamento por combinação de turno, dispositivo e termo de busca. Confira o tamanho de cada grupo e repita em outro período.",
        "action": "Valide padrões recorrentes antes de alterar a priorização dos leads."
      },
      {
        "label": "Sinais de perda",
        "how": "Meça quantas negociações sinalizadas por demora, ausência de próxima ação ou falta de decisor acabaram perdidas ou avançaram.",
        "action": "Calibre os alertas com exemplos reais de avanço e encaminhe sinais à revisão humana."
      }
    ]
  },
  {
    "id": 24,
    "area": "Experiência",
    "title": "Experiência após o cadastro",
    "checks": [
      {
        "label": "Página de confirmação",
        "how": "Compare a taxa de agendamento e os cliques em casos de sucesso, canais de atendimento e próximos passos após o envio.",
        "action": "Destaque uma ação útil e confirme que o cadastro foi recebido."
      },
      {
        "label": "Preparação para a reunião",
        "how": "Compare presença em reuniões de grupos semelhantes com e sem acesso prévio a orientações, portfólio ou perguntas frequentes.",
        "action": "Revise o material de preparação e deixe horário, canal e objetivo visíveis."
      }
    ]
  },
  {
    "id": 25,
    "area": "Gestão",
    "title": "Metas e distribuição de oportunidades",
    "checks": [
      {
        "label": "Efeitos das metas",
        "how": "Compare descartes, adiamentos e fechamentos no fim do mês com o restante do ciclo, considerando sazonalidade e volume.",
        "action": "Revise incentivos e motivos registrados antes de atribuir a variação ao comportamento da equipe."
      },
      {
        "label": "Seleção de oportunidades",
        "how": "Compare a proporção de leads aceitos, recusados e sem atendimento por complexidade e por fila disponível no mesmo turno.",
        "action": "Revise critérios de escolha e monitore a espera dos contatos com ciclo longo."
      }
    ]
  },
  {
    "id": 26,
    "area": "Integrações",
    "title": "Rastreamento em navegadores com restrições",
    "checks": [
      {
        "label": "Eventos do navegador e do servidor",
        "how": "Nos fluxos autorizados, compare eventos do navegador e do servidor por identificador. Conte ausências, duplicidades e eventos fora da preferência registrada.",
        "action": "Unifique os identificadores e aplique as preferências de privacidade nas duas origens."
      },
      {
        "label": "Persistência entre páginas",
        "how": "Em sessões de teste com permissão de rastreamento, conte perdas de UTMs e IDs de clique após trocar de página ou rota em uma aplicação de página única.",
        "action": "Corrija a passagem dos parâmetros permitidos até o formulário e respeite o prazo de armazenamento."
      }
    ]
  },
  {
    "id": 27,
    "area": "Finanças",
    "title": "Custo das ferramentas de marketing",
    "checks": [
      {
        "label": "Custo técnico por lead útil",
        "how": "Some licenças de CRM, integração, enriquecimento e telefonia e divida pelo total de leads úteis do mesmo mês. Registre meses sem volume separadamente.",
        "action": "Compare o custo por lead útil entre períodos e priorize os maiores aumentos."
      },
      {
        "label": "Licenças e redundâncias",
        "how": "Conte acessos pagos sem uso, ferramentas com funções sobrepostas e falhas de sincronização entre elas.",
        "action": "Proponha a consolidação após verificar dependências e histórico necessário."
      }
    ]
  },
  {
    "id": 28,
    "area": "Experiência",
    "title": "Proposta, assinatura e pagamento",
    "checks": [
      {
        "label": "Prazo após o aceite",
        "how": "Meça o tempo entre aceite registrado e envio do contrato ou link de pagamento. Separe atrasos por etapa de aprovação.",
        "action": "Simplifique a etapa mais demorada e defina um responsável pelo envio."
      },
      {
        "label": "Abandono no fechamento",
        "how": "Calcule as parcelas de contratos enviados sem assinatura e de contratos assinados sem pagamento após o vencimento, por meio de pagamento.",
        "action": "Verifique erros de assinatura e pagamento e revise as instruções ao cliente."
      }
    ]
  },
  {
    "id": 29,
    "area": "Gestão",
    "title": "Documentação e controle de mudanças",
    "checks": [
      {
        "label": "Percurso dos dados",
        "how": "Compare o mapa de campos do site, GTM, webhook, CRM e painel com uma amostra de eventos fictícios. Conte transformações sem documentação.",
        "action": "Atualize o mapa com origem, destino e responsável por cada transformação."
      },
      {
        "label": "Validação antes de publicar",
        "how": "Conte versões recentes sem evidência de teste do formulário, das UTMs e da chegada ao CRM antes da publicação.",
        "action": "Inclua um teste de ponta a ponta e um plano de reversão na rotina de publicação."
      }
    ]
  },
  {
    "id": 30,
    "area": "Experiência",
    "title": "Abandono durante o preenchimento",
    "checks": [
      {
        "label": "Atrito por campo",
        "how": "Com eventos agregados sem valores digitados, compare quantas pessoas começaram e concluíram cada campo do formulário.",
        "action": "Simplifique ou adie a pergunta que concentra a maior saída."
      },
      {
        "label": "Retomada do formulário",
        "how": "Compare conclusões após retomada de rascunho autorizado ou uso de um canal alternativo. Conte rascunhos fora do prazo de retenção.",
        "action": "Ofereça retomada opcional e evite criar contatos a partir de dados não enviados."
      }
    ]
  },
  {
    "id": 31,
    "area": "Aquisição",
    "title": "Parceiros e afiliados",
    "checks": [
      {
        "label": "Resultados por parceiro",
        "how": "Conte registros sem código do parceiro e compare, por fornecedor, leads aceitos, vendas e créditos por cadastros inválidos.",
        "action": "Padronize o código de origem e concilie os créditos com as recusas documentadas."
      },
      {
        "label": "Exclusividade dos contatos",
        "how": "Compare o prazo de primeira resposta e a conversão dos leads exclusivos e compartilhados conforme as condições declaradas pelo fornecedor.",
        "action": "Defina metas de atendimento por modalidade e esclareça origens sem classificação."
      }
    ]
  },
  {
    "id": 32,
    "area": "Vendas",
    "title": "Qualidade da abordagem comercial",
    "checks": [
      {
        "label": "Tom e personalização",
        "how": "Em amostras autorizadas, conte primeiras mensagens que reconhecem a solicitação, o contexto da campanha e o canal escolhido pela pessoa.",
        "action": "Adapte a abertura do roteiro à demanda registrada e revise exemplos genéricos."
      },
      {
        "label": "Escuta e diagnóstico",
        "how": "Calcule a parcela de atendimentos com pergunta sobre a necessidade e confirmação do entendimento antes da oferta.",
        "action": "Inclua uma pergunta aberta no roteiro e treine a equipe com exemplos anonimizados."
      }
    ]
  },
  {
    "id": 33,
    "area": "Privacidade",
    "title": "Proteção dos dados na captação",
    "checks": [
      {
        "label": "Dados pessoais na URL",
        "how": "Em formulários de homologação com dados fictícios, conte URLs e eventos de análise que expõem nomes, documentos ou contatos.",
        "action": "Retire dados pessoais dos endereços e revise os campos enviados às ferramentas de análise."
      },
      {
        "label": "Validação e tratamento de entradas",
        "how": "Na revisão do código e dos testes, conte campos sem validação no servidor e fluxos sem consultas parametrizadas ou saída codificada.",
        "action": "Adote validação por tipo, parametrização das consultas e codificação conforme o contexto de exibição."
      }
    ]
  },
  {
    "id": 34,
    "area": "Vendas",
    "title": "Pós-venda e indicações",
    "checks": [
      {
        "label": "Indicações rastreáveis",
        "how": "Meça quantos clientes satisfeitos têm uma etapa de indicação prevista e quantas oportunidades indicadas mantêm essa origem no CRM.",
        "action": "Ofereça um link opcional de indicação após a entrega de valor e registre a origem."
      },
      {
        "label": "Continuidade da oferta",
        "how": "Compare condições prometidas no fechamento com as repassadas à implantação. Conte divergências e cancelamentos precoces por expectativa frustrada.",
        "action": "Registre entregas, prazos e exceções na passagem para o pós-venda."
      }
    ]
  },
  {
    "id": 35,
    "area": "Integrações",
    "title": "Continuidade e recuperação",
    "checks": [
      {
        "label": "Alternativas de captação",
        "how": "Conte formulários e linhas de WhatsApp sem alternativa disponível. Meça o tempo para ativar a rota secundária em simulação.",
        "action": "Documente um canal alternativo e ensaie sua ativação com dados fictícios."
      },
      {
        "label": "Restauração de cópias",
        "how": "Em ambiente isolado, compare registros antes e depois de restaurar uma amostra. Conte duplicatas e perdas de datas, UTMs ou histórico.",
        "action": "Ajuste a rotina de restauração e reteste a importação sem duplicações."
      }
    ]
  },
  {
    "id": 36,
    "area": "Dados",
    "title": "Pontos cegos da análise",
    "checks": [
      {
        "label": "Tráfego sem cadastro",
        "how": "Liste campanhas e páginas com tráfego relevante e nenhum cadastro. Compare cliques, inícios de formulário e erros por dispositivo.",
        "action": "Investigue o primeiro ponto de abandono com dados agregados e reproduza a falha em teste."
      },
      {
        "label": "Recusas indevidas",
        "how": "Em amostra revisada manualmente, calcule a parcela de leads elegíveis que uma regra automática descartou por domínio de e-mail ou faixa de faturamento.",
        "action": "Revise os critérios de descarte e encaminhe casos limítrofes para análise humana."
      }
    ]
  },
  {
    "id": 37,
    "area": "Aquisição",
    "title": "Formato da oferta e preço",
    "checks": [
      {
        "label": "Oferta de entrada",
        "how": "Compare cadastros, qualificação e vendas por visitante entre ofertas como orçamento, simulação e diagnóstico para públicos semelhantes.",
        "action": "Priorize o teste da oferta com melhor avanço até a venda."
      },
      {
        "label": "Condições comerciais",
        "how": "Compare vendas por MQL e margem entre variações aprovadas de parcelamento, garantia e apresentação de preço, mantendo público e verba comparáveis.",
        "action": "Isole uma condição por teste e acompanhe conversão e margem em conjunto."
      }
    ]
  },
  {
    "id": 38,
    "area": "Privacidade",
    "title": "Transparência e preferências de contato",
    "checks": [
      {
        "label": "Clareza do próximo passo",
        "how": "Compare o canal e o prazo informados no formulário com o primeiro atendimento realizado. Conte promessas ausentes ou descumpridas.",
        "action": "Informe como e quando a equipe fará contato e alinhe a fila ao combinado."
      },
      {
        "label": "Interrupção de mensagens",
        "how": "Meça o tempo entre pedido de saída e bloqueio dos fluxos correspondentes. Conte novos contatos promocionais após a recusa por e-mail ou WhatsApp.",
        "action": "Sincronize os bloqueios entre canais e teste a interrupção com perfis fictícios."
      }
    ]
  },
  {
    "id": 39,
    "area": "Experiência",
    "title": "Esforço de cadastro e escolhas",
    "checks": [
      {
        "label": "Ordem das perguntas",
        "how": "Compare abandono por etapa entre formulários que antecipam perguntas detalhadas e versões que começam pelas informações essenciais.",
        "action": "Adie perguntas de maior esforço até que sua finalidade esteja clara."
      },
      {
        "label": "Ações concorrentes",
        "how": "Conte links e botões que competem com o cadastro e meça cliques que deixam a página antes do envio.",
        "action": "Destaque a ação principal preservando o acesso à ajuda e à privacidade."
      }
    ]
  },
  {
    "id": 40,
    "area": "Aquisição",
    "title": "Dependência de canais",
    "checks": [
      {
        "label": "Concentração de resultados",
        "how": "Calcule a participação da principal fonte no total de leads e na receita. Estime o volume exposto a uma interrupção desse canal.",
        "action": "Planeje um teste de aquisição em outra fonte para reduzir a dependência."
      },
      {
        "label": "Canais próprios e pagos",
        "how": "Compare participação e vendas de conteúdo próprio, base de e-mail e comunidade com mídia paga. Separe origens desconhecidas.",
        "action": "Fortaleça os canais próprios com maior conversão e acompanhe sua participação."
      }
    ]
  },
  {
    "id": 41,
    "area": "Aquisição",
    "title": "Tempo e janela de atribuição",
    "checks": [
      {
        "label": "Tempo até o cadastro",
        "how": "Calcule média e mediana de dias entre primeira visita identificada e cadastro, por canal. Informe a parcela sem histórico suficiente.",
        "action": "Defina um intervalo de análise que contemple a maturação observada."
      },
      {
        "label": "Janelas de clique e visualização",
        "how": "Compare as janelas configuradas no Google Ads e na Meta com a distribuição observada dos tempos de conversão. Conte vendas fora das janelas.",
        "action": "Documente diferenças de atribuição e compare canais com critérios equivalentes."
      }
    ]
  },
  {
    "id": 42,
    "area": "Dados",
    "title": "Migração e histórico do CRM",
    "checks": [
      {
        "label": "Preservação do histórico",
        "how": "Compare registros antes e depois da migração por chave interna. Conte ausências de datas originais, campanhas, interações e perdas anteriores.",
        "action": "Recupere os vínculos ausentes em uma cópia de teste antes de corrigir o histórico."
      },
      {
        "label": "Campos obsoletos",
        "how": "Conte campos sem preenchimento recente e identifique quantos ainda alimentam relatórios, integrações ou regras.",
        "action": "Proponha ocultar campos sem uso após conferir as dependências e preservar o histórico."
      }
    ]
  },
  {
    "id": 43,
    "area": "Gestão",
    "title": "Agências, contratos e propriedade de ativos",
    "checks": [
      {
        "label": "Critérios de remuneração",
        "how": "Compare o peso de volume e custo por lead com o de MQLs, SQLs e receita nos indicadores acordados com cada fornecedor.",
        "action": "Leve os desvios de qualidade à revisão das metas com o parceiro."
      },
      {
        "label": "Controle dos ativos",
        "how": "Liste contas de anúncios, pixels, GTM e públicos por titular. Conte ativos sem administrador autorizado da empresa ou sem plano de transição.",
        "action": "Documente responsáveis e solicite revisão das lacunas de titularidade."
      }
    ]
  },
  {
    "id": 44,
    "area": "Integrações",
    "title": "Velocidade e sincronização dos sistemas",
    "checks": [
      {
        "label": "Tempo de integração",
        "how": "Para o mesmo envio identificado, meça segundos entre clique, recebimento no webhook, criação no CRM e alerta ao vendedor, com relógios alinhados.",
        "action": "Corrija a passagem mais lenta e acompanhe o prazo dos envios seguintes."
      },
      {
        "label": "Atualizações em dois sentidos",
        "how": "Em testes controlados, compare alterações de status no ERP e no CRM. Conte conflitos, atrasos e valores recentes substituídos por versões antigas.",
        "action": "Defina a fonte de referência de cada campo e regras para resolver conflitos."
      }
    ]
  },
  {
    "id": 45,
    "area": "Vendas",
    "title": "Cobertura por dia e horário",
    "checks": [
      {
        "label": "Conversão por turno",
        "how": "Compare taxa de fechamento e primeira resposta por dia e hora local de entrada, dentro e fora do expediente, em grupos já maduros.",
        "action": "Reveja a escala nos horários com maior fila e perda de oportunidades."
      },
      {
        "label": "Atendimento fora do expediente",
        "how": "Conte campanhas ativas em horários sem cobertura e meça a proporção de cadastros com opção de agendamento nesses períodos.",
        "action": "Proponha horários de agendamento ou ajuste de veiculação conforme a cobertura real."
      }
    ]
  },
  {
    "id": 46,
    "area": "Finanças",
    "title": "Margem e recuperação do investimento",
    "checks": [
      {
        "label": "Prazo de recuperação do CAC",
        "how": "Por grupo de aquisição, identifique o primeiro mês em que a margem acumulada por cliente cobre o CAC. Separe grupos ainda sem retorno.",
        "action": "Revise aquisição, retenção e margem dos grupos que excedem o prazo esperado."
      },
      {
        "label": "Custos no cálculo do retorno",
        "how": "Compare receita bruta e resultado após impostos, comissões, tarifas e entrega. Conte campanhas com componentes de custo ausentes ou duplicados.",
        "action": "Concilie os custos com o financeiro antes de comparar o ROI dos canais."
      }
    ]
  },
  {
    "id": 47,
    "area": "Vendas",
    "title": "Contas empresariais e decisores",
    "checks": [
      {
        "label": "Contatos da mesma empresa",
        "how": "Conte oportunidades da mesma empresa com responsáveis conflitantes. Valide a associação por identificador da conta e confira as filiais separadamente.",
        "action": "Vincule os contatos à empresa sem fundir oportunidades independentes."
      },
      {
        "label": "Papéis na decisão",
        "how": "Meça quantas negociações empresariais têm usuário técnico, influenciador e responsável pela aprovação financeira identificados quando aplicável.",
        "action": "Confirme os papéis que faltam e registre a etapa de aprovação prevista."
      }
    ]
  },
  {
    "id": 48,
    "area": "Aquisição",
    "title": "Origem orgânica e tráfego direto",
    "checks": [
      {
        "label": "Redirecionamentos e links curtos",
        "how": "Em links próprios de campanhas, perfis e QR codes, conte redirecionamentos que perdem UTMs ou alteram a origem no destino final.",
        "action": "Ajuste os redirecionamentos para preservar os parâmetros permitidos e reteste o percurso."
      },
      {
        "label": "Busca de marca e descoberta",
        "how": "Separe consultas de marca e de solução no Search Console. Compare cliques com cadastros orgânicos por página e período, sem inferir a busca individual.",
        "action": "Crie relatórios separados para procura pela marca e descoberta de soluções."
      }
    ]
  },
  {
    "id": 49,
    "area": "Gestão",
    "title": "Treinamento e evolução da equipe",
    "checks": [
      {
        "label": "Experiência da equipe",
        "how": "Compare taxas agregadas de avanço e fechamento por tempo de equipe em grupos com fontes, volume e complexidade semelhantes.",
        "action": "Direcione a capacitação às etapas em que os grupos precisam de apoio."
      },
      {
        "label": "Atualização do roteiro",
        "how": "Compare ofertas ativas e objeções frequentes com a versão atual do roteiro. Conte respostas desatualizadas e dúvidas sem orientação.",
        "action": "Revise os exemplos de abordagem com a equipe e registre a data da versão."
      }
    ]
  },
  {
    "id": 50,
    "area": "Aquisição",
    "title": "Saturação de público e reentrada",
    "checks": [
      {
        "label": "Alcance e repetição",
        "how": "Compare alcance único, frequência e conversões repetidas ao longo de 12 meses por segmento. Verifique a cobertura do mercado estimado.",
        "action": "Teste novos públicos ou peças onde a frequência cresce e a conversão cai."
      },
      {
        "label": "Contatos que retornam",
        "how": "Calcule a parcela de cadastros pagos do mês com registro anterior a um ano no CRM. Separe retornos de clientes e de oportunidades perdidas.",
        "action": "Classifique reativações separadamente e recalcule o custo por novo contato."
      }
    ]
  },
  {
    "id": 51,
    "area": "Integrações",
    "title": "Qualidade da telefonia e das linhas",
    "checks": [
      {
        "label": "Estabilidade das chamadas",
        "how": "Compare quedas por ligação, falhas de áudio, atraso e variação de latência nos relatórios de voz sobre IP (VoIP), por turno e operadora.",
        "action": "Encaminhe os períodos com falhas recorrentes à equipe de telefonia."
      },
      {
        "label": "Identificação de chamadas",
        "how": "Em aparelhos de teste autorizados, conte chamadas com nome comercial correto, sinal de spam, bloqueio ou desvio direto para caixa postal.",
        "action": "Revise o cadastro da linha e as opções de identificação oferecidas pela operadora."
      }
    ]
  },
  {
    "id": 52,
    "area": "Aquisição",
    "title": "Desempenho por anúncio",
    "checks": [
      {
        "label": "Formato do anúncio",
        "how": "Compare taxas de SQL e de venda por vídeo, imagem, carrossel e pesquisa em ofertas equivalentes. Inclua o volume de cada grupo.",
        "action": "Revise a promessa dos formatos com muitos cadastros e poucas vendas."
      },
      {
        "label": "Identificação da peça",
        "how": "Calcule a parcela de leads de mídia paga com utm_content ou ID de anúncio associado à peça correta. Compare o ticket por peça identificada.",
        "action": "Padronize a identificação dinâmica e teste a chegada do valor ao CRM."
      }
    ]
  },
  {
    "id": 53,
    "area": "Dados",
    "title": "Qualidade do preenchimento comercial",
    "checks": [
      {
        "label": "Campos sem informação útil",
        "how": "Meça a frequência de campos obrigatórios preenchidos com pontos, repetições ou justificativas vagas. Confirme os casos em amostra anonimizada.",
        "action": "Revise a necessidade de cada campo e ofereça exemplos de preenchimento útil."
      },
      {
        "label": "Esforço para registrar atividades",
        "how": "Meça tempo, cliques e telas para registrar uma ligação e uma proposta no CRM em tarefas de teste.",
        "action": "Simplifique etapas repetidas e compare o tempo de registro após o ajuste."
      }
    ]
  },
  {
    "id": 54,
    "area": "Experiência",
    "title": "Comparação com outras jornadas de compra",
    "checks": [
      {
        "label": "Prazos e canais de referência",
        "how": "Com dados públicos ou de pesquisas autorizadas, compare até três concorrentes por tempo de resposta, canal inicial, tentativas e oferta. Marque dados indisponíveis.",
        "action": "Escolha uma prática de atendimento para testar internamente sem simular interesse de terceiros."
      },
      {
        "label": "Atrito entre formulários",
        "how": "Compare campos obrigatórios, etapas e clareza do benefício em páginas públicas equivalentes, sem enviar formulários externos.",
        "action": "Teste uma versão mais simples da sua página e acompanhe a conclusão do cadastro."
      }
    ]
  }
]
;
