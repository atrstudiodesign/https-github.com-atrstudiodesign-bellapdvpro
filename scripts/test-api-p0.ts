import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPrivateKey, sign } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import http from 'node:http';

test('API runtime: anonymous users rejected; Asaas is fail-closed for verified tenants', async () => {
  process.env.VERCEL = '1';
  process.env.FIREBASE_PROJECT_ID = 'demo-bella-p0';
  process.env.ASAAS_API_KEY = 'synthetic-test-only-never-send';
  const directory = await mkdtemp(join(tmpdir(), 'bella-api-test-'));
  const originalFetch = globalThis.fetch;
  let server: http.Server | undefined;
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-keyout', join(directory, 'key.pem'), '-out', join(directory, 'cert.pem'), '-days', '1', '-nodes', '-subj', '/CN=BellaFakeTest'], {stdio: 'ignore'});
    const key = createPrivateKey(await readFile(join(directory, 'key.pem')));
    const cert = await readFile(join(directory, 'cert.pem'), 'utf8');
    const encode = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url');
    const jwt = (claims: object) => {
      const now = Math.floor(Date.now()/1000);
      const unsigned = encode({alg:'RS256',kid:'synthetic'})+'.'+encode({aud:'demo-bella-p0',iss:'https://securetoken.google.com/demo-bella-p0',sub:'test-user',iat:now-1,auth_time:now-1,exp:now+300,firebase:{sign_in_provider:'password'},...claims});
      return unsigned+'.'+sign('RSA-SHA256', Buffer.from(unsigned), key).toString('base64url');
    };
    let outboundCalls=0;
    globalThis.fetch = async (...args: Parameters<typeof fetch>) => {
      const target=String(args[0]);
      if (target.startsWith('http://127.0.0.1:')) return originalFetch(...args);
      if (target === 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com') return new Response(JSON.stringify({synthetic:cert}),{status:200,headers:{'content-type':'application/json','cache-control':'max-age=300'}});
      outboundCalls++;
      throw new Error('External requests forbidden in test');
    };
    const { app } = await import('../api/index.ts');
    server = http.createServer(app);
    await new Promise<void>(resolve=>server!.listen(0,'127.0.0.1',resolve));
    const port = (server.address() as {port:number}).port;
    const req = (path:string, method='GET', authorization?:string, tenant?:string,payload?:object) => fetch('http://127.0.0.1:'+port+path,{method,headers:{...(authorization?{Authorization:'Bearer '+authorization}:{}),...(tenant?{'x-company-id':tenant}:{}),...(method==='POST'?{'content-type':'application/json'}:{})},...(method==='POST'?{body:JSON.stringify(payload ?? {path:'/payments',method:'POST'})}:{})});
    for (const path of ['/api/auth/me','/api/dashboard/stats','/api/asaas/status']) assert.equal((await req(path)).status,401,path);
    for (const path of ['/api/asaas/validate','/api/asaas/proxy']) {
      assert.equal((await req(path,'POST')).status,401,path);
      assert.equal((await req(path,'POST','invalid')).status,401,path);
      assert.equal((await req(path,'POST',jwt({firebase:{sign_in_provider:'anonymous'}}))).status,401,path);
      assert.equal((await req(path,'POST',jwt({companyId:'tenant-a'}),'tenant-b')).status,403,path);
      const response=await req(path,'POST',jwt({companyId:'tenant-a'}),'tenant-a');
      assert.equal(response.status,503,path);
      assert.equal((await response.json()).code,'ASAAS_TENANT_INTEGRATION_DISABLED');
    }
    assert.equal((await req('/api/public/trial-readiness')).status,503);
    assert.equal((await req('/api/trial/provision','POST')).status,401);
    assert.equal((await req('/api/trial/provision','POST',jwt({companyId:'tenant-a'}),'tenant-b')).status,403);
    assert.equal((await req('/api/trial/provision','POST',jwt({companyId:'test-user'}),'test-user')).status,503);
    const status = await req('/api/asaas/status','GET',jwt({companyId:'tenant-a'}),'tenant-a');
    assert.equal(status.status,200);
    assert.equal((await status.json()).configured,false);
    assert.equal((await req('/api/public/reviews')).status,503);
    const wa='/api/integrations/whatsapp';
    assert.equal((await req(wa+'/session/status')).status,401);
    assert.equal((await req(wa+'/session/status','GET',jwt({companyId:'tenant-a'}),'tenant-b')).status,403);
    const waStatus=await req(wa+'/session/status','GET',jwt({companyId:'tenant-a'}),'tenant-a');
    assert.equal(waStatus.status,200);
    assert.deepEqual(await waStatus.json(),{status:'DISCONNECTED',available:false,reason:'WHATSAPP_TENANT_PROVIDER_DISABLED'});
    const waLogs=await req(wa+'/logs','GET',jwt({companyId:'tenant-a'}),'tenant-a');
    assert.deepEqual(await waLogs.json(),{logs:[],available:false});
    for(const route of ['/session/start','/session/confirm','/session/disconnect','/send','/test','/arbitrary-path']){
      assert.equal((await req(wa+route,'POST')).status,401);
      assert.equal((await req(wa+route,'POST',jwt({companyId:'tenant-a'}),'tenant-b')).status,403);
      const result=await req(wa+route,'POST',jwt({companyId:'tenant-a'}),'tenant-a',{evolutionUrl:'https://example.invalid/private',evolutionKey:'synthetic-only'});
      assert.equal(result.status,503,route);
      assert.equal((await result.json()).code,'WHATSAPP_TENANT_PROVIDER_DISABLED');
    }
    const commerce='/api/commerce';
    assert.equal((await req(commerce+'/providers')).status,401);
    assert.equal((await req(commerce+'/providers','GET',jwt({companyId:'tenant-a'}),'tenant-b')).status,403);
    const partners=await req(commerce+'/providers','GET',jwt({companyId:'tenant-a'}),'tenant-a');
    assert.equal(partners.status,200);
    const partnerData=await partners.json();
    assert.equal(partnerData.providers.length,4);
    assert.ok(partnerData.providers.every((p:any)=>p.connected===false&&p.available===false));
    for(const route of ['/stone/sale','/tefway/pay','/tecnosign/certificate','/yzy/advance','/fiscal/emit']) {
      assert.equal((await req(commerce+route,'POST')).status,401);
      assert.equal((await req(commerce+route,'POST',jwt({companyId:'tenant-a'}),'tenant-b')).status,403);
      const refused=await req(commerce+route,'POST',jwt({companyId:'tenant-a'}),'tenant-a',{endpoint:'https://example.invalid/',token:'fixture'});
      assert.equal(refused.status,503);
      assert.equal((await refused.json()).code,'PARTNER_HOMOLOGATION_REQUIRED');
    }
    assert.equal(outboundCalls,0);
  } finally {
    globalThis.fetch = originalFetch;
    if(server) await new Promise<void>(resolve=>server!.close(()=>resolve()));
    await rm(directory,{recursive:true,force:true});
  }
});

