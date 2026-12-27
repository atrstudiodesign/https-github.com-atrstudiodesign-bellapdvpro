import {useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {publicRoute,BELLA_ANALYTICS_HOST} from '../lib/analyticsCore';
import {getAnalyticsChoice,setAnalyticsChoice,trackBellaRoute} from '../services/bellaMeasurement';

export function AnalyticsConsent(){
 const {pathname}=useLocation();
 const [choice,setChoice]=useState(getAnalyticsChoice);
 const [open,setOpen]=useState(false);
 const eligible=typeof window!=='undefined'&&window.location.hostname===BELLA_ANALYTICS_HOST&&window.location.protocol==='https:';
 const publicPage=Boolean(publicRoute(pathname));
 useEffect(()=>{trackBellaRoute();},[pathname,choice]);
 useEffect(()=>{
   const storage=(e:StorageEvent)=>{if(e.key==='bella_analytics_consent'){const next=e.newValue==='yes'?'yes':'no';setAnalyticsChoice(next);setChoice(next);}};
   window.addEventListener('storage',storage);return()=>window.removeEventListener('storage',storage);
 },[]);
 if(!eligible||!publicPage)return null;
 const decide=(allow:boolean)=>{const c=allow?'yes':'no';setAnalyticsChoice(c);setChoice(c);setOpen(false);};
 return <>{choice===null||open?<section aria-label="Preferências de cookies" role="dialog" className="fixed bottom-4 left-4 right-4 z-[9999] mx-auto max-w-xl rounded-2xl border border-cyan-500/30 bg-slate-950 p-5 text-white shadow-2xl">
  <p className="font-semibold">Cookies e métricas de uso</p><p className="mt-2 text-sm text-slate-300">Podemos medir visitas e cliques para melhorar o Bella PDV Pro? O funcionamento do sistema não depende de sua autorização. Não ativamos publicidade nem enviamos seus dados de cadastro.</p>
  <div className="mt-4 flex gap-3"><button type="button" onClick={()=>decide(true)} className="rounded-lg bg-cyan-400 px-4 py-2 font-semibold text-slate-950">Aceitar</button><button type="button" onClick={()=>decide(false)} className="rounded-lg border border-white/25 px-4 py-2">Recusar</button></div>
 </section>:<button type="button" onClick={()=>setOpen(true)} aria-label="Rever preferências de cookies" className="fixed bottom-2 left-2 z-50 rounded bg-slate-950/90 text-slate-300 border border-slate-700 px-2 py-1 text-xs">Privacidade</button>}</>;
}
