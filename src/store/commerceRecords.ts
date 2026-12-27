// Private records only; no provider network calls, payment creation or fiscal emission.
import { collection,doc,onSnapshot,setDoc,runTransaction } from 'firebase/firestore';
import { useEffect,useState } from 'react';
import { currentFirebaseTenantId } from '../lib/firebaseTenant';
import { db } from '../lib/firebase';
import { useAuthStore } from './auth';
import { dateIsValid } from '../lib/commerceCore';
export type CommerceType='payable'|'quote'|'order'|'club'|'package';
export type CommerceRecord={id:string;type:CommerceType;title:string;amountCents:number;date:string;status:'draft'|'open'|'paid_manual'|'cancelled';details:string;createdAt:string};
type Draft=Pick<CommerceRecord,'type'|'title'|'amountCents'|'date'|'details'>;
export function validCommerceDraft(r:Draft){
 if(!['payable','quote','order','club','package'].includes(r.type)||!r.title.trim()||r.title.length>160||!Number.isSafeInteger(r.amountCents)||r.amountCents<1||r.amountCents>10000000000||!dateIsValid(r.date)||r.details.length>6000) throw Error('Registro inválido. Informe título, data, valor e detalhes válidos.');
 return r;
}
export async function createCommerceRecord(r:Draft){
 validCommerceDraft(r);
 const tenant=currentFirebaseTenantId();if(!tenant)throw Error('Empresa não confirmada.');
 const id=crypto.randomUUID();
 const data={type:r.type,title:r.title.trim(),amountCents:r.amountCents,date:r.date,details:r.details,status:r.type==='payable'?'open':'draft',createdAt:new Date().toISOString()};
 await setDoc(doc(db,'companies',tenant,'commerce_records',id),data);
 return id;
}
export async function changeCommerceRecord(id:string,next:'paid_manual'|'cancelled'){
 const tenant=currentFirebaseTenantId();if(!tenant)throw Error('Empresa não confirmada.');
 await runTransaction(db,async tx=>{
  const ref=doc(db,'companies',tenant,'commerce_records',id);const snap=await tx.get(ref);
  if(!snap.exists()||currentFirebaseTenantId()!==tenant)throw Error('Registro indisponível.');
  const r=snap.data();
  if(next==='paid_manual'&&(r.type!=='payable'||r.status!=='open'))throw Error('Apenas uma conta em aberto pode ser marcada manualmente.');
  if(next==='cancelled'&&!['open','draft'].includes(r.status))throw Error('Registro não pode ser cancelado.');
  tx.update(ref,{status:next});
 });
}
export function useCommerceRecords(){
 const user=useAuthStore(s=>s.user);
 const identity=user?.id+':'+user?.companyId;
 const [state,setState]=useState<{identity:string;status:'loading'|'ready'|'unavailable';records:CommerceRecord[]}>({identity:'',status:'loading',records:[]});
 useEffect(()=>{
  const tenant=currentFirebaseTenantId();
  if(!tenant||user?.isDemo){setState({identity,status:'unavailable',records:[]});return;}
  let active=true;
  setState({identity,status:'loading',records:[]});
  const unsubscribe=onSnapshot(collection(db,'companies',tenant,'commerce_records'),{includeMetadataChanges:true},snapshot=>{
    if(!active||currentFirebaseTenantId()!==tenant)return;
    // Do not interpret an offline/cached empty list as a confirmed zero.
    if(snapshot.metadata.fromCache||snapshot.metadata.hasPendingWrites){setState({identity,status:'loading',records:[]});return;}
    setState({identity,status:'ready',records:snapshot.docs.map(d=>({...d.data(),id:d.id} as CommerceRecord)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))});
  },()=>{if(active&&currentFirebaseTenantId()===tenant)setState({identity,status:'unavailable',records:[]});});
  return()=>{active=false;unsubscribe();};
 },[identity,user?.isDemo]);
 return state.identity===identity?state:{identity,status:'loading' as const,records:[]};
}
