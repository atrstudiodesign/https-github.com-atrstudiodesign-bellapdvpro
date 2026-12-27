import {BELLA_GA4,CONSENT_KEY,createBellaAnalytics} from '../lib/analyticsCore';

type GoogleTag=(...args:unknown[])=>void;
declare global {interface Window{gtag?:GoogleTag;dataLayer?:unknown[];}}
let currentChoice:string|null=null;
let initializedChoice=false;
export function getAnalyticsChoice(){
 if(!initializedChoice){initializedChoice=true;try{currentChoice=localStorage.getItem(CONSENT_KEY);}catch{}}
 return currentChoice==='yes'||currentChoice==='no'?currentChoice:null;
}
const tag:GoogleTag=function(...args:unknown[]){
 window.dataLayer=window.dataLayer||[];
 if(!window.gtag)window.gtag=function(){window.dataLayer!.push(arguments);};
 window.gtag(...args);
};
const measure=createBellaAnalytics({
 hostname:()=>typeof window==='undefined'?'':window.location.hostname,
 protocol:()=>typeof window==='undefined'?'':window.location.protocol,
 path:()=>typeof window==='undefined'?'':window.location.pathname,
 consent:()=>typeof window!=='undefined'&&getAnalyticsChoice()==='yes',
 tag,
 install(){
   if(document.getElementById('bella-ga4-script'))return;
   const script=document.createElement('script');script.id='bella-ga4-script';script.async=true;
   script.src='https://www.googletagmanager.com/gtag/js?id='+BELLA_GA4;
   script.referrerPolicy='no-referrer';
   document.head.appendChild(script);
 },
 disable(blocked){if(typeof window!=='undefined')(window as unknown as Record<string,unknown>)['ga-disable-'+BELLA_GA4]=blocked;}
});
export function setAnalyticsChoice(choice:'yes'|'no'){
 initializedChoice=true;currentChoice=choice;
 try{localStorage.setItem(CONSENT_KEY,choice);}catch{}
 if(choice==='yes')measure.resume();else measure.pause();
}
export function trackBellaRoute(){measure.routeChanged();}
export function trackBellaMetric(event:string,params:Record<string,unknown>={}){measure.event(event,params);}
