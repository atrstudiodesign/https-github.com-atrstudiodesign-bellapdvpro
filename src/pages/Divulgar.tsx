import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  HeartHandshake,
  MessageCircle,
  Scissors,
  Sparkles,
  Store,
  Wallet,
  Users,
} from 'lucide-react';
import { usePageMeta } from '../hooks/usePageMeta';

const WHATSAPP_URL =
  'https://wa.me/5511939026928?text=' +
  encodeURIComponent(
    'Olá! Tenho um negócio de beleza/barbearia e quero divulgar no Bella Market com o Bella PDV Pro. Pode me passar os próximos passos?'
  );

const BENEFITS = [
  {
    icon: Store,
    title: 'Vitrine para ser encontrado',
    text: 'Seu estabelecimento aparece na busca por serviço, categoria e cidade para clientes que já estão procurando horário.',
  },
  {
    icon: CalendarCheck2,
    title: 'Agenda online com WhatsApp',
    text: 'O cliente escolhe serviço e horário e a confirmação segue pelo WhatsApp, sem depender de responder mensagem o dia inteiro.',
  },
  {
    icon: Wallet,
    title: 'PDV e caixa no mesmo lugar',
    text: 'Atendimento, venda de produtos, formas de pagamento e fechamento do caixa sem planilha paralela.',
  },
  {
    icon: Users,
    title: 'Comissões sem conta manual',
    text: 'Acompanhe o que cada profissional produziu e reduza erro no fechamento.',
  },
  {
    icon: HeartHandshake,
    title: 'Clientes que voltam',
    text: 'Histórico, fidelidade e relacionamento para lembrar o cliente de voltar antes de ele procurar outro lugar.',
  },
];

const STEPS = [
  'Cadastre seu negócio e seus serviços.',
  'Defina profissionais, preços e horários.',
  'Ative a divulgação no Bella Market.',
  'Receba agendamentos e acompanhe tudo no Bella PDV Pro.',
];

export default function Divulgar() {
  usePageMeta(
    'Divulgue sua barbearia ou salão no Bella Market | Bella PDV Pro',
    'Apareça no Bella Market, receba agendamentos com confirmação no WhatsApp e organize agenda, PDV, caixa e comissões. Comece com 30 dias grátis.'
  );

  return (
    <div className="min-h-screen bg-[#070B15] text-slate-100 flex flex-col font-sans selection:bg-pink-500 selection:text-white">
      <header className="sticky top-0 z-40 bg-[#0A0F1D]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <Link to="/landing" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-pink-600 to-indigo-600 flex items-center justify-center font-black text-white text-base shadow-md shadow-pink-500/20">
            B
          </div>
          <span className="font-bold tracking-tight text-lg text-white">
            Bella <span className="text-pink-400">Market</span>
          </span>
        </Link>
        <nav className="flex items-center gap-3 text-xs sm:text-sm font-semibold">
          <Link to="/explorar" className="px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700 transition-all">
            Explorar Serviços
          </Link>
          <Link to="/login" className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-pink-500 hover:from-pink-500 hover:to-pink-400 text-white shadow-md shadow-pink-600/20 transition-all">
            Entrar
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-b from-[#0F172A] via-[#0A0F1D] to-[#070B15] border-b border-slate-800/60 pt-12 pb-14 px-4 sm:px-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(236,72,153,0.08),transparent_50%)] pointer-events-none" />
          <div className="max-w-4xl mx-auto text-center space-y-5 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-300 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Bella Market para o seu negócio
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              Sua barbearia ou salão encontrado, agendado e organizado em um só sistema
            </h1>
            <p className="text-slate-400 text-sm sm:text-base max-w-2xl mx-auto">
              Apareça no Bella Market, receba agendamentos com confirmação no WhatsApp e controle
              agenda, caixa, comissões e clientes no Bella PDV Pro.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to="/login?signup=true&source=divulgar"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-pink-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-pink-600/20 transition-all flex items-center justify-center gap-2"
              >
                Começar 30 dias grátis <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-6 py-3 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 font-semibold text-sm transition-all flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" /> Falar no WhatsApp
              </a>
            </div>
            <p className="text-xs text-slate-400">
              R$ 39,90/mês com fidelidade de 12 meses ou R$ 89,90/mês sem fidelidade, depois do teste.
            </p>
            <p className="text-xs text-slate-500">
              Já tem conta?{' '}
              <Link to="/divulgar/publicar" className="text-pink-400 font-semibold hover:text-pink-300">
                Publicar meu estabelecimento
              </Link>
            </p>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-8 py-12 w-full">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <article key={title} className="bg-[#0B1120] border border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-pink-400" />
                </div>
                <h2 className="font-bold text-white">{title}</h2>
                <p className="text-sm text-slate-400 leading-relaxed">{text}</p>
              </article>
            ))}
            <article className="bg-gradient-to-br from-pink-950/60 via-[#0B1120] to-indigo-950/50 border border-pink-500/30 rounded-2xl p-6 space-y-3">
              <div className="w-11 h-11 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center">
                <Scissors className="w-5 h-5 text-pink-400" />
              </div>
              <h2 className="font-bold text-white">Seja um dos primeiros da sua cidade</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Comece com 30 dias grátis, monte sua agenda e coloque seu negócio na vitrine do Bella Market.
              </p>
              <Link
                to="/login?signup=true&source=divulgar"
                className="inline-flex items-center gap-2 text-sm font-semibold text-pink-300 hover:text-pink-200"
              >
                Começar 30 dias grátis <ArrowRight className="w-4 h-4" />
              </Link>
            </article>
          </div>

          <section className="mt-14 max-w-3xl mx-auto">
            <h2 className="text-2xl font-extrabold text-white text-center">Como funciona</h2>
            <ol className="mt-8 space-y-4">
              {STEPS.map((step, index) => (
                <li key={step} className="flex items-start gap-4 bg-[#0B1120] border border-slate-800 rounded-2xl px-5 py-4">
                  <span className="shrink-0 w-8 h-8 rounded-full bg-gradient-to-tr from-pink-600 to-indigo-600 flex items-center justify-center font-bold text-sm text-white">
                    {index + 1}
                  </span>
                  <span className="text-sm sm:text-base text-slate-200 pt-1">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </section>
      </main>

      <footer className="bg-[#050811] border-t border-slate-800 px-4 sm:px-8 py-8 text-slate-400 text-xs">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white">Bella PDV Pro</span>
            <span>— Plataforma de Agendamento e Descoberta Comercial</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link to="/explorar" className="hover:text-white transition-colors">Explorar</Link>
            <Link to="/divulgar" className="hover:text-white transition-colors">Divulgar meu Negócio</Link>
            <Link to="/legal/politica-de-privacidade" className="hover:text-white transition-colors">Privacidade (LGPD)</Link>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
              WhatsApp (11) 93902-6928
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
