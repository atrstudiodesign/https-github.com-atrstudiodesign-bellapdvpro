import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { AtrStudioBadge } from '../components/ui/AtrStudioBadge';

const legalData: Record<string, { title: string, content: string }> = {
  'politica-de-privacidade': {
    title: 'Política de Privacidade — Bella PDV Pro e Bella Market',
    content: `
      <p><strong>Última atualização:</strong> [data da publicação — confirmar antes de publicar]</p>
      <h2>1. Quem trata os dados</h2>
      <p>Responsável: [razão social ou nome do responsável — confirmar]. CNPJ/CPF: [confirmar]. Endereço: [confirmar]. Contato de privacidade: [e-mail oficial — confirmar]. Encarregado/DPO, se houver: [confirmar ou remover]. Enquanto esses dados não forem confirmados pelo responsável, eles não devem ser presumidos.</p>
      <h2>2. Quais dados podem ser coletados</h2>
      <p>Dados de cadastro do estabelecimento e dos profissionais; dados de contato; serviços, preços e horários publicados; dados necessários para o agendamento, como nome, telefone/WhatsApp, serviço, data e horário; avaliações vinculadas ao atendimento; e dados técnicos de acesso e segurança.</p>
      <h2>3. Para que os dados são usados</h2>
      <p>Criar e manter a conta; publicar a vitrine autorizada pelo estabelecimento; permitir busca e agendamento; enviar confirmações e lembretes; prestar suporte; prevenir fraude e abuso; e cumprir obrigações legais.</p>
      <h2>4. Compartilhamento</h2>
      <p>Os dados do agendamento são compartilhados com o estabelecimento escolhido para a realização do atendimento. Serviços de hospedagem, mensagens/WhatsApp, pagamentos e análise só devem receber o mínimo necessário para operar a plataforma. Não vendemos dados pessoais.</p>
      <h2>5. Dados públicos do estabelecimento</h2>
      <p>Nome comercial, categoria, cidade/bairro, serviços, preços, horários e fotos publicadas pelo responsável podem aparecer no Bella Market. O dono pode pedir correção ou retirada da divulgação pelos canais de contato.</p>
      <h2>6. Direitos do titular</h2>
      <p>Você pode solicitar confirmação de tratamento, acesso, correção, eliminação quando aplicável, portabilidade, informação sobre compartilhamento e revogação de consentimento, observadas as obrigações legais de retenção.</p>
      <h2>7. Retenção e segurança</h2>
      <p>Mantemos os dados pelo tempo necessário às finalidades acima e às obrigações legais, com controles de acesso e medidas de segurança compatíveis com o risco.</p>
      <h2>8. Cookies e tecnologias semelhantes</h2>
      <p>Utilizamos cookies essenciais para autenticação e segurança. Ferramentas de análise só devem ser ativadas conforme o consentimento registrado na plataforma. [Listar aqui somente as ferramentas realmente em uso — confirmar antes de publicar.]</p>
      <h2>9. Alterações desta política</h2>
      <p>Publicaremos a nova versão nesta página com a data de atualização e avisaremos pelos canais adequados quando a mudança for relevante.</p>
      <h2>10. Contato</h2>
      <p>WhatsApp: <a href="https://wa.me/5511939026928" target="_blank" rel="noopener noreferrer">(11) 93902-6928</a>. E-mail de privacidade: [confirmar e-mail oficial].</p>
    `
  },
  'cookies': {
    title: 'Política de Cookies',
    content: `
      <h2>O que são cookies?</h2>
      <p>Cookies são pequenos arquivos de texto armazenados no seu dispositivo. Utilizamos cookies para entender como você usa nosso sistema e melhorar sua experiência.</p>
      <h2>Como usamos os cookies</h2>
      <p>Usamos cookies para autenticar contas, proteger contas, apresentar campanhas direcionadas e analisar o desempenho da nossa plataforma.</p>
    `
  },
  'aviso-legal': {
    title: 'Aviso Legal',
    content: `
      <p>O conteúdo disponibilizado nesta plataforma tem finalidade puramente informativa e gerencial. Não garantimos que a plataforma estará sempre livre de erros ou interrupções.</p>
    `
  },
  'termos-de-uso': {
    title: 'Termos de Uso',
    content: `
      <h2>1. Aceitação dos Termos</h2>
      <p>Ao acessar e usar nossa plataforma, você concorda em cumprir e estar vinculado a estes Termos de Uso.</p>
      <h2>2. Licença de Uso</h2>
      <p>Concedemos a você uma licença limitada, não exclusiva e intransferível para usar nossa plataforma de acordo com estes termos.</p>
    `
  },
  'politica-de-cadastros': {
    title: 'Política de Cadastros e Serviços',
    content: `
      <p>Todos os cadastros realizados na plataforma devem conter informações verdadeiras e atualizadas. Reservamo-nos o direito de suspender contas que infrinjam essa regra.</p>
    `
  },
  'politica-de-pagamentos': {
    title: 'Política de Pagamentos',
    content: `
      <p>Os pagamentos pelos serviços prestados devem ser efetuados conforme as datas de vencimento acordadas. A falta de pagamento suspenderá o acesso às funcionalidades premium.</p>
    `
  },
  'politicas-de-uso': {
    title: 'Políticas de Uso',
    content: `
      <p>O usuário se compromete a fazer uso adequado dos conteúdos e serviços que a plataforma oferece, não os utilizando para atividades ilícitas ou contrárias à boa fé.</p>
    `
  },
  'copyright': {
    title: 'Copyright do Sistema',
    content: `
      <p>© ${new Date().getFullYear()} Bella PDV. Todos os direitos reservados. Desenvolvido por <a href="https://atrstudio.com.br" target="_blank" rel="noopener noreferrer" class="text-cyan-400 underline font-semibold">ATR Studio Design</a>. O software, design, logos e propriedades intelectuais são protegidos por lei.</p>
    `
  },
  'quem-somos': {
    title: 'Quem Somos',
    content: `
      <p>Somos uma plataforma inovadora criada para revolucionar a gestão de estabelecimentos. Nosso objetivo é automatizar seu negócio para você focar no que realmente importa.</p>
    `
  },
  'contato': {
    title: 'Contato',
    content: `
      <p>Preencha nosso formulário de atendimento no painel ou envie um email diretamente para <strong>atrstudiodesign@gmail.com</strong>. Para atendimento direto, <a href="https://wa.me/5511939026928?text=Ol%C3%A1%21%20Preciso%20de%20suporte%20com%20o%20Bella%20PDV%20Pro." target="_blank" rel="noopener noreferrer">fale com a ATR Studio pelo WhatsApp (11) 93902-6928</a>.</p>
    `
  },
  'suporte': {
    title: 'Suporte',
    content: `
      <p>Para abrir um ticket de suporte, abra o menu interno da plataforma. Você também pode conversar com nossa Inteligência Artificial para soluções imediatas.</p>
    `
  },
  'como-usar': {
    title: 'Como Usar',
    content: `
      <p>O sistema foi desenhado de forma intuitiva. Caso seja sua primeira vez, consulte o <a href="/ajuda/como-usar">guia de primeiros passos</a> e a <a href="/ajuda">Central de Ajuda</a> para tutoriais por módulo.</p>
    `
  },
  'lgpd': {
    title: 'Lei LGPD',
    content: `
      <h2>Adequação à LGPD</h2>
      <p>Respeitamos a Lei Geral de Proteção de Dados (13.709/2018). Você tem o direito de solicitar, a qualquer momento, e de forma gratuita e facilitada, o acesso aos seus dados e a portabilidade ou exclusão.</p>
    `
  },
  'formas-de-pagamento': {
    title: 'Formas de Pagamentos',
    content: `
      <p>Aceitamos Pix, Cartão de Crédito e Boleto Bancário. As assinaturas são renovadas automaticamente, mas você pode cancelar a qualquer momento no seu Painel de Faturas.</p>
    `
  },
  'reembolso': {
    title: 'Política de Reembolso',
    content: `
      <p>Garantimos a devolução integral (100%) do valor pago caso você solicite o cancelamento nos primeiros 7 dias após a compra, conforme o Art. 49 do CDC. Após esse prazo, não há devoluções, apenas o cancelamento da renovação.</p>
    `
  }
};

