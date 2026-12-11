import { useEffect, useRef } from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { Logo } from '../ui/Logo';

const KEY = 'bella-ativacao-20261211-v1';
const OPENS_AT = Date.parse('2026-12-11T03:00:00Z');
const CLOSES_AT = Date.parse('2026-12-12T03:00:00Z');
const HELP_URL = 'https://wa.me/5511939026928?text=' + encodeURIComponent(
  'Olá! Quero verificar uma vaga da oferta de 30 dias grátis do Bella PDV Pro de 11/12/2026.'
);
let shownInPage = false;

export function isActivationOfferOpen(now = Date.now()) {
  return now >= OPENS_AT && now < CLOSES_AT;
}

export function ActivationOfferDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog?.showModal || !isActivationOfferOpen() || shownInPage) return;
    try {
      if (sessionStorage.getItem(KEY)) return;
    } catch { /* Keep the in-page guard when storage is unavailable. */ }

    const show = window.setTimeout(() => {
      if (!isActivationOfferOpen() || document.visibilityState === 'hidden') return;
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!dialog.isConnected || dialog.open || document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return;
      dialog.showModal();
      shownInPage = true;
      try { sessionStorage.setItem(KEY, '1'); } catch { /* No persistent storage required. */ }
    }, 300);

    const expire = () => {
      if (!isActivationOfferOpen() && dialog.open) dialog.close();
    };
    const end = window.setTimeout(expire, Math.max(0, CLOSES_AT - Date.now()));
    document.addEventListener('visibilitychange', expire);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(end);
      document.removeEventListener('visibilitychange', expire);
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog ref={dialogRef}
      aria-labelledby="bella-offer-title"
      aria-describedby="bella-offer-terms"
      onClose={() => returnFocus.current?.focus()}
      className="m-auto max-h-[92dvh] w-[min(92vw,36rem)] overflow-auto rounded-2xl border border-cyan-300/40 bg-[#071329] p-0 text-white shadow-2xl backdrop:bg-[#020617]/85">
      <div className="relative bg-gradient-to-br from-[#0d2442] via-[#071329] to-[#161133] p-5 sm:p-8">
        <button type="button" aria-label="Fechar oferta" autoFocus
          onClick={() => dialogRef.current?.close()}
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
          <X size={20} aria-hidden="true" />
        </button>
        <Logo size="md" />
        <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-cyan-300/40 bg-cyan-300/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-cyan-200">
          <Sparkles size={14} aria-hidden="true" /> 30 vagas nesta campanha
        </p>
        <h2 id="bella-offer-title" className="mt-3 text-3xl font-black leading-tight tracking-tight sm:text-5xl">
          30 dias grátis para ativar seu Bella
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">Agenda, atendimento e caixa em um só lugar.</p>
        <p className="mt-3 text-xl font-extrabold text-cyan-200 sm:text-2xl">R$ 29,90 no 60º dia*</p>
        <p id="bella-offer-terms" className="mt-2 text-sm leading-relaxed text-slate-200">
          Oferta para as primeiras 30 novas ativações confirmadas na campanha, somando os sistemas participantes.
          Solicite em 11/12/2026, até 23h59 (horário de Brasília). A equipe confirma a vaga e as condições antes da ativação.
        </p>
        <a href={HELP_URL} target="_blank" rel="noopener noreferrer"
          onClick={event => {
            if (!isActivationOfferOpen()) {
              event.preventDefault();
              dialogRef.current?.close();
            }
          }}
          className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-3 text-center text-sm font-black text-slate-950 hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
          Quero ativar meus 30 dias <ArrowRight size={17} aria-hidden="true" />
        </a>
        <p className="mt-3 text-xs leading-relaxed text-slate-300">
          * Equivalentes aproximados: € 4,83 · US$ 5,21 (<a href="https://dadosabertos.bcb.gov.br/dataset/taxas-de-cambio-todos-os-boletins-diarios" target="_blank" rel="noopener noreferrer" className="underline">PTAX, 11/12</a>) · Kz 4.774,76 (<a href="https://bancosol.ao/?lang=pt" target="_blank" rel="noopener noreferrer" className="underline">Banco Sol, 08/12</a>). O câmbio varia; não é valor fixo de cobrança.
        </p>
      </div>
    </dialog>
  );
}
