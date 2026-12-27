export const BELLA_GA4='G-PSV5R007DR';
export const BELLA_ANALYTICS_HOST='bellapdvpro.vercel.app';
export const CONSENT_KEY='bella_analytics_consent';
type Params=Record<string,unknown>;
type Tag=(...args:unknown[])=>void;
const staticPaths:Record<string,string>={
 '/landing':'Bella PDV Pro — apresentação','/demo':'Bella PDV Pro — demonstração','/login':'Bella PDV Pro — acesso',
 '/explorar':'Bella PDV Pro — explorar','/divulgar':'Bella PDV Pro — divulgação','/ajuda':'Bella PDV Pro — ajuda',
};
export function publicRoute(path:string):{path:string;title:string}|null {
 if(Object.hasOwn(staticPaths,path))return {path,title:staticPaths[path]};
 if(/^\/ajuda\/[a-z-]+$/.test(path))return {path:'/ajuda',title:staticPaths['/ajuda']};
 if(/^\/legal\/[a-z-]+$/.test(path))return {path:'/legal',title:'Bella PDV Pro — informações legais'};
 // Public business pages only as static category, never the slug/owner identifier.
 if(/^\/(?:estabelecimento|profissional)\/[A-Za-z0-9_-]+$/.test(path))return {path:'/perfil-publico',title:'Bella PDV Pro — perfil público'};
 return null;
}
const events=new Set(['page_view','start_trial_click','select_plan','demo_request_click','demo_open','whatsapp_open','signup_intent','signup_started','sign_up','login','trial_started','generate_lead','form_abandoned','lead_capture_attempt','android_apk_download','windows_installer_download','how_it_works_click','how_it_works_view','login_click','lead_form_attempt']);
const categories:Record<string,readonly string[]> = {
 lead_type:['whatsapp','form','instant_demo','trial_signup'],
 form_name:['signup_form','demo_lead_modal','demo_showcase_modal','demo_modal','onboarding_wizard'],
 step:['start','field_input','submit_attempt','validation_failed','auth_error','abandoned','completed'],
 status:['started','in_progress','error','abandoned','submitted','completed'],
 method:['email','google'],
 selected_niche:['barbershop','clinic','salon','tattoo','spa','none'],
 source:['landing_main_cta','landing_hero','landing_plans_section','hero_secondary_button','header_desktop','header_mobile','demo_modal','demo_modal_whatsapp_form','demo_modal_quick_demo_button','demo_showcase','demo_showcase_modal_open','demo_showcase_lead_form','login_quick_demo_button','login_registration_form','signup_form','signup_page','demo','direct','interactive_demo','demo_lead_capture_modal','landing_android_download','landing_windows_download','toggled_to_login'],
};
export function sanitizedParams(raw:Params):Params {
 const clean:Params={};
 for(const [key,values] of Object.entries(categories)){
   if(typeof raw[key]==='string'&&values.includes(raw[key] as string))clean[key]=raw[key];
 }
 for(const key of ['has_business_name','has_company','has_email','has_phone','is_popular']){
   if(typeof raw[key]==='boolean')clean[key]=raw[key];
 }
 for(const key of ['trial_days','fields_count']){
   const value=raw[key];if(typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=365)clean[key]=value;
 }
 return clean;
}
export const allowedEvent=(name:string)=>events.has(name);
export function createBellaAnalytics(env:{
 hostname:()=>string;protocol:()=>string;path:()=>string;
 consent:()=>boolean;tag:Tag;install:()=>void;disable:(blocked:boolean)=>void;
}){
 let initialized=false,lastPath:string|null=null,observedPath:string|null=null;
 const allowed=()=>env.hostname()===BELLA_ANALYTICS_HOST&&env.protocol()==='https:'&&env.consent()&&Boolean(publicRoute(env.path()));
 const activate=()=>{
   if(!allowed())return false;
   env.disable(false);
   if(initialized)return true;
   const route=publicRoute(env.path())!;
   env.tag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   env.tag('consent','update',{analytics_storage:'granted'});
   env.tag('js',new Date());
   env.tag('config',BELLA_GA4,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:'https://'+BELLA_ANALYTICS_HOST+route.path,page_referrer:'',page_title:route.title});
   initialized=true;env.install();return true;
 };
 function routeChanged(){
   const actual=env.path();
   if(observedPath!==actual){observedPath=actual;lastPath=null;}
   if(!allowed()){env.disable(true);return;}
   const route=publicRoute(actual)!;
   if(lastPath===actual)return;
   if(!activate())return;
   lastPath=actual;
   env.tag('event','page_view',{send_to:BELLA_GA4,page_path:route.path,page_location:'https://'+BELLA_ANALYTICS_HOST+route.path,page_referrer:'',page_title:route.title});
 }
 return {
   routeChanged,
   pause(){env.disable(true);if(initialized)env.tag('consent','update',{analytics_storage:'denied'});},
   resume(){if(!allowed())return;if(initialized){env.disable(false);env.tag('consent','update',{analytics_storage:'granted'});}routeChanged();},
   event(name:string,params:Params={}){
     if(!allowedEvent(name)||name==='page_view'||!activate())return;
     routeChanged();
     const route=publicRoute(env.path())!;
     env.tag('event',name,{...sanitizedParams(params),send_to:BELLA_GA4,page_location:'https://'+BELLA_ANALYTICS_HOST+route.path,page_referrer:'',page_title:route.title});
   },
 };
}