export default function Legal() {
  const { page } = useParams();
  
  const content = page ? legalData[page] : null;

  if (!content) {
    return (
      <div className="min-h-screen bg-[#05070F] text-white flex flex-col items-center justify-center p-6">
        <h1 className="text-4xl font-bold mb-4">Página não encontrada</h1>
        <Link to="/" className="text-blue-500 hover:text-blue-400">Voltar ao início</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#05070F] text-slate-300 font-sans">
      <div className="max-w-4xl mx-auto py-12 px-6">
        <Link to="/" className="flex items-center gap-2 text-blue-500 hover:text-blue-400 mb-8 transition-colors inline-flex">
          <ArrowLeft className="w-5 h-5" />
          Voltar para o sistema
        </Link>
        
        <div className="bg-[#0A0F1F] border border-blue-500/20 rounded-3xl p-8 md:p-12 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Shield className="w-32 h-32" />
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-8 tracking-tight relative z-10">
            {content.title}
          </h1>
          
          <div 
            className="prose prose-invert prose-blue max-w-none relative z-10
              prose-h2:text-2xl prose-h2:text-white prose-h2:mt-8 prose-h2:mb-4
              prose-p:text-slate-300 prose-p:leading-relaxed prose-p:mb-4
              prose-strong:text-white prose-strong:font-bold"
            dangerouslySetInnerHTML={{ __html: content.content }}
          />

          <div className="mt-12 pt-6 border-t border-white/5 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>© {new Date().getFullYear()} BellaPDV. Todos os direitos reservados.</p>
            <AtrStudioBadge size="sm" />
          </div>
        </div>
      </div>
    </div>
  );
}
