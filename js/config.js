// Configuração da página — Quanto Cobrar na Reforma Tributária
// Número de WhatsApp e textos aprovados por Joaquim em 2026-12-26.

export const WHATSAPP_NUMERO = '5585997339952';

export const TEXTOS = {
  // Mensagem pré-preenchida e editável do botão de WhatsApp. {resumo} é
  // substituído pelo resumo curto da simulação; o visitante edita antes de
  // enviar — nada é enviado automaticamente.
  whatsappMensagem:
    'Olá! Fiz uma simulação na calculadora "Quanto Cobrar na Reforma Tributária" e quero entender melhor o resultado.\n\n{resumo}',
  // Texto pronto do botão compartilhar. {url} é o link da página atual.
  compartilharTexto:
    'Quanto cobrar na Reforma Tributária sem perder lucro? Fiz minha simulação nesta calculadora gratuita para autônomos e profissionais liberais: {url}',
};

// Assinatura do documento de specs indexado no RAG-DEV/RAG-QA (spec §9.5).
// Registrada na memória de cálculo para rastreabilidade da implementação.
export const ASSINATURA_SPEC_RAG =
  '4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae';
