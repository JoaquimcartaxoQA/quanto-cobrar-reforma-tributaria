// Render do resultado (spec §6.2, §6.4, §7, §9.3) no layout aprovado em
// 2026-12-22: cartão principal (fixo no desktop) com preço sugerido,
// imposto IBS/CBS em destaque e checklist "o que fazer agora" logo abaixo;
// comparação de cenários/regimes em cartões na largura total; enquadramento,
// cenário alternativo, alertas, premissas e memória de cálculo recolhíveis.
//
// Imposto sempre explícito e em destaque: R$ e %, com composição CBS/IBS
// separados, redução aplicada e o motivo (Decisões 3 e 8). IR/INSS/ISS são
// estimativas separadas e ajustáveis, nunca somadas ao IBS/CBS. Premissas
// essenciais (data/período, motivo do imposto) ficam visíveis no cartão;
// a lista completa de premissas fica acessível nos detalhes.

import { ASSINATURA_SPEC_RAG } from '../config.js';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarBRL(valor) {
  return typeof valor === 'number' && Number.isFinite(valor) ? brl.format(valor) : '—';
}

export function formatarPct(fracao) {
  if (typeof fracao !== 'number' || !Number.isFinite(fracao)) return '—';
  // O motor pode entregar fração (0,105) ou percentual (10,5); normaliza.
  const pct = Math.abs(fracao) <= 1 ? fracao * 100 : fracao;
  return `${pct.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

function el(tag, classe, texto) {
  const node = document.createElement(tag);
  if (classe) node.className = classe;
  if (texto != null) node.textContent = texto;
  return node;
}

function listaDeTextos(itens, classe) {
  const ul = el('ul', classe);
  for (const item of itens ?? []) {
    const texto = typeof item === 'string' ? item : item?.texto ?? item?.detalhe ?? '';
    if (texto) ul.append(el('li', null, texto));
  }
  return ul;
}

function linha(rotulo, valor, classe) {
  const div = el('div', `linha-valor ${classe ?? ''}`.trim());
  div.append(el('span', 'rotulo', rotulo), el('span', 'valor', valor));
  return div;
}

/** Bloco recolhível (<details>) para não alongar a página. */
function recolhivel(titulo, ...conteudo) {
  const details = el('details', 'bloco recolhivel');
  const summary = el('summary');
  summary.append(el('h3', null, titulo));
  details.append(summary, ...conteudo.filter(Boolean));
  return details;
}

const ROTULOS_REGIME = {
  mei: 'MEI',
  nano: 'Nanoempreendedor',
  pf: 'Pessoa física contribuinte (CNPJ técnico)',
  simples_das: 'Simples Nacional dentro do DAS',
  simples_hibrido: 'Simples Nacional híbrido (IBS/CBS por fora)',
  presumido: 'Lucro Presumido / regime regular',
};

const ROTULOS_STATUS = {
  elegivel: 'Elegível',
  inelegivel: 'Não se aplica',
  confirmar: 'Confirmar',
};

function renderImposto(resultado) {
  const imp = resultado.imposto ?? {};
  const bloco = el('section', 'imposto-destaque');
  bloco.append(el('h3', null, 'Imposto IBS/CBS destacado'));

  const destaque = el('p', 'imposto-total');
  destaque.append(
    el('strong', null, formatarBRL(imp.total)),
    document.createTextNode(`  (${formatarPct(imp.aliquotaEfetiva)} sobre o valor do serviço)`),
  );
  bloco.append(destaque);

  bloco.append(
    linha('CBS', formatarBRL(imp.cbs)),
    linha('IBS', formatarBRL(imp.ibs)),
  );

  if (imp.reducao != null && Number(imp.reducao) > 0) {
    bloco.append(linha('Redução aplicada', formatarPct(imp.reducao)));
  }
  if (imp.motivo) bloco.append(el('p', 'motivo', imp.motivo));

  // Créditos, quando estimados, separados: destacado, crédito e líquido
  // (spec §3.4). Só aparecem se o motor os entregar.
  if (imp.credito != null || imp.creditos != null || imp.liquido != null) {
    bloco.append(
      linha('Crédito estimado de compras', formatarBRL(imp.credito ?? imp.creditos)),
      linha('Imposto líquido estimado', formatarBRL(imp.liquido)),
    );
  }

  bloco.append(
    el(
      'p',
      'nota',
      'O imposto destacado não é dinheiro livre de quem presta o serviço: ele é recolhido ' +
        'para o fisco (com o split payment, pode ser segregado já na liquidação do pagamento).',
    ),
  );
  return bloco;
}

/** Premissa de data/período visível no cartão (spec §9.3), compacta. */
function renderPeriodo(resultado, pacote) {
  const vigencia = pacote?.vigenciaCobranca ?? pacote?.vigencia_cobranca;
  const textoPeriodo =
    resultado.periodo === 'pre_vigencia'
      ? 'Janeiro–fevereiro de 2027: vale o regime vigente em 31/12/2026 — a cobrança nova de ' +
        'CBS/IBS ainda não começou neste período. Não precifique janeiro com imposto de março.'
      : 'A partir de março de 2027: cobrança de IBS/CBS conforme as alíquotas de 2027 desta simulação.';
  const bloco = el('div', 'periodo');
  bloco.append(el('p', 'premissa-data', textoPeriodo));

  // Premissa de data visível (spec §9.3), com a data vinda do pacote de
  // regras versionado — nunca cravada na interface (spec §9.2).
  if (vigencia) {
    const [ano, mes, dia] = String(vigencia).split('-');
    bloco.append(
      el(
        'p',
        'nota',
        `Premissa de data: cobrança IBS/CBS a partir de ${dia}/${mes}/${ano} ` +
          '(acordo homologado no STF em 21/12/2026; referendo no plenário físico pendente, sem data). ' +
          'Se a data mudar, o pacote de regras é atualizado e o resultado acompanha.',
      ),
    );
  }
  return bloco;
}

function renderElegibilidade(eleg) {
  if (!eleg) return null;
  const ul = el('ul', 'lista-regimes');
  for (const [regime, info] of Object.entries(eleg)) {
    const status = typeof info === 'string' ? info : info?.status;
    const motivo = typeof info === 'object' ? info?.motivo : null;
    const li = el('li', `regime status-${status ?? 'confirmar'}`);
    li.append(
      el('strong', null, `${ROTULOS_REGIME[regime] ?? regime}: `),
      el('span', 'status', ROTULOS_STATUS[status] ?? status ?? 'Confirmar'),
    );
    if (motivo) li.append(el('span', 'motivo', ` — ${motivo}`));
    ul.append(li);
  }
  return recolhivel(
    'Enquadramento provável',
    el(
      'p',
      'nota',
      'Regime inelegível nunca é oferecido; onde falta dado, mostramos "confirmar" em vez de assumir.',
    ),
    ul,
  );
}

function renderRegimeComparado(comp) {
  const card = el('article', 'regime-card');
  card.append(el('h4', null, comp.rotulo ?? ROTULOS_REGIME[comp.regime] ?? comp.regime ?? 'Regime'));
  if (comp.status) {
    const p = el('p', `regime status-${comp.status}`);
    p.append(el('span', 'status', ROTULOS_STATUS[comp.status] ?? comp.status));
    card.append(p);
  }
  if (comp.precoCliente != null) card.append(linha('Preço ao cliente', formatarBRL(comp.precoCliente)));
  if (comp.impostoTotal != null) {
    card.append(
      linha(
        'Imposto IBS/CBS',
        comp.aliquotaEfetiva != null
          ? `${formatarBRL(comp.impostoTotal)} (${formatarPct(comp.aliquotaEfetiva)})`
          : formatarBRL(comp.impostoTotal),
      ),
    );
  }
  if (comp.lucroEstimado != null) card.append(linha('Lucro estimado', formatarBRL(comp.lucroEstimado)));
  const credito = comp.creditoCliente;
  if (credito != null) {
    const valor = typeof credito === 'object' ? credito.valor : credito;
    if (valor != null) card.append(linha('Crédito para o cliente empresa', formatarBRL(valor)));
    if (typeof credito === 'object' && credito.motivo) {
      card.append(el('p', 'motivo', credito.motivo));
    }
  }
  // Custo completo: sem patronal/pró-labore/contabilidade informados, o
  // motor devolve total null — declaramos a falta, nunca inventamos padrão.
  const custo = comp.custoCompleto;
  if (custo && typeof custo === 'object' && custo.aplicavel) {
    card.append(
      linha(
        'Custo completo estimado',
        custo.total != null
          ? formatarBRL(custo.total)
          : 'não informado — preencha patronal, pró-labore e contabilidade nos ajustes opcionais',
      ),
    );
    if (comp.lucroAposCustoCompleto != null) {
      card.append(linha('Lucro após custo completo', formatarBRL(comp.lucroAposCustoCompleto)));
    }
  } else if (typeof custo === 'number') {
    card.append(linha('Custo completo estimado', formatarBRL(custo)));
  }
  const observacao = comp.motivoElegibilidade ?? comp.observacao ?? comp.motivo;
  if (observacao) card.append(el('p', 'motivo', observacao));
  return card;
}

function renderComparacao(comparacao) {
  const itens = Array.isArray(comparacao)
    ? comparacao
    : comparacao && typeof comparacao === 'object'
      ? Object.entries(comparacao).map(([regime, dados]) => ({ regime, ...dados }))
      : [];
  if (!itens.length) return null;

  const bloco = el('section', 'bloco comparacao');
  bloco.append(el('h3', null, 'Comparação de cenários e regimes'));
  bloco.append(
    el(
      'p',
      'nota',
      'Comparação com custo completo (patronal, pró-labore e contabilidade entram na conta) — ' +
        'nunca só a alíquota do DAS. Cliente pessoa física não recupera imposto; empresa do ' +
        'regime regular valoriza o crédito destacado.',
    ),
  );

  const grade = el('div', 'grade-cenarios');
  for (const item of itens) {
    if (!item || typeof item !== 'object') continue;
    // O motor entrega cada cenário com o resultado aninhado em `resultado`
    // (e a troca de regime com `comparacoes` por regime).
    const dados = item.resultado ?? item;
    const card = el('article', `cenario${item.comparacoes?.length ? ' cenario-largo' : ''}`);
    const titulo = item.titulo ?? ROTULOS_REGIME[item.regime] ?? item.nome ?? item.regime ?? 'Cenário';
    card.append(el('h4', null, titulo));
    if (item.status) {
      card.append(el('p', 'status', ROTULOS_STATUS[item.status] ?? item.status));
    }
    if (dados.erro) {
      card.append(el('p', 'motivo', dados.erro));
    } else {
      if (dados.precoCliente != null) {
        card.append(el('p', 'preco-cenario', formatarBRL(dados.precoCliente)));
        card.append(linha('Preço ao cliente', formatarBRL(dados.precoCliente)));
      }
      const impTotal = dados.imposto?.total ?? dados.impostoTotal;
      const impAliq = dados.imposto?.aliquotaEfetiva ?? dados.aliquotaEfetiva;
      if (impTotal != null) {
        card.append(
          linha(
            'Imposto IBS/CBS',
            impAliq != null ? `${formatarBRL(impTotal)} (${formatarPct(impAliq)})` : formatarBRL(impTotal),
          ),
        );
      }
      if (dados.lucroEstimado != null) card.append(linha('Lucro estimado', formatarBRL(dados.lucroEstimado)));
    }
    const observacao = item.descricao ?? item.observacao ?? item.motivo;
    if (observacao) card.append(el('p', 'motivo', observacao));

    if (item.comparacoes?.length) {
      const gradeRegimes = el('div', 'grade-regimes');
      for (const comp of item.comparacoes) gradeRegimes.append(renderRegimeComparado(comp));
      card.append(gradeRegimes);
    }
    if (item.regimesInelegiveis?.length) {
      const nomes = item.regimesInelegiveis
        .map((r) => (typeof r === 'string' ? ROTULOS_REGIME[r] ?? r : r?.rotulo ?? ROTULOS_REGIME[r?.regime] ?? r?.regime))
        .filter(Boolean);
      if (nomes.length) {
        card.append(el('p', 'nota', `Não se aplicam neste caso: ${nomes.join('; ')}.`));
      }
    }
    grade.append(card);
  }
  bloco.append(grade);
  return bloco;
}

function renderChecklist(itens) {
  if (!itens?.length) return null;
  const bloco = el('section', 'checklist');
  bloco.append(el('h3', null, 'O que fazer agora'));
  bloco.append(
    el(
      'p',
      'nota',
      'Orientação prática de próximos passos — não é aconselhamento jurídico nem contábil. ' +
        'Confirme cada item na prefeitura/com contador antes de agir.',
    ),
  );
  const ol = el('ol', 'lista-checklist');
  for (const item of itens) {
    const li = el('li');
    li.append(el('strong', null, item.titulo ?? 'Providência'));
    if (item.detalhe) li.append(el('p', null, item.detalhe));
    if (item.premissa) li.append(el('p', 'premissa', `Premissa: ${item.premissa}`));
    ol.append(li);
  }
  bloco.append(ol);
  return bloco;
}

function renderMemoria(entrada, pacote) {
  const versao = pacote?.versao ?? pacote?.version ?? 'não informada pelo pacote';
  const vigencia = pacote?.vigenciaCobranca ?? pacote?.vigencia_cobranca ?? '—';
  const hoje = new Date().toLocaleDateString('pt-BR');
  return recolhivel(
    'Memória de cálculo',
    linha('Data da simulação', hoje),
    linha('Versão do pacote de regras', String(versao)),
    linha('Vigência da cobrança (pacote)', String(vigencia)),
    linha('Data do serviço simulado', entrada?.dataServico ?? '—'),
    linha('Receita anual total informada', formatarBRL(entrada?.receitaAnual)),
    el(
      'p',
      'nota',
      `Spec-fonte indexada no RAG (assinatura ${ASSINATURA_SPEC_RAG}). ` +
        'Simulador educacional de precificação: não é calculadora oficial e não é ' +
        'aconselhamento jurídico nem contábil. Confirme o enquadramento com seu contador.',
    ),
  );
}

/** Barra fixa do celular: preço + imposto sempre visíveis (index.html). */
function atualizarBarraMobile(resultado) {
  const barra = document.querySelector('#barra-mobile');
  if (!barra) return;
  const rotulo = barra.querySelector('.barra-rotulo');
  const preco = barra.querySelector('#barra-preco');
  const imposto = barra.querySelector('#barra-imposto');
  barra.hidden = false;
  if (rotulo) rotulo.textContent = 'Preço sugerido';
  if (!resultado || resultado.erro) {
    if (preco) preco.textContent = '—';
    if (imposto) imposto.textContent = 'Confira os valores informados';
    return;
  }
  const imp = resultado.imposto ?? {};
  if (preco) preco.textContent = formatarBRL(resultado.precoCliente);
  if (imposto) {
    imposto.textContent =
      imp.total != null
        ? `IBS/CBS ${formatarBRL(imp.total)} (${formatarPct(imp.aliquotaEfetiva)})`
        : '';
  }
}

/**
 * Renderiza o resultado no layout de duas colunas.
 * @param {HTMLElement} container cartão principal (preço, imposto, checklist)
 * @param {{entrada:object, resultado:object, elegibilidade:object,
 *          comparacao:*, checklistItens:Array, pacote:object}} dados
 * @param {{comparacao?:HTMLElement, detalhes?:HTMLElement}} [extras]
 *        áreas de largura total; sem elas, tudo vai para `container`.
 */
export function renderizarResultado(
  container,
  { entrada, resultado, elegibilidade: eleg, comparacao, checklistItens, pacote },
  extras = {},
) {
  container.replaceChildren();
  extras.comparacao?.replaceChildren();
  extras.detalhes?.replaceChildren();
  atualizarBarraMobile(resultado);

  if (!resultado || resultado.erro) {
    const bloco = el('section', 'cartao-resultado erro');
    bloco.setAttribute('role', 'alert');
    bloco.append(
      el('h2', null, 'Não deu para calcular com esses dados'),
      el('p', null, resultado?.mensagem ?? (typeof resultado?.erro === 'string' && resultado.erro !== 'entrada_invalida' ? resultado.erro : 'Confira os valores informados e tente de novo.')),
    );
    container.append(bloco);
    return;
  }

  // Cartão principal: preço, imposto destacado, premissa de período e
  // checklist logo abaixo — tudo na coluna fixa do desktop.
  const cartao = el('article', 'cartao-resultado');
  cartao.setAttribute('aria-live', 'polite');
  cartao.append(
    el('h2', null, 'Seu resultado'),
    el('h3', null, entrada?.modo === 'manter_preco' ? 'Mantendo seu preço atual' : 'Preço sugerido ao cliente'),
    el('p', 'preco-total', formatarBRL(resultado.precoCliente)),
    linha('Valor que fica para o serviço (antes do IBS/CBS)', formatarBRL(resultado.valorServico)),
    linha('Lucro estimado', formatarBRL(resultado.lucroEstimado)),
  );
  if (entrada?.modo === 'manter_preco') {
    cartao.append(
      el(
        'p',
        'nota',
        'Com o preço travado, o imposto sai da base do serviço — é essa erosão que aparece ' +
          'no valor que fica para o serviço e no lucro estimado.',
      ),
    );
  }
  cartao.append(renderImposto(resultado), renderPeriodo(resultado, pacote));
  const blocoChecklist = renderChecklist(checklistItens);
  if (blocoChecklist) cartao.append(blocoChecklist);
  container.append(cartao);

  // Comparação em cartões, largura total abaixo das duas colunas.
  const blocoComp = renderComparacao(comparacao);
  if (blocoComp) (extras.comparacao ?? container).append(blocoComp);

  // Detalhes recolhíveis: cenário alternativo, enquadramento, alertas,
  // premissas completas e memória de cálculo.
  const detalhes = [];
  if (resultado.cenarioAlternativo) {
    const alt = resultado.cenarioAlternativo;
    const conteudo = [
      el(
        'p',
        'nota',
        'A classificação deste serviço é ambígua: o resultado principal usa o cenário ' +
          'conservador. O alternativo abaixo só vale se a classificação se confirmar — ' +
          'confirme com seu contador antes de precificar por ele.',
      ),
    ];
    if (alt.precoCliente != null) conteudo.push(linha('Preço ao cliente (alternativo)', formatarBRL(alt.precoCliente)));
    if (alt.imposto?.total != null) {
      conteudo.push(
        linha(
          'Imposto IBS/CBS (alternativo)',
          `${formatarBRL(alt.imposto.total)} (${formatarPct(alt.imposto.aliquotaEfetiva)})`,
        ),
      );
    }
    if (alt.lucroEstimado != null) conteudo.push(linha('Lucro estimado (alternativo)', formatarBRL(alt.lucroEstimado)));
    // Alerta de classificação do alternativo (spec §4.1: 60% só com
    // alerta de educação desportiva/NBS) precisa aparecer no próprio
    // bloco do alternativo, não só no checklist.
    if (alt.alerta) conteudo.push(el('p', 'motivo', alt.alerta));
    const motivo = alt.imposto?.motivo ?? alt.motivo ?? alt.observacao;
    if (motivo) conteudo.push(el('p', 'motivo', motivo));
    if (alt.premissas?.length) conteudo.push(listaDeTextos(alt.premissas, 'premissas'));
    detalhes.push(recolhivel('Cenário alternativo de classificação', ...conteudo));
  }

  const blocoEleg = renderElegibilidade(eleg);
  if (blocoEleg) detalhes.push(blocoEleg);

  if (resultado.alertas?.length) {
    detalhes.push(
      recolhivel('Alertas de enquadramento', listaDeTextos(resultado.alertas, 'alertas')),
    );
  }

  if (resultado.premissas?.length) {
    detalhes.push(
      recolhivel('Premissas desta simulação', listaDeTextos(resultado.premissas, 'premissas')),
    );
  }

  detalhes.push(renderMemoria(entrada, pacote));

  const gradeDetalhes = el('div', 'grade-detalhes');
  gradeDetalhes.append(...detalhes);
  (extras.detalhes ?? container).append(gradeDetalhes);
}

/**
 * Estado neutro (zerado/incompleto): nenhum preço, imposto, checklist
 * ou comparação — só a orientação para preencher e calcular. A barra
 * fixa do celular também fica neutra, sem resíduo do cálculo anterior.
 * @param {HTMLElement} container cartão principal
 * @param {string[]} faltando o que ainda falta preencher
 * @param {{comparacao?:HTMLElement, detalhes?:HTMLElement}} [extras]
 */
export function renderizarResultadoNeutro(container, faltando = [], extras = {}) {
  container.replaceChildren();
  extras.comparacao?.replaceChildren();
  extras.detalhes?.replaceChildren();

  const barra = document.querySelector('#barra-mobile');
  if (barra) {
    barra.hidden = false;
    const rotulo = barra.querySelector('.barra-rotulo');
    const preco = barra.querySelector('#barra-preco');
    const imposto = barra.querySelector('#barra-imposto');
    if (rotulo) rotulo.textContent = 'Nova simulação';
    if (preco) preco.textContent = '—';
    if (imposto) imposto.textContent = 'Preencha as perguntas para calcular';
  }

  const cartao = el('article', 'cartao-resultado neutro');
  cartao.setAttribute('aria-live', 'polite');
  cartao.append(
    el('h2', null, 'Nova simulação'),
    el('p', 'preco-total', '—'),
    el(
      'p',
      null,
      'Preencha as perguntas ao lado e clique em "Ver quanto cobrar" para ver o preço ' +
        'sugerido e o imposto IBS/CBS. Nenhum valor foi suposto por você.',
    ),
  );
  if (faltando.length) {
    cartao.append(el('p', 'nota', 'Ainda falta informar:'));
    cartao.append(listaDeTextos(faltando, 'lista-faltando'));
  }
  container.append(cartao);
}

/** Resumo curto em texto puro para WhatsApp/compartilhar (spec §10). */
export function resumoCurto(entrada, resultado, pacote) {
  if (!resultado || resultado.erro) return 'Simulação sem resultado válido.';
  const imp = resultado.imposto ?? {};
  const linhas = [
    `Preço ao cliente: ${formatarBRL(resultado.precoCliente)}`,
    `Imposto IBS/CBS destacado: ${formatarBRL(imp.total)} (${formatarPct(imp.aliquotaEfetiva)})`,
    `Valor do serviço: ${formatarBRL(resultado.valorServico)}`,
    `Lucro estimado: ${formatarBRL(resultado.lucroEstimado)}`,
    `Período: ${resultado.periodo === 'pre_vigencia' ? 'jan–fev/2027 (regime atual)' : 'a partir de mar/2027 (IBS/CBS)'}`,
    `Pacote de regras: ${pacote?.versao ?? '—'} · Simulação educacional, confirmar com contador.`,
  ];
  return linhas.join('\n');
}
