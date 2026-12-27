import {trackBellaMetric} from './bellaMeasurement';
// GA4 route page views are owned by AnalyticsConsent; no SDK or raw URLs.
export async function trackEvent(eventName:string,eventParams:Record<string,unknown>={}):Promise<void> {
  trackBellaMetric(eventName,eventParams);
}
export function trackPageView(_pageTitle?:string,_pagePath?:string):void { /* Central route listener only. */ }
/**
 * Conversion: 'Start Trial' / 'Teste Grátis 30 Dias' CTA click
 * Crucial conversion metric for landing page effectiveness.
 */
export function trackTrialStartClick(params: {
  source: string;
  plan?: string;
  promoText?: string;
  buttonLabel?: string;
}) {
  return trackEvent('start_trial_click', {
    event_category: 'Conversion',
    event_label: params.source,
    trial_days: 30,
    plan_name: params.plan || 'Plano Básico',
    promo_applied: params.promoText || '30 dias grátis',
    button_label: params.buttonLabel || 'Testar 30 Dias Grátis',
    ...params
  });
}

/**
 * Conversion: Plan selection in Pricing section
 */
export function trackPlanSelection(params: {
  planId: string;
  planName: string;
  price: string | number;
  promoPrice?: string | number | null;
  isPopular?: boolean;
}) {
  return trackEvent('select_plan', {
    event_category: 'Pricing',
    event_label: params.planName,
    plan_id: params.planId,
    plan_name: params.planName,
    regular_price: params.price,
    promo_price: params.promoPrice || null,
    is_popular: !!params.isPopular
  });
}

/**
 * Conversion: Request Demo CTA click
 */
export function trackDemoRequestClick(params: {
  source: string;
  plan?: string;
  buttonLabel?: string;
}) {
  return trackEvent('demo_request_click', {
    event_category: 'Lead',
    event_label: params.source,
    plan_interest: params.plan || 'Geral',
    button_label: params.buttonLabel || 'Solicite uma demonstração',
    ...params
  });
}

/**
 * Conversion: Lead generation submitted (Form or WhatsApp)
 */
export function trackLeadGenerated(params: {
  leadType:'whatsapp'|'form'|'instant_demo'|'trial_signup';source:string;plan?:string;hasBusinessName?:boolean;confirmed?:boolean;
}){
 const event=params.leadType==='whatsapp'?'whatsapp_open':params.leadType==='instant_demo'?'demo_open':params.confirmed?'generate_lead':params.leadType==='trial_signup'?'signup_intent':'lead_form_attempt';
 return trackEvent(event,{lead_type:params.leadType,source:params.source,has_business_name:!!params.hasBusinessName});
}
// Never associate the GA4 stream with Firebase UID, business name, phone or email.
export async function setAnalyticsUser(_userId:string,_properties?:Record<string,unknown>):Promise<void>{}
export interface LeadCaptureAttemptParams {
  form_name: 'signup_form' | 'demo_lead_modal' | 'demo_showcase_modal' | 'onboarding_wizard' | string;
  step: 'start' | 'field_input' | 'submit_attempt' | 'validation_failed' | 'auth_error' | 'abandoned' | 'completed' | string;
  last_field_focused?: string;
  fields_completed?: string[];
  fields_count?: number;
  has_company?: boolean;
  has_email?: boolean;
  has_phone?: boolean;
  selected_niche?: string;
  plan_name?: string;
  source?: string;
  error_reason?: string;
  status: 'started' | 'in_progress' | 'error' | 'abandoned' | 'submitted' | 'completed' | string;
}

/**
 * Funnel Optimization: Tracks each lead capture attempt and pinpoint abandonment in signup / onboarding
 */
export function trackLeadCaptureAttempt(params: LeadCaptureAttemptParams) {
  return trackEvent('lead_capture_attempt', {
    event_category: 'Funnel Optimization',
    event_label: `${params.form_name} • ${params.step} • ${params.status}`,
    form_name: params.form_name,
    step: params.step,
    status: params.status,
    last_field_focused: params.last_field_focused || 'none',
    fields_completed: (params.fields_completed || []).join(','),
    fields_count: params.fields_count ?? (params.fields_completed ? params.fields_completed.length : 0),
    has_company: params.has_company ?? false,
    has_email: params.has_email ?? false,
    has_phone: params.has_phone ?? false,
    selected_niche: params.selected_niche || 'none',
    plan_name: params.plan_name || 'Plano Básico',
    source: params.source || 'direct',
    error_reason: undefined // never emit provider error messages or raw input
  });
}

