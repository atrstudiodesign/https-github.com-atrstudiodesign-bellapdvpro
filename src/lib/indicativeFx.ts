export const FX_URL = 'https://saas.atrstudio.com.br/api/fx-rates';
export const INDICATIVE_CURRENCIES = ['EUR','USD','AOA'] as const;
export type ForeignCurrency = typeof INDICATIVE_CURRENCIES[number];
export type FxSnapshot={base:'BRL';kind:'indicative_midpoint';asOf:string;source:string;sourceUrl:string;rates:Record<'BRL'|ForeignCurrency,number>};

export function validateFxSnapshot(value:unknown, nowMs=Date.now()):FxSnapshot|null{
  if(!value || typeof value!=='object')return null;
  const record=value as Partial<FxSnapshot>;
  if(record.base!=='BRL'||record.kind!=='indicative_midpoint'||typeof record.asOf!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(record.asOf))return null;
  const dateMs=Date.parse(record.asOf+'T00:00:00Z');
  if(!Number.isFinite(dateMs)||new Date(dateMs).toISOString().slice(0,10)!==record.asOf||dateMs>nowMs||nowMs-dateMs>7*24*60*60*1000)return null;
  const expectedUrl='https://www4.bcb.gov.br/Download/fechamento/'+record.asOf.replaceAll('-','')+'.csv';
  if(record.source!=='Banco Central do Brasil · câmbio de fechamento'||record.sourceUrl!==expectedUrl)return null;
  if(!record.rates||record.rates.BRL!==1)return null;
  for(const currency of INDICATIVE_CURRENCIES){
    const rate=record.rates[currency];if(typeof rate!=='number'||!Number.isFinite(rate)||rate<=0||rate>1000000)return null;
  }
  return record as FxSnapshot;
}
export function indicativeAmount(priceBRL:number, snapshot:FxSnapshot, currency:ForeignCurrency):string{
  const locales={EUR:'pt-PT',USD:'en-US',AOA:'pt-AO'};
  return new Intl.NumberFormat(locales[currency],{style:'currency',currency,maximumFractionDigits:currency==='AOA'?0:2,minimumFractionDigits:currency==='AOA'?0:2}).format(priceBRL*snapshot.rates[currency]);
}
export async function loadFxSnapshot(signal:AbortSignal, fetcher:typeof fetch=fetch):Promise<FxSnapshot|null>{
  try{
    const response=await fetcher(FX_URL,{method:'GET',credentials:'omit',signal});
    if(!response.ok)return null;
    return validateFxSnapshot(await response.json());
  }catch{return null;}
}
