import { useState } from 'react';
import { Gift, Search, Plus, Minus } from 'lucide-react';
import { toast } from 'sonner';
import { doc, runTransaction } from 'firebase/firestore';
import { useClientStore,type Client } from '../../store/clients';
import { currentFirebaseTenantId } from '../../lib/firebaseTenant';
import { db } from '../../lib/firebase';

const tier=(points:number):Client['loyaltyLevel']=>points>=800?'Platinum':points>=400?'Gold':points>=100?'Silver':'Bronze';
export async function adjustLoyaltyPoints(id:string,delta:number,reason:string){
  if(!Number.isSafeInteger(delta)||delta===0||Math.abs(delta)>100000||!reason.trim()||reason.length>120)throw new Error('Informe pontos inteiros e motivo válido.');
  const tenant=currentFirebaseTenantId();if(!tenant)throw new Error('Empresa não confirmada.');
  return runTransaction(db,async tx=>{
    const ref=doc(db,'clients',id);const snap=await tx.get(ref);
    if(!snap.exists()||snap.data().ownerId!==tenant||currentFirebaseTenantId()!==tenant)throw new Error('Cliente indisponível para esta empresa.');
    const previous=snap.data().points??0;
    if(!Number.isSafeInteger(previous)||previous<0||!Number.isSafeInteger(previous+delta)||previous+delta<0)throw new Error('Saldo inválido ou pontos insuficientes.');
    const points=previous+delta;
    tx.update(ref,{points,loyaltyLevel:tier(points),lastLoyaltyAdjustment:{delta,reason:reason.trim(),date:new Date().toISOString()}});
    return points;
  });
}
export default function ManualLoyalty(){
  const {clients,isLoaded}=useClientStore();
  const [search,setSearch]=useState('');
  const [action,setAction]=useState<{id:string;name:string;sign:1|-1;points:string;reason:string}|null>(null);
  const [busy,setBusy]=useState(false);
  const filtered=clients.filter(c=>c.name.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>(b.points??0)-(a.points??0));
  return <section className="space-y-5 max-w-6xl mx-auto">
    <header><h1 className="text-3xl font-semibold text-white">Clube VIP · Fidelidade</h1><p className="text-sm text-slate-400">Pontos reais dos clientes da empresa e movimentações manuais; sem cobrança automática, cashback financeiro ou mensagens.</p></header>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {[[clients.length,'Clientes cadastrados'],[clients.filter(c=>(c.points??0)>0).length,'Com saldo de pontos'],[clients.filter(c=>c.classification==='VIP'||(c.points??0)>=400).length,'VIP / Gold ou maior']].map(([value,label])=><div key={label} className="glass-card p-4"><p className="text-xs text-slate-400">{label}</p><strong className="text-2xl text-white">{isLoaded?value:'—'}</strong></div>)}
    </div>
    <div className="glass-card p-4"><div className="flex items-center gap-3 mb-4"><Search size={16}/><input aria-label="Buscar cliente" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar cliente" className="w-full rounded p-2 bg-[#09111D] border border-[#1A2C47] text-white"/></div>
      {!isLoaded?<p className="text-slate-400 text-sm">Aguardando dados da empresa.</p>:!filtered.length?<p className="text-slate-400 text-sm">Nenhum cliente correspondente.</p>:filtered.map(c=><div key={c.id} className="flex flex-wrap items-center gap-3 py-3 border-t border-[#1A2C47]"><Gift size={18} className="text-yellow-400"/><div className="flex-1"><p className="text-white">{c.name}</p><span className="text-xs text-slate-400">{Number.isSafeInteger(c.points)&&c.points!>=0?tier(c.points!):c.points===undefined?'Bronze · não cadastrado':'Saldo requer revisão'}</span></div><strong>{Number.isSafeInteger(c.points)&&c.points!>=0?c.points:c.points===undefined?0:'—'} pts</strong><button aria-label={'Adicionar pontos de '+c.name} className="p-2 bg-emerald-600/20 text-emerald-300 rounded" onClick={()=>setAction({id:c.id,name:c.name,sign:1,points:'',reason:''})}><Plus size={16}/></button><button aria-label={'Resgatar pontos de '+c.name} className="p-2 bg-amber-600/20 text-amber-300 rounded" onClick={()=>setAction({id:c.id,name:c.name,sign:-1,points:'',reason:''})}><Minus size={16}/></button></div>)}
      <p className="text-xs text-slate-500 mt-3">Não converte pontos em dinheiro; registre o motivo. Mostra saldo real e última movimentação, ainda sem extrato histórico completo.</p>
    </div>
    {action&&<div className="fixed inset-0 bg-black/70 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Movimentar pontos"><form onSubmit={async e=>{
      e.preventDefault();const points=Number(action.points);if(!Number.isSafeInteger(points)||points<1){toast.error('Quantidade inválida.');return;}if(busy)return;setBusy(true);
      try{await adjustLoyaltyPoints(action.id,action.sign*points,action.reason);toast.success('Saldo de pontos atualizado.');setAction(null);}catch(err){toast.error(err instanceof Error?err.message:'Falha ao atualizar saldo.');}finally{setBusy(false);}
    }} className="w-full max-w-sm p-5 rounded-xl bg-[#0C1627] border border-[#1A2C47] space-y-4"><h2 className="text-white font-semibold">{action.sign===1?'Adicionar':'Resgatar'} pontos · {action.name}</h2><label className="text-xs text-slate-400 block">Quantidade<input required min={1} max={100000} step={1} type="number" value={action.points} onChange={e=>setAction({...action,points:e.target.value})} className="w-full mt-1 p-2 bg-[#09111D] rounded"/></label><label className="text-xs text-slate-400 block">Motivo<input required maxLength={120} value={action.reason} onChange={e=>setAction({...action,reason:e.target.value})} className="w-full mt-1 p-2 bg-[#09111D] rounded"/></label><div className="flex gap-2"><button disabled={busy} type="button" onClick={()=>setAction(null)} className="flex-1 p-2 bg-slate-800 rounded">Cancelar</button><button disabled={busy} className="flex-1 p-2 bg-blue-600 rounded text-white">Confirmar</button></div></form></div>}
  </section>;
}