test('trial writes are server-selected, atomic create-only, fixed at 30 days', async()=>{
  const {buildTrialCommit,provisionTrial,trialProvisionReady,safeTrialError}=await import('../server/bellaTrial.ts');
  const now=Date.now();
  const identity={uid:'synthetic-owner',companyId:'synthetic-owner',email:'fixture@example.invalid',provider:'password',authTime:Math.floor(now/1000)-1};
  const body={companyName:'Synthetic fixture only',niche:'barbershop'};
  const plan=buildTrialCommit('demo-bella-p0',identity,body,now);
  assert.equal(Date.parse(plan.expiresAt)-now,30*24*60*60*1000);
  assert.equal(plan.writes.length,4);
  for(const write of plan.writes){assert.equal(write.currentDocument.exists,false);assert.ok(write.update.name.endsWith('/synthetic-owner'));}
  const license=plan.writes.find(w=>w.update.name.includes('/company_licenses/'))!;
  assert.deepEqual(license.update.fields.expireDate,{stringValue:plan.expiresAt});
  assert.deepEqual(license.update.fields.plan,{stringValue:'Bronze'});
  for(const invalid of [{...identity,companyId:'other-owner'},{...identity,admin:true},{...identity,provider:'anonymous'},{...identity,authTime:0}])assert.throws(()=>buildTrialCommit('demo-bella-p0',invalid,body,now));
  assert.throws(()=>buildTrialCommit('demo-bella-p0',identity,{...body,expireDate:'2099-01-01'},now));
  assert.throws(()=>buildTrialCommit('demo-bella-p0',identity,{...body,role:'admin'},now));
  assert.throws(()=>buildTrialCommit('demo-bella-p0',identity,{...body,companyId:'other-owner'},now));
  assert.equal(trialProvisionReady('demo-bella-p0'),false);
  const directory=await mkdtemp(join(tmpdir(),'bella-trial-test-'));
  try{
    execFileSync('openssl',['genrsa','-out',join(directory,'key.pem'),'2048'],{stdio:'ignore'});
    process.env.BELLA_FIREBASE_SERVICE_ACCOUNT_JSON=JSON.stringify({project_id:'demo-bella-p0',client_email:'fixture@demo-bella-p0.iam.gserviceaccount.com',private_key:await readFile(join(directory,'key.pem'),'utf8')});
    process.env.BELLA_TRIAL_PROVISION_ENABLED='true';
    assert.equal(trialProvisionReady('different-project'),false);
    assert.equal(trialProvisionReady('demo-bella-p0'),true);
    const calls:string[]=[];
    const fakeFetch=(async(url,options)=>{
      calls.push(String(url));
      if(String(url)==='https://oauth2.googleapis.com/token')return new Response(JSON.stringify({access_token:'test-only'}));
      assert.equal(String(url),'https://firestore.googleapis.com/v1/projects/demo-bella-p0/databases/(default)/documents:commit');
      const payload=JSON.parse(String(options?.body));assert.equal(payload.writes.length,4);
      assert.ok(payload.writes.every((w:any)=>w.currentDocument.exists===false));
      return new Response('{}',{status:200});
    }) as typeof fetch;
    assert.equal((await provisionTrial('demo-bella-p0',identity,body,fakeFetch)).created,true);
    assert.equal(calls.length,2);
    const conflict=(async(url)=>String(url)==='https://oauth2.googleapis.com/token'?new Response(JSON.stringify({access_token:'test-only'})):new Response(JSON.stringify({error:{status:'FAILED_PRECONDITION'}}),{status:400})) as typeof fetch;
    await assert.rejects(provisionTrial('demo-bella-p0',identity,body,conflict),error=>safeTrialError(error).status===409);
  }finally{
    delete process.env.BELLA_FIREBASE_SERVICE_ACCOUNT_JSON;delete process.env.BELLA_TRIAL_PROVISION_ENABLED;
    await rm(directory,{recursive:true,force:true});
  }
});
