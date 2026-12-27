import { useState } from 'react';
import { toast } from 'sonner';
import { useCatalogStore } from '../../store/catalog';
import { useAppointmentStore } from '../../store/appointments';
import { brl,localDay } from '../../lib/commerceCore';

export default function AttendantDraft(){
 const {items,isLoaded}=useCatalogStore();
 const appointments=useAppointmentStore(s=>s.appointments);
 const [service,setService]=useState(''),[date,setDate]=useState(localDay());
 const selected=items.find(i=>i.id===service&&i.type==='service');
 const occupied=appointments.filter(a=>a.date===date&&['pending','confirmed','completed'].includes(a.status)).map(a=>a.time).filter(Boolean).sort();
 const draft=selected?'Olá! O serviço '+selected.name+' custa '+brl(selected.price)+'. A disponibilidade do dia '+date.split('-').reverse().join('/')+' será confirmada pela nossa equipe. Qual horário você prefere?':'';
 return <section className="rounded-xl bg-[#0C1627] border border-[#1A2C47] p-4 space-y-3">
  <h2 className="font-semibold text-white">Atendente Bella · respostas assistidas</h2><p className="text-xs text-slate-400">Rascunhos baseados no catálogo da empresa ativa. WhatsApp automático e confirmação de reserva continuam bloqueados até homologação do provedor e agenda pública.</p>
  <div className="grid gap-2 sm:grid-cols-2"><label className="text-xs text-slate-400">Serviço<select value={service} onChange={e=>setService(e.target.value)} className="block w-full bg-[#09111D] rounded p-2 text-white"><option value="">{isLoaded?'Escolher serviço':'Aguardando catálogo'}</option>{items.filter(i=>i.type==='service').map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></label><label className="text-xs text-slate-400">Data solicitada<input type="date" value={date} onChange={e=>setDate(e.target.value)} className="block w-full bg-[#09111D] rounded p-2 text-white"/></label></div>
  <p className="text-xs text-slate-400">Horários de atendimentos lançados: {occupied.length?Array.from(new Set(occupied)).join(', '):'Nenhum carregado para a data'}. Isso não comprova horários livres (jornada e duração devem ser verificadas).</p>
  <textarea readOnly value={draft} className="w-full rounded p-2 text-sm bg-[#09111D] text-white" rows={3} aria-label="Rascunho de atendimento"/>
  <button disabled={!draft} onClick={async()=>{try{await navigator.clipboard.writeText(draft);toast.success('Texto copiado para revisão e envio manual.');}catch{toast.error('Não foi possível copiar.');}}} className="rounded px-3 py-2 text-sm bg-cyan-700 text-white disabled:opacity-40">Copiar rascunho</button>
 </section>;
}
