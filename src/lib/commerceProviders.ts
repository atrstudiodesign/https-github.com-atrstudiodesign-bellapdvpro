export const commerceProviders = [
  {id:'stone',name:'Stone Connect',kind:'POS / maquininha',description:'Pedidos do PDV e confirmação de pagamento pelo terminal.',official:'https://devcenter.stone.com.br/connect-visao-geral',requirements:['Credenciamento da software house e lojista','Homologação do terminal e webhook autenticado','Conciliação, estorno e idempotência']},
  {id:'tefway',name:'Tefway',kind:'TEF / múltiplas adquirentes',description:'Integração com o pinpad e adquirentes, conforme contratação.',official:'https://tefway.com.br/o-que-fazemos/',requirements:['Contrato de integração e ambiente de testes','Agente local / estação de caixa homologada','Confirmação, cancelamento e conciliação']},
  {id:'tecnosign',name:'TecnoSign',kind:'Certificado digital',description:'Aquisição e renovação de certificados por parceiro credenciado. Emissão fiscal é integração separada.',official:'https://tecnospeed.com.br/tecnosign/',requirements:['Credenciamento e documentação oficial','Identificação do titular e gestão segura do certificado','Provedor fiscal NF-e/NFC-e homologado para a UF']},
  {id:'yzy',name:'YZY',kind:'Recebíveis',description:'Conciliação e antecipação de recebíveis conforme proposta do parceiro.',official:'https://www.yzydigital.com.br/parceiros',requirements:['Contrato e acesso oficial de parceiro','Identificação do estabelecimento e conciliação','Simulação de taxa e autorização explícita antes da antecipação']},
] as const;
export function providerStatus(){
  return commerceProviders.map(p=>({id:p.id,available:false,connected:false,reason:'PARTNER_HOMOLOGATION_REQUIRED'}));
}
