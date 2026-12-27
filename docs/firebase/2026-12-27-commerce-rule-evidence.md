# Evidência de regras Firestore publicadas — 27/12/2026

Projeto Firebase: `bellapdv-15ae0`. Evidência de publicação conferida no console Firebase por agente responsável em 27/12/2026, às 08:41 BRT.

**Este diretório é exclusivamente documentação; não é configuração de implantação.** Não substituir `firestore.rules` pelo snapshot. Não executar deploy de regras com estes arquivos. O arquivo de regras integral na raiz de main (433+ linhas na base do desenvolvimento) ainda diverge da versão efetivamente publicada; uma reconciliação separada e testada é necessária.

| Evidência | SHA-256 | Tamanho |
|---|---|---|
| Baseline capturada da versão anterior em produção, reconferida antes da publicação | `604338fd402d33409e0eccca6cc1ec0fe3535e2b9c8354de2ccee913fdedebdf` | 7025 bytes |
| Snapshot exato publicado: `2026-12-27-commerce-production.rules.txt` | `bcb18e87a522d723e4167f485897e035cef20b45f8d238331574a53a87ccb7e7` | 9202 bytes |

A única alteração entre as duas versões efetivamente publicadas foi acrescentar o matcher de `companies/{companyId}/commerce_records/{recordId}`. A identidade do tenant, o mecanismo de autenticação, as permissões anteriores e as demais coleções permaneceram sem alterações. O novo matcher permite leitura/criação apenas ao proprietário autenticado e não anônimo, com UID e tenant compatíveis e empresa pertencente ao UID. Valida campos e transições; proíbe exclusão. Registros não constituem pagamento, venda, reserva de estoque ou documento fiscal.

## Teste local isolado antes da publicação

Firestore Emulator v1.19.8, projeto sintético `demo-bella-commerce-rules`, Firebase JS 12.14.0, Node 24.24.0, Java 21.0.13.1. Teste executado com as regras candidatas exatas, usando `@firebase/rules-unit-testing` e dados exclusivamente sintéticos; nenhuma escrita em Firestore real durante o teste. Execução 08:39 BRT: 3 casos aprovados / 0 falhas / 0 ignorados; código de saída 0, ~4 s de testes.

- Novo matcher: dois proprietários puderam criar/ler/listar registros próprios. Outro tenant, funcionário, usuário com vínculo de propriedade incompatível, anônimo e não autenticado foram impedidos. Dados incompletos, tipo/status inválido, valor <=0/fracionário/excessivo, data em formato incorreto e campos extras foram negados.
- Transições de status exclusivamente: conta a pagar aberta para paga manualmente/cancelada; rascunhos de orçamentos, pedidos, clubes e pacotes para cancelados. Edições de outros campos, reabertura e exclusão negadas.
- Mesma bateria de regressão na regra anterior e na aditiva: catálogo, estoque negativo, propriedade, clientes, flags, read de empresa e transações preservaram os resultados. A regra anterior, sem matcher, negava criação de registro comercial.

Publicação web anterior: #118 (comércio), #120 (correção da API), #119 (GA4); merge `d2a017d4f30ba0bc13ab696ceb0f4bb7af492728`. Este registro documental não altera nenhum arquivo executável, regra de implantação, autenticação, faturamento, nem dados.

Pendente: homologação funcional com proprietário real logado; credencial Firebase de serviço para trial; reconciliação segura das regras integrais divergentes e homologação dos provedores externos. Os testes sintéticos não são prova de operação real desses itens.
