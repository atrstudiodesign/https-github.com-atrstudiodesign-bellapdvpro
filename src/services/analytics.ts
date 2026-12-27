// Compatibility with existing call sites, using only the official consent-aware GA4 stream.
// Meta advertising is not activated by analytics consent.
import {trackBellaMetric} from './bellaMeasurement';
export type BellaAnalyticsEvent='trial_cta_click'|'trial_started'|'form_abandoned'|'signup_started'|'page_view';
type Parameters=Record<string,string|number|boolean>;
export function initializeMetaPixel():void{}
export async function logBellaEvent(event:BellaAnalyticsEvent,params:Parameters={}):Promise<void>{
 // Existing explicit CTA and persisted sign_up events cover these legacy aliases.
 if(event==='trial_cta_click'||event==='trial_started'||event==='page_view')return;
 trackBellaMetric(event,params);
}
export function trackMetaPageView(_path:string):void{}
