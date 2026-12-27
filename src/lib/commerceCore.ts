// Pure helpers shared by inventory, labels, POS quotes and reports. No provider calls.
export type StockProduct = {
  id: string; name: string; price: number; type?: 'product' | 'service';
  stock?: number; sku?: string; barcode?: string; minStock?: number; expiryDate?: string;
};
export type StockState = 'unknown' | 'out' | 'low' | 'ok';
export function stockState(item: StockProduct): StockState {
  if (!Number.isSafeInteger(item.stock) || item.stock! < 0) return 'unknown';
  if (item.stock === 0) return 'out';
  return Number.isSafeInteger(item.minStock) && item.minStock! >= item.stock! ? 'low' : 'ok';
}
export function dateIsValid(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
export function expiryState(value: string | undefined, today: string): 'unknown' | 'expired' | 'soon' | 'ok' {
  if (!value || !dateIsValid(value) || !dateIsValid(today)) return 'unknown';
  const days = (Date.parse(value) - Date.parse(today)) / 86400000;
  return days < 0 ? 'expired' : days <= 30 ? 'soon' : 'ok';
}
export function localDay(date = new Date()): string {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
export function nextStock(current: number, delta: number): number {
  if (!Number.isSafeInteger(current) || current < 0 || !Number.isSafeInteger(delta) || delta === 0 || !Number.isSafeInteger(current + delta) || current + delta < 0) {
    throw new Error('Movimentação inválida ou estoque insuficiente.');
  }
  return current + delta;
}
export function validEan(code: string): boolean {
  if (!/^(?:\d{8}|\d{13})$/.test(code)) return false;
  const body = [...code.slice(0,-1)].reverse();
  const weighted = body.reduce((sum, d, i) => sum + Number(d)*(i%2===0?3:1),0);
  return Number(code.at(-1)) === (10-weighted%10)%10;
}
const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const invert=(s:string)=>s.replace(/[01]/g,c=>c==='1'?'0':'1');
const G=L.map(v=>invert(v).split('').reverse().join(''));
const R=L.map(invert);
const parity=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
/** EAN-8/13 module pattern, excluding quiet zone (provided by the renderer). */
export function eanPattern(code: string): string | null {
  if(!validEan(code))return null;
  const digits=Array.from(code,Number);
  const left=code.length===8?digits.slice(0,4).map(n=>L[n]).join(''):digits.slice(1,7).map((n,i)=>parity[digits[0]][i]==='L'?L[n]:G[n]).join('');
  const right=digits.slice(code.length===8?4:7).map(n=>R[n]).join('');
  return '101'+left+'01010'+right+'101';
}
export function normalizeCode(value: string): string {
  return value.trim().toUpperCase();
}
export function matchesCatalog(item: StockProduct, value: string): boolean {
  const term=normalizeCode(value);
  return !term || [item.name,item.sku??'',item.barcode??''].some(v=>normalizeCode(v).includes(term));
}
export function exactScannedProduct<T extends StockProduct>(items: T[], value: string): T | null {
  const code=normalizeCode(value);if(!code)return null;
  const matches=items.filter(item=>item.type==='product'&&[item.sku,item.barcode].some(v=>v&&normalizeCode(v)===code));
  return matches.length===1?matches[0]:null;
}
export function stockDemand(items: Array<{id:string;quantity:number;type?:'product'|'service'}>) {
  const demand=new Map<string,number>();
  for(const item of items) {
    if (item.type!=='product') continue;
    if (!item.id || !Number.isSafeInteger(item.quantity) || item.quantity<=0) throw new Error('Quantidade de produto inválida.');
    const qty=(demand.get(item.id)??0)+item.quantity;
    if(!Number.isSafeInteger(qty)) throw new Error('Quantidade de produto inválida.');
    demand.set(item.id,qty);
  }
  return demand;
}
export function productMeta(item: StockProduct, all: StockProduct[]) {
  const sku=normalizeCode(item.sku??''),barcode=(item.barcode??'').trim();
  if(sku && !/^[A-Z0-9_.-]{1,40}$/.test(sku)) throw new Error('SKU: utilize até 40 letras, números, pontos, traços ou sublinhados.');
  if(barcode && !validEan(barcode)) throw new Error('Código de barras inválido: EAN-8 ou EAN-13 com dígito verificador.');
  if(all.some(x=>x.id!==item.id && x.type==='product' && [sku,barcode].filter(Boolean).some(code=>[x.sku,x.barcode].some(v=>v&&normalizeCode(v)===code)))) throw new Error('SKU ou EAN já pertence a outro produto.');
  if(!Number.isSafeInteger(item.minStock??0) || (item.minStock??0)<0) throw new Error('Estoque mínimo deve ser um inteiro não negativo.');
  const expiryDate=(item.expiryDate??'').trim();
  if(expiryDate && !dateIsValid(expiryDate))throw new Error('Validade inválida.');
  return {sku,barcode,minStock:item.minStock??0,expiryDate};
}
export const brl=(amount:number)=>Number.isFinite(amount)?new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(amount):'Não informado';
export type ReportSale={id:string;total:number;status:string;date:string;tipCents?:number;items:Array<{id:string;name:string;quantity:number;price:number;professionalId?:string;unitCostCents?:number;type?:'product'|'service'}>};
export function saleReport(sales:ReportSale[],period:'month'|'last-month'|'three-months',now=new Date()) {
  const start=new Date(now.getFullYear(),now.getMonth()-(period==='last-month'?1:period==='three-months'?2:0),1);
  const end=period==='last-month'?new Date(now.getFullYear(),now.getMonth(),1):now;
  const rows=sales.filter(x=>{const d=new Date(x.date);return x.status==='completed'&&Number.isFinite(d.getTime())&&d>=start&&(period==='last-month'?d<end:d<=end)&&Number.isFinite(x.total)&&x.total>=0;});
  const totals=new Map<string,{name:string;units:number;gross:number;type:string}>();
  let revenue=0,invalidItems=0,tipCents=0,directCost=0,costUnits=0,totalUnits=0;
  const byProfessional=new Map<string,{gross:number;units:number}>();
  for(const sale of rows) {
    revenue+=Math.round(sale.total*100);
    if(Number.isSafeInteger(sale.tipCents)&&sale.tipCents!>=0)tipCents+=sale.tipCents!;
    for(const item of sale.items??[]) {
      if(!Number.isFinite(item.price)||item.price<0||!Number.isSafeInteger(item.quantity)||item.quantity<=0||!item.id||!item.name){invalidItems++;continue;}
      totalUnits+=item.quantity;
      if(Number.isSafeInteger(item.unitCostCents)&&item.unitCostCents!>=0){directCost+=item.unitCostCents!*item.quantity;costUnits+=item.quantity;}
      const key=item.type+':'+item.id;
      const row=totals.get(key)??{name:item.name,units:0,gross:0,type:item.type==='product'?'Produtos':item.type==='service'?'Serviços':'Sem classificação'};
      row.units+=item.quantity;row.gross+=Math.round(item.price*100)*item.quantity;totals.set(key,row);
      const k=item.professionalId||'';const pro=byProfessional.get(k)??{gross:0,units:0};pro.gross+=Math.round(item.price*100)*item.quantity;pro.units+=item.quantity;byProfessional.set(k,pro);
    }
  }
  const ranked=[...totals.values()].sort((a,b)=>b.units-a.units||a.name.localeCompare(b.name,'pt-BR'));
  const byType=new Map<string,number>();
  for(const row of ranked)byType.set(row.type,(byType.get(row.type)??0)+row.gross);
  return {sales:rows.length,revenue:revenue/100,ranked,composition:[...byType].map(([name,cents])=>({name,value:cents/100})),invalidItems,tipCents,directCost:directCost/100,costUnits,totalUnits,byProfessional:[...byProfessional].map(([id,row])=>({id,...row,gross:row.gross/100})).sort((a,b)=>b.gross-a.gross)};
}
