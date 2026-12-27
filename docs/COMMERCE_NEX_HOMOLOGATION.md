# Bella — recursos comerciais e integrações (27/12/2026)

Referência funcional: Nex/Nextar. Bella permanece focado em salões, barbearias e estética. Não há vínculo comercial confirmado com os parceiros citados.

## Matriz de recursos
- Catálogo privado de produtos/serviços, SKU e EAN-8/13 com dígito verificador, foto selecionada pelo operador (reduzida para JPEG, sem URL externa), custo opcional, estoque inicial, mínimo e validade única de referência. Não há controle por lote. Etiquetas reais EAN com zona silenciosa e impressão; sem EAN cadastrado, etiqueta textual.
- Entrada/saída manual com motivo e última movimentação. A venda em dinheiro usa transação Firestore, reúne quantidades de linhas do mesmo produto, verifica o catálogo e baixa o saldo atomicamente. Valor em dinheiro deve ser informado antes de concluir. Gorjeta separada da receita, sem repasse automático. IA não finaliza venda automaticamente.
- CRM existente + fidelidade manual (saldo e nível dos clientes existentes; ajuste atômico, motivo e última movimentação; sem cashback, assinatura, mensagens ou extrato histórico completos).
- PDV permite imprimir orçamento e pedido preliminar do carrinho sem venda, pagamento ou reserva; catálogo privado imprimível. Link público aponta somente para ficha explicitamente publicada, sem consulta pública à coleção privada.
- Relatórios por período e dados das transações concluídas, ticket médio, itens por quantidade, valores brutos dos itens, produção por profissional e comissão estimada com percentual atual. Custos diretos novos são capturados a partir do cadastro no instante da venda, cobertura de unidades aparece no relatório. Não estimar custo histórico. Gorjetas separadas. DRE e lucro real **não apurados** até conciliar todos os custos, despesas, impostos, repasses e regime contábil.
- Lei Salão Parceiro: relatório não é contrato, não liquida comissões e não substitui análise jurídica/contábil. Referência: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13352.htm .
- Contas a pagar, orçamentos/pedidos e planos/pacotes: coleção privada companies/{companyId}/commerce_records com estados explícitos. Conta paga é anotação manual de pagamento já realizado; os demais são somente rascunhos. Sem débito, venda, reserva, saldo de sessões ou geração automática de recorrência. Enquanto não houver leitura real confirmada do banco, os botões de gravação permanecem bloqueados. Regras novas devem ser aplicadas no Firebase correto **bellapdv-15ae0**, após aprovação de testes e IAM; não publicar regras sem autorização/acesso correto.
- Atendente: compõe texto manual com preço cadastrado e data pedida, sem afirmar horários livres; agenda pública e WhatsApp automático ainda bloqueados.
- Comandas: carrinho de PDV aceita profissional por linha e gorjeta separada. Comanda persistida com abertura/fechamento e divisão de pagamento efetiva ainda exige homologação.

## Contratos técnicos dos parceiros — status desativado
GET /api/commerce/providers exige token Firebase, tenant verificado, não armazena credenciais e responde capability/status de quatro parceiros. Todas as demais rotas /api/commerce/* recusam ação (503), sem rede externa. User interface does not capture keys. 
1. Stone Connect: https://devcenter.stone.com.br/connect-visao-geral — credenciamento, terminal, idempotência pedido -> confirmação autêntica -> conciliação -> estorno. Não registrar venda como paga pela mera abertura de pedido.
2. Tefway: https://tefway.com.br/o-que-fazemos/ — especificação de gateway/TEF, cliente local e pinpad, ambiente de homologação e confirmação.
3. TecnoSign: https://tecnospeed.com.br/tecnosign/ — parceria e aquisição/renovação de certificado; emissão de nota fiscal é contratação distinta e exige provedor e requisitos da UF. Proibir segredo/certificado em navegador; sem emissão fictícia.
4. YZY: https://www.yzydigital.com.br/parceiros — homologação, taxas e consentimento do estabelecimento, leitura/conciliacão antes de antecipação. Nunca antecipar sem confirmação humana dos valores e taxas.

Segredos de cada tenant devem ser armazenados no backend dedicado e nunca passados no frontend. Exigir endpoint allowlisted, proteção SSRF, timeout, rate limit distribuído, verificação de webhook, idempotência, revalidação do tenant, minimização dos dados pessoais, testes de falha e trilha de auditoria. Nenhuma homologação comercial ou contato de parceiro foi realizado.

## Verificação e limites
- Testes unitários com dados sintéticos e API loopback, sem chamadas reais; testes de regras em CI emulador com dois tenants, funcionário e anônimo.
- Regras Firebase do novo fluxo e do bloqueio cash-only versionadas. A publicação do frontend/API não aplica automaticamente as regras de produção.
- Nenhuma assinatura, conta, cobrança, nota fiscal, credencial, anúncio, mensagem ou configuração GA4/consent alterada.
- Firebase IAM/credencial de servidor é a dependência anterior. A tela pode estar publicada, mas só se considera operação homologada após autenticação real, gravação e leitura protegidas, e verificação de isolamento.
