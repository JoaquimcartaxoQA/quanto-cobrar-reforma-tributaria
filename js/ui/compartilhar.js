// Compartilhamento e exportação — três ações após o resultado (spec §10):
// 1) WhatsApp com mensagem pré-preenchida e editável (captura de lead por
//    iniciativa do visitante; sem formulário, sem armazenar dados no site);
// 2) compartilhar a calculadora com texto pronto + link;
// 3) PDF do resumo via impressão (window.print + CSS de impressão).
//
// [FALTA] Número de WhatsApp e textos exatos ainda não aprovados (spec §10):
// vivem em js/config.js marcados como placeholder/provisórios. Sem número
// configurado, o botão declara a pendência em vez de enviar (plano, Task 8).

import { WHATSAPP_NUMERO, TEXTOS } from '../config.js';
import { registrarEventoAnonimo } from './metricas.js';

function el(tag, classe, texto) {
  const node = document.createElement(tag);
  if (classe) node.className = classe;
  if (texto != null) node.textContent = texto;
  return node;
}

/**
 * Monta os três botões de ação dentro de `container`.
 * @param {HTMLElement} container
 * @param {string} resumoCurto resumo curto da simulação (texto puro)
 */
export function montarCompartilhamento(container, resumoCurto) {
  container.replaceChildren();

  const titulo = el('h3', null, 'Guardar ou enviar este resultado');
  const botoes = el('div', 'acoes-compartilhar');
  const aviso = el('p', 'aviso-acao');
  aviso.setAttribute('role', 'status');
  aviso.hidden = true;

  const mostrarAviso = (texto) => {
    aviso.textContent = texto;
    aviso.hidden = false;
  };

  // 1) WhatsApp — mensagem pré-preenchida e editável pelo visitante.
  const btnWhats = el('button', 'botao botao-whatsapp', 'Enviar resumo no WhatsApp');
  btnWhats.type = 'button';
  btnWhats.addEventListener('click', () => {
    registrarEventoAnonimo('clique_whatsapp');
    if (!WHATSAPP_NUMERO) {
      // Pendência declarada: nenhum número inventado, nenhum envio.
      mostrarAviso(
        'O WhatsApp de destino ainda não foi configurado nesta versão ([FALTA] número a definir). ' +
          'Use "Compartilhar" ou baixe o PDF do resumo por enquanto.',
      );
      return;
    }
    const mensagem = TEXTOS.whatsappMensagem.replace('{resumo}', resumoCurto);
    const url = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensagem)}`;
    window.open(url, '_blank', 'noopener');
  });

  // 2) Compartilhar — Web Share API com fallback de copiar texto + link.
  const btnCompartilhar = el('button', 'botao', 'Compartilhar a calculadora');
  btnCompartilhar.type = 'button';
  btnCompartilhar.addEventListener('click', async () => {
    registrarEventoAnonimo('compartilhar');
    const texto = TEXTOS.compartilharTexto.replace('{url}', window.location.href);
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Quanto Cobrar na Reforma Tributária',
          text: texto,
          url: window.location.href,
        });
        return;
      } catch {
        // Visitante cancelou ou o navegador recusou: cai para copiar.
      }
    }
    try {
      await navigator.clipboard.writeText(texto);
      mostrarAviso('Texto com o link copiado. É só colar onde quiser compartilhar.');
    } catch {
      mostrarAviso(`Copie e compartilhe: ${texto}`);
    }
  });

  // 3) PDF — impressão do resumo (premissas, versão do pacote e data vão no
  // resultado; o CSS de impressão esconde o fluxo e os botões).
  const btnPdf = el('button', 'botao', 'Baixar resumo em PDF');
  btnPdf.type = 'button';
  btnPdf.addEventListener('click', () => {
    registrarEventoAnonimo('baixar_pdf');
    window.print();
  });

  botoes.append(btnWhats, btnCompartilhar, btnPdf);
  container.append(titulo, botoes, aviso);
}
