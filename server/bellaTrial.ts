import { createPrivateKey, sign } from 'node:crypto';

type Identity = { uid: string; email?: string; companyId: string; admin?: boolean; provider?: string; authTime?: number };
type Account = { project_id: string; client_email: string; private_key: string };
type Field = { stringValue: string } | { booleanValue: boolean } | { integerValue: string } | { arrayValue: {values: Field[]} };
type Write = { update: {name: string; fields: Record<string,Field>}; currentDocument:{exists:false} };
class TrialError extends Error {
  constructor(public httpStatus: number, public code: string){super(code);}
}

function accountFor(project: string): Account | null {
  if(process.env.BELLA_TRIAL_PROVISION_ENABLED !== 'true') return null;
  try {
    const account=JSON.parse(process.env.BELLA_FIREBASE_SERVICE_ACCOUNT_JSON || '');
    if(account.project_id !== project || typeof account.client_email !== 'string'
      || !account.client_email.endsWith('.gserviceaccount.com')
      || typeof account.private_key !== 'string'
      || createPrivateKey(account.private_key).asymmetricKeyType !== 'rsa') return null;
    return account;
  } catch { return null; }
}

export function trialProvisionReady(project: string): boolean { return Boolean(accountFor(project)); }

function field(value:string|boolean|number|string[]): Field {
  if(Array.isArray(value))return {arrayValue:{values:value.map(field)}};
  if(typeof value === 'boolean')return {booleanValue:value};
  if(typeof value === 'number')return {integerValue:String(value)};
  return {stringValue:value};
}

// Only verified identity determines document IDs. No incoming role, expiry, price,
// company ID, modules, plan, allowances, or billing settings are accepted.
export function buildTrialCommit(project:string, identity:Identity, input:unknown, nowMs=Date.now()) {
  if(!/^[a-z][a-z0-9-]+$/.test(project)) throw new TrialError(503,'TRIAL_CONFIGURATION_REQUIRED');
  const nowSeconds=Math.floor(nowMs/1000);
  if(!identity || !/^[A-Za-z0-9_-]{1,128}$/.test(identity.uid)
    || identity.companyId !== identity.uid || identity.admin === true
    || !['password','google.com'].includes(String(identity.provider))
    || typeof identity.authTime !== 'number' || nowSeconds-identity.authTime > 900 || identity.authTime > nowSeconds
    || typeof identity.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity.email)) {
    throw new TrialError(403,'TRIAL_IDENTITY_INVALID');
  }
  if(!input || typeof input !== 'object' || Array.isArray(input))throw new TrialError(400,'TRIAL_INPUT_INVALID');
  const body=input as Record<string,unknown>;
  if(Object.keys(body).some(k=>!['companyName','niche'].includes(k)))throw new TrialError(400,'TRIAL_INPUT_INVALID');
  const name=typeof body.companyName==='string'?body.companyName.trim():'';
  if(!name || name.length>100 || /[\x00-\x1f\x7f]/.test(name)
    || typeof body.niche !== 'string' || !['barbershop','clinic','salon','spa'].includes(body.niche)) {
    throw new TrialError(400,'TRIAL_INPUT_INVALID');
  }
  const uid=identity.uid,niche=body.niche;
  const createdAt=new Date(nowMs).toISOString();
  const expiresAt=new Date(nowMs+30*24*60*60*1000).toISOString();
  const data: Record<string,Record<string,string|number|boolean|string[]>>={
    users:{id:uid,companyId:uid,companyName:name,name,email:identity.email,role:'client',niche,plan:'Bronze',status:'Trial',trialDays:30,expire:expiresAt,createdAt,lastLogin:createdAt,planFeatures:['pdv','agenda']},
    companies:{id:uid,ownerId:uid,name,niche,createdAt},
    company_licenses:{id:uid,name,plan:'Bronze',status:'trial',trialDays:30,expireDate:expiresAt,maxUsers:1,aiUsage:0,waUsage:0,unitsCount:1,activeModules:['pdv','agenda'],modules:['pdv','agenda'],addons:[]},
    feature_flags:{companyId:uid,pdv:true,agenda:true,crm:false,whatsapp:false,aiAssistant:false,cashback:false,whiteLabel:false,marketplace:false,mobileApp:false}
  };
  const writes:Write[]=Object.entries(data).map(([collection,values])=>({
    update:{name:`projects/${project}/databases/(default)/documents/${collection}/${uid}`,fields:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,field(v)]))},
    currentDocument:{exists:false}
  }));
  return {writes,expiresAt};
}

async function getAccessToken(account:Account,fetcher:typeof fetch):Promise<string>{
  const now=Math.floor(Date.now()/1000);
  const encode=(v:object)=>Buffer.from(JSON.stringify(v)).toString('base64url');
  const tokenUrl='https://oauth2.googleapis.com/token';
  const unsigned=encode({alg:'RS256',typ:'JWT'})+'.'+encode({iss:account.client_email,scope:'https://www.googleapis.com/auth/datastore',aud:tokenUrl,iat:now,exp:now+300});
  const assertion=unsigned+'.'+sign('RSA-SHA256',Buffer.from(unsigned),createPrivateKey(account.private_key)).toString('base64url');
  const response=await fetcher(tokenUrl,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw new TrialError(503,'TRIAL_CONFIGURATION_REQUIRED');
  const payload=await response.json();
  if(typeof payload.access_token!=='string'||!payload.access_token)throw new TrialError(503,'TRIAL_CONFIGURATION_REQUIRED');
  return payload.access_token;
}

export async function provisionTrial(project:string, identity:Identity, body:unknown, fetcher:typeof fetch=fetch){
  const account=accountFor(project);
  if(!account)throw new TrialError(503,'TRIAL_CONFIGURATION_REQUIRED');
  const commit=buildTrialCommit(project,identity,body);
  try {
    const accessToken=await getAccessToken(account,fetcher);
    // Commit all four documents atomically with create-only preconditions: retries
    // and concurrent signups cannot overwrite an existing company or renew its trial.
    const response=await fetcher(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents:commit`,{
      method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+accessToken},
      body:JSON.stringify({writes:commit.writes}),signal:AbortSignal.timeout(10000)
    });
    if(response.ok)return {created:true,expiresAt:commit.expiresAt};
    const error=await response.json().catch(()=>({}));
    if(response.status===409 || ['ALREADY_EXISTS','FAILED_PRECONDITION'].includes(error?.error?.status)) {
      throw new TrialError(409,'TRIAL_ALREADY_EXISTS_OR_REVIEW_REQUIRED');
    }
    throw new TrialError(503,'TRIAL_CONFIGURATION_REQUIRED');
  } catch(error) {
    if(error instanceof TrialError)throw error;
    throw new TrialError(503,'TRIAL_CONFIGURATION_REQUIRED');
  }
}
export function safeTrialError(error:unknown){
  return error instanceof TrialError?{status:error.httpStatus,code:error.code}:{status:503,code:'TRIAL_CONFIGURATION_REQUIRED'};
}
