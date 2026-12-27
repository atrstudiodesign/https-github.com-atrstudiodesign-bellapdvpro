import { brl, eanPattern, type StockProduct } from './commerceCore';

// A dedicated same-origin transient print view. All data is inserted via textContent.
const el=<K extends keyof HTMLElementTagNameMap>(doc:Document,tag:K,text?:string)=>{
  const node=doc.createElement(tag);if(text!==undefined)node.textContent=text;return node;
};
function printable(title:string,render:(doc:Document)=>void){
  const frame=document.createElement('iframe');
  frame.title=title;Object.assign(frame.style,{position:'fixed',width:'1px',height:'1px',opacity:'0',border:'0',pointerEvents:'none'});
  document.body.append(frame);
  const dispose=()=>frame.remove();
  try{
    const doc=frame.contentDocument,w=frame.contentWindow;
    if(!doc||!w)throw new Error('Não foi possível abrir a prévia de impressão.');
    doc.title=title;doc.documentElement.lang='pt-BR';
    const style=el(doc,'style',`@page{margin:10mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#0f172a;background:white;margin:0;font-size:13px}h1{font-size:24px;margin:0 0 12px}h2{font-size:16px}p{margin:6px 0}small{font-size:11px;color:#475569}.labels{display:grid;grid-template-columns:repeat(auto-fill,minmax(53mm,1fr));gap:4mm}.label{border:1px solid #cbd5e1;min-height:34mm;text-align:center;padding:3mm;page-break-inside:avoid;overflow-wrap:anywhere}.label strong{display:block;font-size:13px}.label svg{width:100%;height:15mm;display:block;margin:2mm auto 0}.label .price{font-size:18px;font-weight:bold}.label .code{font-family:monospace;font-size:11px}table{border-collapse:collapse;width:100%;margin:16px 0}th,td{text-align:left;padding:8px;border-bottom:1px solid #cbd5e1}th{background:#f1f5f9}td:last-child,th:last-child{text-align:right}.total{text-align:right;font-size:22px;font-weight:bold}.warning{padding:10px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px}`);
    doc.head.append(style);render(doc);
    w.addEventListener('afterprint',dispose,{once:true});
    w.focus();w.print();
    window.setTimeout(dispose,60000);
  }catch(error){dispose();throw error;}
}
export function printLabels(products:StockProduct[],copies=1){
  if(!products.length||products.length>100||!Number.isSafeInteger(copies)||copies<1||products.length*copies>100)throw new Error('Selecione de 1 a 100 etiquetas por impressão.');
  printable('Etiquetas de produtos',doc=>{
    const grid=el(doc,'div');grid.className='labels';doc.body.append(grid);
    for(const item of products)for(let i=0;i<copies;i++){
      const card=el(doc,'div');card.className='label';
      card.append(el(doc,'strong',item.name));
      const price=el(doc,'p',brl(item.price));price.className='price';card.append(price);
      const pattern=item.barcode?eanPattern(item.barcode):null;
      if(pattern){
        const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox',`0 0 ${pattern.length+22} 50`);svg.setAttribute('preserveAspectRatio','xMidYMid meet');
        svg.setAttribute('aria-label','Código de barras EAN');
        for(let n=0;n<pattern.length;n++)if(pattern[n]==='1'){
          const r=doc.createElementNS(svg.namespaceURI,'rect');r.setAttribute('x',String(n+11));r.setAttribute('y','0');r.setAttribute('width','1');r.setAttribute('height','50');r.setAttribute('fill','#000');svg.append(r);
        }
        card.append(svg);const code=el(doc,'p',item.barcode);code.className='code';card.append(code);
      }else card.append(el(doc,'small','Sem EAN cadastrado'));
      if(item.sku)card.append(el(doc,'p','SKU: '+item.sku));
      grid.append(card);
    }
  });
}
export type CommercialLine={name:string;price:number;quantity:number};
export function printCommercialDocument(input:{kind:'quote'|'order'|'catalog';company:string;customer?:string;items:CommercialLine[];total?:number}){
  if(!input.items.length||input.items.length>200||input.items.some(i=>!i.name||!Number.isFinite(i.price)||i.price<0||!Number.isSafeInteger(i.quantity)||i.quantity<1))throw new Error('Itens inválidos para impressão.');
  const title=input.kind==='quote'?'Orçamento':input.kind==='order'?'Pedido preliminar':'Catálogo de produtos e serviços';
  printable(title,doc=>{
    doc.body.append(el(doc,'h1',title),el(doc,'h2',input.company),el(doc,'p',new Date().toLocaleString('pt-BR')));
    if(input.customer)doc.body.append(el(doc,'p','Cliente: '+input.customer));
    const table=el(doc,'table');const heading=el(doc,'tr');
    for(const label of (input.kind==='catalog'?['Item','Preço unitário']:['Item','Quantidade','Preço unitário','Subtotal']))heading.append(el(doc,'th',label));
    table.append(heading);
    for(const i of input.items){const row=el(doc,'tr');row.append(el(doc,'td',i.name));if(input.kind!=='catalog')row.append(el(doc,'td',String(i.quantity)));row.append(el(doc,'td',brl(i.price)));if(input.kind!=='catalog')row.append(el(doc,'td',brl(i.price*i.quantity)));table.append(row);}
    doc.body.append(table);
    if(input.kind!=='catalog'){
      const subtotal=input.items.reduce((sum,i)=>sum+Math.round(i.price*100)*i.quantity,0)/100;
      if(Number.isFinite(input.total)&&input.total!==subtotal)doc.body.append(el(doc,'p','Subtotal dos itens: '+brl(subtotal)));
      const total=el(doc,'p','Total: '+brl(input.total??subtotal));total.className='total';doc.body.append(total);
    }
    const foot=el(doc,'p',input.kind==='catalog'?'Catálogo informativo. Preços e disponibilidade sujeitos a confirmação.':'Sem valor fiscal. Documento preliminar: não é pagamento, venda, nota fiscal ou reserva de estoque. Sujeito a confirmação.');
    foot.className='warning';doc.body.append(foot);
  });
}
