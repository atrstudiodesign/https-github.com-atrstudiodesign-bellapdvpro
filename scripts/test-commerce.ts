import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eanPattern,validEan,expiryState,dateIsValid,stockDemand,stockState,nextStock,productMeta,exactScannedProduct,saleReport} from '../src/lib/commerceCore';
import {safeCatalogPhoto} from '../src/lib/catalogPhoto';
import {providerStatus} from '../src/lib/commerceProviders';

test('EAN real: dígito verificador e comprimento de módulos, scanner não escolhe colisões',()=>{
 for(const code of ['4006381333931','96385074'])assert.equal(validEan(code),true);
 assert.equal(validEan('4006381333930'),false);
 assert.equal(eanPattern('4006381333931')!.length,95);
 assert.equal(eanPattern('96385074')!.length,67);
 assert.equal(eanPattern('96385075'),null);
 assert.equal(eanPattern('4006381333931')!.slice(0,3),'101');
 const p={id:'a',type:'product' as const,name:'Synthetic',price:15,stock:1,sku:'abc',barcode:'4006381333931'};
 assert.equal(exactScannedProduct([p],' ABC ')?.id,'a');
 assert.equal(exactScannedProduct([p,{...p,id:'b'}],'ABC'),null);
 assert.equal(exactScannedProduct([{...p,type:'service'}],'ABC'),null);
 assert.throws(()=>productMeta({...p,id:'b'},[p]));
 assert.throws(()=>productMeta({...p,barcode:'123'},[p]));
 assert.throws(()=>productMeta({...p,sku:'<script>'},[]));
});
test('estoque: demanda das linhas agrupada, sem negativo nem falsa validade',()=>{
 assert.deepEqual([...stockDemand([{id:'a',type:'product',quantity:2},{id:'a',type:'product',quantity:3},{id:'svc',type:'service',quantity:1}])],[['a',5]]);
 assert.throws(()=>stockDemand([{id:'x',type:'product',quantity:-2}]));
 assert.throws(()=>nextStock(5,-6));
 assert.equal(nextStock(5,-5),0);
 assert.equal(nextStock(5,3),8);
 assert.equal(stockState({id:'p',name:'P',price:1,stock:undefined}),'unknown');
 assert.equal(stockState({id:'p',name:'P',price:1,stock:2,minStock:2}),'low');
 assert.equal(stockState({id:'p',name:'P',price:1,stock:0}),'out');
 assert.equal(dateIsValid('2026-02-31'),false);
 assert.equal(expiryState('2026-12-26','2026-12-27'),'expired');
 assert.equal(expiryState('2027-01-26','2026-12-27'),'soon');
 assert.equal(expiryState(undefined,'2026-12-27'),'unknown');
});
test('relatório separa faturamento, item bruto, gorjeta e custo parcial; exclui futuro e pendente',()=>{
 const current=new Date('2026-12-27T12:00:00Z');
 const a={id:'sale-a',status:'completed',date:'2026-12-27T11:00:00Z',total:10,tipCents:200,items:[{id:'p',name:'P',price:6,quantity:2,professionalId:'x',type:'product' as const,unitCostCents:120},{id:'s',name:'S',price:3,quantity:1,type:'service' as const}]};
 const rows=[a,{...a,id:'future',date:'2027-01-01'}, {...a,id:'pending',status:'pending'}];
 const r=saleReport(rows,'month',current);
 assert.equal(r.sales,1);assert.equal(r.revenue,10);assert.equal(r.tipCents,200);
 assert.equal(r.directCost,2.4);assert.equal(r.costUnits,2);assert.equal(r.totalUnits,3);
 assert.equal(r.composition.reduce((n,x)=>n+x.value,0),15);
 assert.equal(r.byProfessional[0].gross,12);
 assert.equal(saleReport(rows,'last-month',current).sales,0);
});
test('foto e parceiros: não aceita URL remota / SVG e nenhuma conexão é simulada',()=>{
 assert.equal(safeCatalogPhoto('https://example.invalid/file.png'),undefined);
 assert.equal(safeCatalogPhoto('data:image/svg+xml;base64,AA=='),undefined);
 assert.equal(safeCatalogPhoto('data:image/jpeg;base64,AA=='),'data:image/jpeg;base64,AA==');
 assert.equal(providerStatus().length,4);
 assert.ok(providerStatus().every(p=>p.connected===false&&p.available===false));
});
