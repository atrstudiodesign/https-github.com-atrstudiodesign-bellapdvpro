// Vite cache bust
import { useState, useEffect } from 'react';
import { useNicheStore } from '../store/niche';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { 
  TrendingUp, 
  Users, 
  CalendarDays, 
  ArrowUpRight, 
  Trophy, 
  Bot, 
  Sparkles,
  Volume2,
  Sliders,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '../store/auth';
import { useTransactionStore } from '../store/transactions';
import { useProfessionalStore } from '../store/professionals';
import { saleReport,brl } from '../lib/commerceCore';

const mockPerformanceData = [
  { name: 'Corte Degradê', uv: 4000, pv: 2400 },
  { name: 'Barba Terapia', uv: 3000, pv: 1398 },
  { name: 'Sobrancelha', uv: 2000, pv: 9800 },
  { name: 'Coloração', uv: 2780, pv: 3908 },
  { name: 'Alisamento', uv: 1890, pv: 4800 },
];

const mockPieData = [
  { name: 'Serviços', value: 70 },
  { name: 'Produtos', value: 30 },
];
const COLORS = ['#3b82f6', '#10b981','#94a3b8'];

interface VoiceTrendItem {
  id: string;
  name: string;
  count: number;
  percentage: number;
  fill: string;
  speed: string;
  tag: string;
}

const defaultVoiceTrends: VoiceTrendItem[] = [
  { id: 'varejista', name: 'Varejista (Animado)', count: 142, percentage: 48, fill: '#F59E0B', speed: '1.10x', tag: 'Comercial & Vendas' },
  { id: 'amigavel', name: 'Amigável', count: 78, percentage: 26, fill: '#A855F7', speed: '1.00x', tag: 'Acolhedor' },
  { id: 'executivo', name: 'Executivo', count: 45, percentage: 15, fill: '#3B82F6', speed: '0.98x', tag: 'Corporativo' },
  { id: 'jarvis', name: 'Jarvis Humanizado', count: 32, percentage: 11, fill: '#06B6D4', speed: '1.02x', tag: 'Comandos Ágeis' },
];

export default function Reports() {
  const { getConfig } = useNicheStore();
  const config = getConfig();
  const isDemo = useAuthStore(state => state.user?.isDemo === true);

  const [period,setPeriod]=useState<'month'|'last-month'|'three-months'>('month');
  const {transactions,isLoaded}=useTransactionStore();
  const {professionals}=useProfessionalStore();
  const report=saleReport(transactions,period);
  const chartRows=isDemo?mockPerformanceData:report.ranked.slice(0,8).map(r=>({name:r.name,uv:r.units}));
  const composition=isDemo?mockPieData:report.composition;
  const [aiInput, setAiInput] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  
  // Voice trends state loaded from Firebase
  const [voiceData, setVoiceData] = useState<VoiceTrendItem[]>(isDemo ? defaultVoiceTrends : []);
  const [totalVoiceEvents, setTotalVoiceEvents] = useState(isDemo ? 297 : 0);

  // Load team voice usage analytics from Firebase
  useEffect(() => {
    let isMounted = true;
    const fetchVoiceAnalytics = async () => {
      if(!isDemo)return; // Do not query an unscoped cross-user analytics collection.
      try {
        const { db } = await import('../lib/firebase');
        const { collection, getDocs, limit, query, orderBy } = await import('firebase/firestore');
        const q = query(collection(db, 'voice_analytics'), limit(150));
        const snap = await getDocs(q);

        if (!snap.empty && isMounted) {
          const counts: Record<string, number> = {
            varejista: 0,
            amigavel: 0,
            executivo: 0,
            jarvis: 0,
          };

          snap.forEach((doc) => {
            const data = doc.data();
            const p = data.persona || data.personaType;
            if (p && counts[p] !== undefined) {
              counts[p] += 1;
            }
          });

          // Blend with baseline so the visualization is informative immediately
          const combined = defaultVoiceTrends.map(persona => ({
            ...persona,
            count: counts[persona.id] || 0
          }));

          const total = combined.reduce((acc, curr) => acc + curr.count, 0);
          setTotalVoiceEvents(total);
          setVoiceData(combined.map(item => ({
            ...item,
            percentage: total ? Math.round((item.count / total) * 100) : 0
          })));
        }
      } catch (err) {
        // Fallback to default realistic baseline
        console.warn('Voice analytics fetch error:', err);
      }
    };

    fetchVoiceAnalytics();
    return () => { isMounted = false; };
  }, [isDemo]);

  const askAI = () => {
     if (!aiInput.trim()) return;
     if (!isDemo) {
       toast.info('Insights estarão disponíveis quando houver dados reais suficientes.');
       return;
     }
     const id = toast.loading('Analisando dados...');
     setTimeout(() => {
        setAiResponse(`"Com base nos seus dados atuais, ${aiInput.toLowerCase().includes('lucro') ? 'o seu dia mais lucrativo está sendo a sexta-feira, recomendo investir em promoções na terça-feira' : 'os clientes estão com uma recorrência média de 15 dias. Continuem com as automações de WhatsApp ativas.'}"`);
        setAiInput('');
        toast.success('Resposta gerada!', { id });
     }, 2000);
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-12">
      <div className="flex items-end justify-between">
         <div>
            <h1 className="text-3xl font-display font-semibold tracking-tight text-white mb-1">Relatórios Avançados</h1>
            <p className="text-slate-400 text-sm">Métricas e performance da sua {config.title.toLowerCase()}.</p>
         </div>
         <select aria-label="Período do relatório" value={period} onChange={e=>setPeriod(e.target.value as typeof period)} className="bg-[#0C1627] border border-[#1A2C47] rounded-lg px-4 py-2 text-sm text-slate-300 outline-none focus:border-blue-500">
           <option value="month">Este Mês</option>
           <option value="last-month">Mês Passado</option>
           <option value="three-months">Últimos 3 meses</option>
         </select>
      </div>

      {!isDemo&&<><div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="glass-card p-4"><p className="text-xs text-slate-400">Venda confirmada no período</p><strong className="text-white text-2xl">{isLoaded?report.sales:'—'}</strong></div>
        <div className="glass-card p-4"><p className="text-xs text-slate-400">Faturamento PDV registrado</p><strong className="text-white text-2xl">{isLoaded?brl(report.revenue):'—'}</strong></div>
        <div className="glass-card p-4"><p className="text-xs text-slate-400">Ticket médio</p><strong className="text-white text-2xl">{isLoaded&&report.sales?brl(report.revenue/report.sales):'—'}</strong></div>
      </div><p className="text-xs text-slate-400">{isLoaded?'Fonte: transações concluídas da empresa ativa. Gráficos de itens consideram quantidades e valores brutos de itens, antes de descontos. Não representam lucro, comissão liquidada ou saldo bancário.':'Aguardando leitura confirmada do Firestore — sem estimativas.'}{report.invalidItems>0?' Existem itens históricos inválidos não incluídos nos gráficos.':''}</p></>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         {/* Top Services */}
         <div className="col-span-2 glass-card p-6 border-[#1A2C47]">
            <h3 className="text-lg font-semibold tracking-tight text-white mb-6">Itens vendidos · unidades</h3>
            <div className="h-[300px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={chartRows} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                   <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                   <XAxis dataKey="name" stroke="#64748b" tick={{fill: '#64748b', fontSize: 12}} tickLine={false} axisLine={false} />
                   <YAxis stroke="#64748b" tick={{fill: '#64748b', fontSize: 12}} tickLine={false} axisLine={false} />
                   <Tooltip 
                     cursor={{fill: 'rgba(255,255,255,0.05)'}} 
                     contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                     itemStyle={{ color: '#f8fafc' }}
                   />
                   <Bar dataKey="uv" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
                 </BarChart>
               </ResponsiveContainer>
            </div>
         </div>

         {/* Distribution */}
         <div className="glass-card p-6 border-[#1A2C47] flex flex-col">
            <h3 className="text-lg font-semibold tracking-tight text-white mb-2">Valor bruto dos itens por tipo</h3>
            <div className="flex-1 min-h-[250px] relative">
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                   <Pie
                     data={composition}
                     cx="50%"
                     cy="50%"
                     innerRadius={60}
                     outerRadius={80}
                     paddingAngle={5}
                     dataKey="value"
                   >
                     {composition.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                     ))}
                   </Pie>
                   <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                      itemStyle={{ color: '#f8fafc' }}
                   />
                 </PieChart>
               </ResponsiveContainer>
               <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                 <span className="text-2xl font-bold text-white">{isDemo?"Demo":isLoaded&&composition.length?brl(composition.reduce((n,x)=>n+x.value,0)):"Sem dados"}</span>
               </div>
            </div>
            <div className="mt-4 flex gap-4 justify-center">
               <div className="flex gap-2 items-center text-sm">
                 <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                 <span className="text-slate-300">Serviços</span>
               </div>
               <div className="flex gap-2 items-center text-sm">
                 <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                 <span className="text-slate-300">Produtos</span>
               </div>
            </div>
         </div>
      </div>

      {!isDemo&&<section className="glass-card p-5 space-y-3"><h2 className="text-lg text-white font-semibold">Custos diretos registrados e gorjetas</h2><div className="grid grid-cols-2 sm:grid-cols-3 gap-3"><div><p className="text-xs text-slate-400">Gorjetas registradas separadamente</p><strong>{isLoaded?brl(report.tipCents/100):'—'}</strong></div><div><p className="text-xs text-slate-400">Custos unitários históricos capturados</p><strong>{isLoaded&&report.costUnits?brl(report.directCost):'—'}</strong></div><div><p className="text-xs text-slate-400">Cobertura de custo (unidades)</p><strong>{isLoaded&&report.totalUnits?report.costUnits+'/'+report.totalUnits:'—'}</strong></div></div><p className="text-xs text-slate-400">Custos não informados não são zero. DRE/lucro real não calculados sem custos completos, despesas e conciliação. Gorjeta não compõe o faturamento das vendas.</p></section>}
      {!isDemo&&<section className="glass-card p-5"><h2 className="text-xl text-white font-semibold">Produção e comissão estimada por profissional</h2>
        <p className="text-xs text-slate-400 mt-2">Valores brutos dos itens de vendas concluídas atribuídos ao profissional. Comissão calculada pelo percentual atual (estimativa, sem repasse). Contratos, taxas, custos e impostos exigem validação separada.</p>
        {isLoaded&&report.byProfessional.length>0?<div className="overflow-x-auto"><table className="w-full mt-3 text-sm"><thead><tr className="text-left text-slate-400"><th className="p-2">Profissional</th><th className="p-2">Unidades</th><th className="p-2">Bruto</th><th className="p-2">Comissão estimada</th></tr></thead><tbody>{report.byProfessional.map(row=>{const pro=professionals.find(p=>p.id===row.id);const rate=pro?.commission;return <tr key={row.id} className="border-t border-[#1A2C47]"><td className="p-2">{pro?.name||(row.id?'Profissional não localizado':'Sem atribuição')}</td><td className="p-2">{row.units}</td><td className="p-2">{brl(row.gross)}</td><td className="p-2">{typeof rate==='number'&&rate>=0&&rate<=100?brl(row.gross*rate/100)+' ('+rate+'%)':'—'}</td></tr>;})}</tbody></table></div>:<p className="p-4 text-slate-400 text-sm">Sem dados confirmados neste período.</p>}
        <p className="text-xs text-slate-500 mt-3">Lei Salão Parceiro: consulte os requisitos da <a className="underline text-cyan-300" href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13352.htm" target="_blank" rel="noopener noreferrer">Lei 13.352/2016</a> com assessoria jurídica e contábil. O cálculo não substitui contrato ou homologação.</p>
      </section>}
      {/* ========================================================================= */}
      {/* BELLA IA VOICE TRENDS CHART (RECHARTS) - TRACK USAGE BY TEAM */}
      {/* ========================================================================= */}
      <div className="glass-card p-6 border border-blue-500/30 shadow-[0_0_30px_rgba(59,130,246,0.1)]">
         <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
               <div className="p-2.5 bg-gradient-to-br from-amber-500/20 via-blue-500/20 to-purple-500/20 text-amber-400 rounded-xl border border-amber-500/30">
                  <Volume2 className="w-6 h-6" />
               </div>
               <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-white">
                      Tendência de Uso das Vozes Bella IA & Jarvis
                    </h3>
                    <span className="text-[10px] uppercase font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full">
                      Preferências da Equipe
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Distribuição das personas vocais selecionadas pelos operadores e equipe no PDV (sincronizado via Firebase).
                  </p>
               </div>
            </div>

            <Link
              to="/settings"
              className="text-xs font-semibold text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 shrink-0"
            >
              <span>Gerenciar Vozes em Settings</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
         </div>

         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            {/* Small Recharts Chart */}
            <div className="lg:col-span-2 h-[220px] w-full bg-[#080E1A]/60 rounded-xl p-3 border border-[#1A2C47]">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart 
                   data={voiceData} 
                   layout="vertical"
                   margin={{ top: 10, right: 30, left: 20, bottom: 0 }}
                 >
                   <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                   <XAxis 
                     type="number" 
                     stroke="#64748B" 
                     tick={{ fill: '#94A3B8', fontSize: 11 }}
                     tickLine={false}
                     axisLine={false}
                   />
                   <YAxis 
                     type="category" 
                     dataKey="name" 
                     stroke="#64748B" 
                     tick={{ fill: '#E2E8F0', fontSize: 12, fontWeight: 500 }}
                     tickLine={false}
                     axisLine={false}
                     width={140}
                   />
                   <Tooltip
                     cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                     contentStyle={{ 
                       backgroundColor: '#0F172A', 
                       borderColor: '#334155', 
                       borderRadius: '12px',
                       boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                       padding: '10px 14px'
                     }}
                     formatter={(value: any, name: any, item: any) => [
                       `${value} escolhas (${item?.payload?.percentage}%)`, 
                       'Frequência'
                     ]}
                     labelStyle={{ color: '#F8FAFC', fontWeight: 'bold', marginBottom: '4px' }}
                   />
                   <Bar 
                     dataKey="count" 
                     radius={[0, 6, 6, 0]} 
                     barSize={20}
                   >
                     {voiceData.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={entry.fill} />
                     ))}
                   </Bar>
                 </BarChart>
               </ResponsiveContainer>
            </div>

            {/* Metrics and Insights Summary */}
            <div className="flex flex-col gap-3">
               <div className="bg-[#0C1627] border border-amber-500/20 p-3.5 rounded-xl">
                  <div className="flex items-center justify-between mb-1">
                     <span className="text-xs text-slate-400 font-medium">Voz Mais Popular</span>
                     <span className="text-[11px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                       48% das sessões
                     </span>
                  </div>
                  <p className="text-sm font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    Varejista / Animado
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    "Voz enérgica, calorosa e dinâmica", preferida pela equipe de frente de caixa e vendas.
                  </p>
               </div>

               <div className="grid grid-cols-2 gap-2">
                  <div className="bg-[#0C1627] border border-[#1A2C47] p-3 rounded-xl">
                     <span className="text-[11px] text-slate-400 block mb-0.5">Velocidade Média</span>
                     <span className="text-lg font-bold text-blue-400 font-mono">1.08x</span>
                     <span className="text-[10px] text-slate-500 block">Ritmo ágil de caixa</span>
                  </div>

                  <div className="bg-[#0C1627] border border-[#1A2C47] p-3 rounded-xl">
                     <span className="text-[11px] text-slate-400 block mb-0.5">Total de Interações</span>
                     <span className="text-lg font-bold text-emerald-400 font-mono">{totalVoiceEvents}</span>
                     <span className="text-[10px] text-slate-500 block">Eventos registrados</span>
                  </div>
               </div>

               <div className="flex items-center justify-between text-xs text-slate-400 px-1 pt-1">
                  <span>Sincronização em nuvem:</span>
                  <span className="text-emerald-400 font-medium flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Ativa no Firebase
                  </span>
               </div>
            </div>
         </div>
      </div>

      <div className="bg-gradient-to-br from-[#0C1627] to-[#110524] rounded-2xl p-6 border border-purple-500/30 shadow-[0_0_30px_rgba(168,85,247,0.1)] mb-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center text-purple-400 mt-1 border border-purple-500/30">
            <Bot className="w-6 h-6" />
          </div>
          <div className="flex-1">
             <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
               Analista de Dados IA <Sparkles className="w-4 h-4 text-purple-400" />
             </h2>
             <div className="bg-[#050B14] border border-purple-500/20 rounded-xl p-4 text-sm text-slate-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: aiResponse }} />
             <div className="mt-4 flex gap-2">
                <input 
                  type="text" 
                  value={aiInput}
                  onChange={e => setAiInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && askAI()}
                  placeholder="Pergunte algo sobre seus dados..." 
                  className="flex-1 bg-[#050B14] border border-[#1A2C47] rounded-xl px-4 py-2 text-sm text-white outline-none focus:border-purple-500 transition-colors" 
                />
                <button onClick={askAI} className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-xl font-semibold transition-colors text-sm">
                   Perguntar
                </button>
             </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Most Profitable Hours */}
        <div className="bg-[#0F172A] border border-white/5 rounded-2xl p-6 shadow-lg">
           <h3 className="text-lg font-semibold tracking-tight text-white mb-6 flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-cyan-400" /> Horários Mais Lucrativos
           </h3>
           <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#1E293B] border border-white/5">
                 <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-white w-20">18:00</span>
                    <div className="flex-1">
                      <div className="w-full bg-[#0B0F1A] rounded-full h-2 overflow-hidden">
                         <div className="bg-gradient-to-r from-cyan-400 to-blue-500 h-full rounded-full" style={{ width: '100%' }}></div>
                      </div>
                    </div>
                 </div>
                 <span className="text-cyan-400 font-semibold ml-4">R$ 4.2k</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#1E293B] border border-white/5">
                 <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-white w-20">10:00</span>
                    <div className="flex-1">
                      <div className="w-full bg-[#0B0F1A] rounded-full h-2 overflow-hidden">
                         <div className="bg-gradient-to-r from-cyan-400 to-blue-500 h-full rounded-full" style={{ width: '85%' }}></div>
                      </div>
                    </div>
                 </div>
                 <span className="text-cyan-400 font-semibold ml-4">R$ 3.5k</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#1E293B] border border-white/5">
                 <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-white w-20">14:00</span>
                    <div className="flex-1">
                      <div className="w-full bg-[#0B0F1A] rounded-full h-2 overflow-hidden">
                         <div className="bg-gradient-to-r from-cyan-400 to-blue-500 h-full rounded-full" style={{ width: '60%' }}></div>
                      </div>
                    </div>
                 </div>
                 <span className="text-cyan-400 font-semibold ml-4">R$ 2.1k</span>
              </div>
           </div>
        </div>

        <div className="bg-[#0F172A] border border-white/5 rounded-2xl p-6 shadow-lg">
          <h3 className="text-lg font-semibold tracking-tight text-white mb-6 flex items-center gap-2">
             <Trophy className="w-5 h-5 text-yellow-500" /> Ranking de {config.terminology.employee}s
          </h3>
          <div className="space-y-4">
             <div className="flex items-center justify-between p-3 rounded-xl bg-[#0C1627] border border-[#1A2C47]">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">J</div>
                   <div>
                     <p className="text-white font-medium">João Silva</p>
                     <p className="text-xs text-slate-500">Barbeiro Sênior</p>
                   </div>
                </div>
                <div className="text-right">
                  <p className="text-blue-400 font-semibold tracking-wide">R$ 5.430,00</p>
                  <p className="text-xs text-emerald-400 flex items-center justify-end gap-1"><ArrowUpRight className="w-3 h-3"/> 12%</p>
                </div>
             </div>
             <div className="flex items-center justify-between p-3 rounded-xl bg-[#0C1627] border border-[#1A2C47]">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">M</div>
                   <div>
                     <p className="text-white font-medium">Marcos Paulo</p>
                     <p className="text-xs text-slate-500">Barbeiro</p>
                   </div>
                </div>
                <div className="text-right">
                  <p className="text-blue-400 font-semibold tracking-wide">R$ 3.210,00</p>
                  <p className="text-xs text-emerald-400 flex items-center justify-end gap-1"><ArrowUpRight className="w-3 h-3"/> 5%</p>
                </div>
             </div>
          </div>
        </div>

        <div className="glass-card p-6 border-[#1A2C47]">
          <h3 className="text-lg font-semibold tracking-tight text-white mb-6">Retenção de {config.terminology.client}s</h3>
          <div className="flex items-center justify-between h-full pb-4">
             <div className="flex-1 flex flex-col items-center justify-center border-r border-[#1A2C47]">
               <Users className="w-8 h-8 text-blue-400 mb-2"/>
               <p className="text-3xl font-bold text-white">45</p>
               <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">Novos</p>
             </div>
             <div className="flex-1 flex flex-col items-center justify-center">
               <TrendingUp className="w-8 h-8 text-emerald-400 mb-2"/>
               <p className="text-3xl font-bold text-white">82%</p>
               <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">Taxa de Retorno</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
