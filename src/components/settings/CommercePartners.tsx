import { useEffect,useState } from 'react';
import { ExternalLink, LockKeyhole, RefreshCw } from 'lucide-react';
import { auth } from '../../lib/firebase';
import { currentFirebaseTenantId } from '../../lib/firebaseTenant';
import { commerceProviders } from '../../lib/commerceProviders';
import { useAuthStore } from '../../store/auth';

export default function CommercePartners(){
  const user=useAuthStore(s=>s.user);
  const [check,setCheck]=useState<'checking'|'verified'|'unavailable'>('checking');
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    const tenant=currentFirebaseTenantId(),account=auth.currentUser,controller=new AbortController();
    setCheck('checking');
    if(!tenant||!account||account.isAnonymous||user?.isDemo){setCheck('unavailable');return;}
    (async()=>{try{
      const token=await account.getIdToken();
      const resp=await fetch('/api/commerce/providers',{headers:{Authorization:'Bearer '+token,'x-company-id':tenant},cache:'no-store',signal:controller.signal});
      const data=await resp.json();
      if(!controller.signal.aborted&&currentFirebaseTenantId()===tenant)setCheck(resp.ok&&Array.isArray(data.providers)&&data.providers.length===commerceProviders.length&&commerceProviders.every(p=>data.providers.some((s:any)=>s.id===p.id&&s.available===false&&s.connected===false))?'verified':'unavailable');
    }catch{if(!controller.signal.aborted)setCheck('unavailable');}})();
    return()=>controller.abort();
  },[user?.id,user?.companyId,refresh]);
  return <section className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h2 className="text-xl font-semibold text-white">Pagamentos presenciais, fiscal e recebíveis</h2><p className="text-xs text-slate-400">Integrações de parceiros em homologação. Nenhuma transação externa está habilitada.</p></div>
      <button onClick={()=>setRefresh(v=>v+1)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#1A2C47] text-sm text-white"><RefreshCw size={15}/> Verificar disponibilidade</button>
    </div>
    <p role="status" className="text-xs text-amber-300">{check==='verified'?'Backend confirmou: quatro integrações desativadas, aguardando homologação.':check==='checking'?'Consultando backend…':'Não foi possível verificar o backend. Recursos permanecem indisponíveis.'}</p>
    <div className="grid gap-4 lg:grid-cols-2">
      {commerceProviders.map(p=><article key={p.id} className="glass-card p-5 bg-[#0C1627] rounded-2xl border border-[#1A2C47]">
       <span className="text-[10px] text-amber-300 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-1 inline-flex gap-1 items-center"><LockKeyhole size={12}/> Não homologado</span>
       <h3 className="text-white text-lg font-semibold mt-3">{p.name}</h3><span className="text-xs text-cyan-400">{p.kind}</span><p className="text-slate-300 text-sm mt-3">{p.description}</p>
       <ul className="text-xs text-slate-400 mt-3 space-y-2">{p.requirements.map(r=><li key={r}>• {r}</li>)}</ul>
       <a href={p.official} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-cyan-300 mt-4">Documentação / portal oficial <ExternalLink size={14}/></a>
      </article>)}
    </div>
    <div className="rounded-xl bg-[#09111D] border border-[#1A2C47] p-4 text-xs text-slate-400">A contratação é externa. Não informe chave, senha, certificado ou cartão neste painel. O Bella continua registrando somente vendas em dinheiro confirmadas no PDV até validar os provedores. Nenhuma nota fiscal, liquidação, estorno ou antecipação é simulada.</div>
  </section>;
}
