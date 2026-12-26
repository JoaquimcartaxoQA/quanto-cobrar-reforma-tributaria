// Métricas de uso — DESLIGADAS (spec §11; plano, Task 8, Step 3).
//
// [FALTA] Ferramenta de medição ainda não escolhida (spec §14.2, item 9).
// Este é só o ponto de integração: nenhum dado é coletado, enviado ou
// armazenado enquanto METRICAS_ATIVAS for false.
//
// Quando uma ferramenta for escolhida e aprovada, ela só pode registrar uso
// ANÔNIMO (spec §11): simulações concluídas, por perfil, cliques no WhatsApp
// e compartilhamentos. Nunca nome, faturamento, preço, lucro ou resultado
// individual — métrica não identifica a pessoa e não envia análise ao
// WhatsApp. A escolha precisa respeitar: site estático sem backend, nenhum
// dado pessoal ou financeiro e a promessa de não armazenar dados do visitante.

export const METRICAS_ATIVAS = false;

/**
 * Registra um evento anônimo de uso (ex.: 'simulacao_concluida',
 * 'clique_whatsapp', 'compartilhar'). Hoje é um no-op documentado.
 * @param {string} _evento nome do evento anônimo
 * @param {object} [_detalhe] apenas dimensões anônimas (ex.: { perfil })
 */
export function registrarEventoAnonimo(_evento, _detalhe = {}) {
  if (!METRICAS_ATIVAS) return; // desligado: nenhum dado coletado
  // [FALTA] Integrar aqui a ferramenta aprovada, só com eventos anônimos.
}
