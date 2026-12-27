import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BELLA_GA4,allowedEvent,createBellaAnalytics,sanitizedParams,publicRoute} from '../src/lib/analyticsCore';
import {readFileSync} from 'node:fs';
function fixture(){
 let path='/landing',host='bellapdvpro.vercel.app',protocol='https:',consent=false,installs=0,disabled=false;
 const calls:unknown[][]=[];
 const measure=createBellaAnalytics({hostname:()=>host,protocol:()=>protocol,path:()=>path,consent:()=>consent,tag:(...a)=>calls.push(a),install:()=>{installs++;},disable:n=>{disabled=n;}});
 return {measure,calls,setPath:(v:string)=>{path=v;},setHost:(v:string)=>{host=v;},setProtocol:(v:string)=>{protocol=v;},setConsent:(v:boolean)=>{consent=v;},installs:()=>installs,disabled:()=>disabled,views:()=>calls.filter(c=>c[0]==='event'&&c[1]==='page_view')};
}
test('basic consent: zero network/tag prior to acceptance; one manual page_view, official stream only',()=>{
 const f=fixture();
 f.measure.routeChanged();f.measure.event('sign_up');f.measure.pause();
 assert.equal(f.installs(),0);assert.deepEqual(f.calls,[]);
 f.setConsent(true);f.measure.resume();f.measure.routeChanged();f.measure.routeChanged();
 assert.equal(f.installs(),1);assert.equal(f.views().length,1);
 const config=f.calls.find(c=>c[0]==='config');assert.equal(config?.[1],BELLA_GA4);assert.equal((config?.[2] as any).send_page_view,false);
 assert.equal((f.views()[0][2] as any).page_location,'https://bellapdvpro.vercel.app/landing');
 assert.equal((f.views()[0][2] as any).send_to,BELLA_GA4);
 f.setPath('/demo');f.measure.routeChanged();f.measure.routeChanged();assert.equal(f.views().length,2);
 f.setConsent(false);f.measure.pause();f.measure.routeChanged();f.measure.event('generate_lead');assert.equal(f.views().length,2);
 assert.equal(f.disabled(),true);
 f.setConsent(true);f.measure.resume();assert.equal(f.views().length,2); // same route, no duplicate
 f.setPath('/finance');f.measure.routeChanged();f.measure.event('generate_lead');assert.equal(f.disabled(),true);
 f.setPath('/landing');f.measure.routeChanged();assert.equal(f.views().length,3);
 assert.equal(f.installs(),1);
 assert.equal(f.calls.filter(c=>c[0]==='event'&&c[1]==='generate_lead').length,0);
});
test('cross-host / insecure origins cannot activate Bella tracking',()=>{
 for(const host of ['adegapro.vercel.app','saas.atrstudio.com.br','bellapdvpro.vercel.app.invalid','bella-preview.vercel.app']){
  const f=fixture();f.setConsent(true);f.setHost(host);f.measure.resume();f.measure.event('sign_up');assert.equal(f.installs(),0);assert.deepEqual(f.calls,[]);
 }
 const f=fixture();f.setConsent(true);f.setProtocol('http:');f.measure.routeChanged();assert.equal(f.installs(),0);
});
test('page and event parameters never emit raw PII or identifiers',()=>{
 assert.equal(publicRoute('/finance'),null);
 assert.equal(publicRoute('/estabelecimento/synthetic-UID')?.path,'/perfil-publico');
 const f=fixture();f.setConsent(true);f.measure.resume();f.setPath('/estabelecimento/synthetic-UID');f.measure.routeChanged();
 f.measure.event('sign_up',{company:'Fixture Name',email:'fixture@example.invalid',uid:'secret',user_id:'synthetic-UID',source:'fixture@example.invalid',error_reason:'raw provider error',method:'email',trial_days:30});
 assert.equal(JSON.stringify(f.calls).includes('fixture@example.invalid'),false);
 assert.equal(JSON.stringify(f.calls).includes('synthetic-UID'),false);
 assert.equal(JSON.stringify(f.calls).includes('Fixture Name'),false);
 assert.equal(JSON.stringify(f.calls).includes('raw provider error'),false);
 assert.deepEqual(sanitizedParams({method:'email',source:'landing_hero',trial_days:30,unknown:'abc'}),{method:'email',source:'landing_hero',trial_days:30});
 const raw=readFileSync('index.html','utf8');assert.ok(!raw.includes('https://www.googletagmanager.com/gtag/js?id='));
 for(const path of ['src/services/analytics.ts','src/services/analyticsService.ts'])assert.equal(readFileSync(path,'utf8').includes('firebase/analytics'),false);
});

test('business events login/trial_started allowed; purchase/schedule not invented',()=>{assert.equal(allowedEvent('login'),true);assert.equal(allowedEvent('trial_started'),true);assert.equal(allowedEvent('purchase'),false);});
