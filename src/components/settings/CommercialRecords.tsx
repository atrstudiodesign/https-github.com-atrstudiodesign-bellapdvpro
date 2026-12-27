import { useState } from 'react';
import { toast } from 'sonner';
import { brl,localDay } from '../../lib/commerceCore';
import { createCommerceRecord,changeCommerceRecord,useCommerceRecords,type CommerceType } from '../../store/commerceRecords';

export default function CommercialRecords({mode}:{mode:'payables'|'plans'|'documents'}){
 const {records,status}=useCommerceRecords();
 const [type,setType]=useState<CommerceType>(mode==='payables'?'payable':mode==='plans'?'club':'quote');
 const [title,setTitle]=useState(''),[value,setValue]=useState(''),[date,setDate]=useState(localDay()),[details,setDetails]=useState(''),[busy,setBusy]=useState(false);
 const rows=records.filter(r=>mode==='payables'?r.type==='payable':mode==='plans'?['club','package'].includes(r.type):['quote','order'].includes(r.type));
 const amount=rows.filter(r=>r.status==='open').reduce((n,r)=>n+r.amountCents,0);
 const paid=rows.filter(r=>r.status==='paid_manual').reduce((n,r)=>n+r.amountCents,0);
 return <section className="glass-card p-5 space-y-4">
  <div><h2 className="text-xl text-white font-semibold">{mode==='payables'?'Contas a pagar':mode==='plans'?'Pacotes e Clube VIP · rascunhos comerciais':'Orçamentos e pedidos · rascunhos'}</h2><p className="text-xs text-slate-400">{mode==='payables'?'Registre obrigações e pagamentos já realizados manualmente. Não realiza transferências ou cobranças.':mode==='plans'?'Descreva um pacote ou plano (ex.: quatro escovas por mês, serviço, valor e condições). Não ativa assinatura, saldo de sessões ou cobrança recorrente.':'Guarde propostas ou pedidos preliminares sem criar venda, pagamento, reserva ou movimentação de estoque.'}</p></div>
  {status!=='ready'&&<p role="status" className="text-sm text-amber-200 bg-amber-500/10 rounded p-3">{status==='loading'?'Aguardando leitura confirmada do banco.':'Armazenamento privado ainda não disponível para esta empresa. A liberação depende da homologação das regras Firebase. Nenhum registro foi simulado.'}</p>}
  {mode==='payables'&&<div className="grid grid-cols-2 gap-3"><div className="p-3 rounded-xl bg-[#09111D]"><p className="text-xs text-slate-400">Total em aberto cadastrado</p><strong>{status==='ready'?brl(amount/100):'—'}</strong></div><div className="p-3 rounded-xl bg-[#09111D]"><p className="text-xs text-slate-400">Marcado pago manualmente</p><strong>{status==='ready'?brl(paid/100):'—'}</strong></div></div>}
  <form className="grid sm:grid-cols-2 gap-3" onSubmit={async e=>{e.preventDefault();if(busy||status!=='ready')return;setBusy(true);try{
    await createCommerceRecord({type,title,amountCents:Math.round(Number(value)*100),date,details});toast.success('Registro privado salvo.');setTitle('');setValue('');setDetails('');
  }catch(err){toast.error(err instanceof Error?err.message:'Falha ao gravar.');}finally{setBusy(false);}}}>
   {mode!=='payables'&&<label className="text-xs text-slate-400">Tipo<select value={type} onChange={e=>setType(e.target.value as CommerceType)} className="block w-full mt-1 rounded bg-[#09111D] border border-[#1A2C47] p-2 text-white">{mode==='plans'?<><option value="club">Clube / plano mensal</option><option value="package">Pacote de sessões</option></>:<><option value="quote">Orçamento</option><option value="order">Pedido preliminar</option></>}</select></label>}
   <label className="text-xs text-slate-400">{mode==='payables'?'Descrição / fornecedor':'Título'}<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} className="block w-full mt-1 p-2 rounded bg-[#09111D] border border-[#1A2C47] text-white"/></label>
   <label className="text-xs text-slate-400">Valor (R$)<input type="number" min=".01" max="100000000" step=".01" required value={value} onChange={e=>setValue(e.target.value)} className="block w-full mt-1 p-2 rounded bg-[#09111D] border border-[#1A2C47] text-white"/></label>
   <label className="text-xs text-slate-400">{mode==='payables'?'Vencimento':'Data'}<input required type="date" value={date} onChange={e=>setDate(e.target.value)} className="block w-full mt-1 p-2 rounded bg-[#09111D] border border-[#1A2C47] text-white"/></label>
   <label className="text-xs text-slate-400 sm:col-span-2">Detalhes (não inclua dados bancários/senhas)<textarea maxLength={6000} rows={2} value={details} onChange={e=>setDetails(e.target.value)} className="block w-full mt-1 rounded bg-[#09111D] border border-[#1A2C47] p-2 text-white"/></label>
   <button disabled={busy||status!=='ready'} className="w-fit rounded-xl px-4 py-2 text-sm bg-blue-600 text-white disabled:opacity-40">Salvar {mode==='payables'?'conta':'rascunho'}</button>
  </form>
  {status==='ready'&&(!rows.length?<p className="text-xs text-slate-400">Nenhum registro cadastrado.</p>:rows.map(r=><div key={r.id} className="p-3 rounded-lg border border-[#1A2C47] flex flex-wrap gap-3 items-center"><div className="flex-1"><h3 className="text-white font-medium">{r.title}</h3><p className="text-xs text-slate-400 whitespace-pre-wrap">{r.details}</p><p className="text-xs text-slate-500">{r.date} · {r.status==='paid_manual'?'Pago manualmente':r.status==='cancelled'?'Cancelado':r.status==='open'?'Em aberto':'Rascunho'}</p></div><strong>{brl(r.amountCents/100)}</strong>
   {r.type==='payable'&&r.status==='open'&&<button disabled={busy} onClick={async()=>{if(!confirm('Confirma que o pagamento já aconteceu fora do Bella? Nenhuma transferência será realizada.'))return;setBusy(true);try{await changeCommerceRecord(r.id,'paid_manual');toast.success('Marcação manual registrada.');}catch(e){toast.error('Não foi possível registrar.');}finally{setBusy(false);}}} className="text-xs text-emerald-300 border border-emerald-500/30 rounded p-2">Marcar pago</button>}
   {['draft','open'].includes(r.status)&&<button disabled={busy} onClick={async()=>{if(!confirm('Cancelar este registro?'))return;setBusy(true);try{await changeCommerceRecord(r.id,'cancelled');toast.success('Registro cancelado.');}catch(e){toast.error('Não foi possível cancelar.');}finally{setBusy(false);}}} className="text-xs text-rose-300 border border-rose-500/30 rounded p-2">Cancelar</button>}</div>))}
 </section>;
}
