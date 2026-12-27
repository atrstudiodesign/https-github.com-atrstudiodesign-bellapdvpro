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
    const req = (path:string, method='GET', authorization?:string, tenant?:string) => fetch('http://127.0.0.1:'+port+path,{method,headers:{...(authorization?{Authorization:'Bearer '+authorization}:{}),...(tenant?{'x-company-id':tenant}:{}),...(method==='POST'?{'content-type':'application/json'}:{})},...(method==='POST'?{body:JSON.stringify({path:'/payments',method:'POST'})}:{})});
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
    const status = await req('/api/asaas/status','GET',jwt({companyId:'tenant-a'}),'tenant-a');
    assert.equal(status.status,200);
    assert.equal((await status.json()).configured,false);
    assert.equal((await req('/api/public/reviews')).status,503);
    assert.equal(outboundCalls,0);
  } finally {
    globalThis.fetch = originalFetch;
    if(server) await new Promise<void>(resolve=>server!.close(()=>resolve()));
    await rm(directory,{recursive:true,force:true});
  }
});
