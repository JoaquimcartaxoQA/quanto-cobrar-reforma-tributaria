// Fluxo de uso (spec §8): 5 perguntas essenciais, resultado ao digitar
// (layout aprovado em 2026-12-22, com exemplo pré-preenchido editável só
// na primeira abertura) e refinamento opcional recolhido em "ajustes
// opcionais". "Nova simulação" zera TUDO de verdade (decisão de Joaquim
// em 2026-12-22, substituindo a restauração do exemplo): nenhum valor
// suposto nem o cálculo anterior permanecem.
// Sem login, sem pedir contato antes do resultado (Decisão 2). A entrada fala
// a língua de cada profissão (Decisão 10) — perfil e tipo de serviço que a
// pessoa vende, não jargão tributário.
//
// Contrato do motor (módulos ES, implementação do Kakaroto):
//   calcular(entrada, PACOTE_2027), elegibilidade(entrada, PACOTE_2027),
//   compararRegimes(entrada, PACOTE_2027), checklist(entrada, PACOTE_2027)

import { PACOTE_2027 } from '../regras/pacote-2027.js';
import { calcular } from '../motor/calculo.js';
import { elegibilidade } from '../motor/elegibilidade.js';
import { compararRegimes } from '../motor/cenarios.js';
import { checklist } from '../motor/checklist.js';
import { renderizarResultado, renderizarResultadoNeutro, resumoCurto } from './resultado.js';
import { montarCompartilhamento } from './compartilhar.js';
import { registrarEventoAnonimo } from './metricas.js';

// Perfis do MVP (spec §1.3) e tipos de serviço na língua de cada profissão.
// No personal, a pergunta de classificação é obrigatória e nunca assume a
// redução de 60% automaticamente (spec §4.1).
const PERFIS = {
  personal: {
    rotulo: 'Personal trainer / profissional de educação física',
    perguntaServico: 'O que você vende?',
    servicos: {
      acompanhamento_treino: 'Acompanhamento e orientação de treino (personal, musculação)',
      aula_modalidade: 'Aula de modalidade esportiva (natação, artes marciais, ioga…)',
      acesso_academia: 'Plano ou acesso de academia',
      consultoria_online: 'Consultoria online de treino',
    },
  },
  nutricionista: {
    rotulo: 'Nutricionista',
    perguntaServico: 'O que você vende?',
    servicos: {
      consulta: 'Consulta nutricional',
      acompanhamento: 'Acompanhamento nutricional (plano alimentar e retornos)',
      consultoria_online: 'Consultoria nutricional online',
    },
  },
  social_media: {
    rotulo: 'Social media / marketing digital',
    perguntaServico: 'O que você vende?',
    servicos: {
      gestao_redes: 'Gestão de redes sociais de clientes',
      producao_conteudo: 'Produção de conteúdo (posts, vídeos, design)',
      publicidade: 'Publicidade e campanhas (tráfego pago, anúncios)',
      consultoria: 'Consultoria de marketing digital',
    },
  },
  tecnologia: {
    rotulo: 'Tecnologia — software, Q.A., IA e automação',
    perguntaServico: 'O que você vende?',
    servicos: {
      desenvolvimento_software: 'Desenvolvimento de software / sistemas',
      qa_testes: 'Q.A. e testes de software',
      ia_automacao: 'IA e automação para empresas',
      consultoria_tecnica: 'Consultoria técnica',
    },
  },
};

// "Não sei" é resposta válida (spec §8.2, pergunta 2): o motor trabalha com
// enquadramento provável e premissas visíveis.
const REGIMES = {
  nao_sei: 'Não sei / ainda não me formalizei',
  pf: 'Pessoa física (autônomo, carnê-leão)',
  mei: 'MEI',
  nano: 'Nanoempreendedor',
  simples_das: 'Simples Nacional (tudo dentro do DAS)',
  simples_hibrido: 'Simples Nacional híbrido (IBS/CBS por fora)',
  presumido: 'Lucro Presumido / regime regular',
};

// Fontes de renda além do serviço principal (spec §5.4): a receita anual
// total soma todas as fontes para as travas de elegibilidade.
const FONTES_ADICIONAIS = {
  palestras: 'Palestras',
  aulas: 'Aulas',
  cursos: 'Cursos',
  livros: 'Livros',
};

// Refinamento opcional (spec §8.3): campos nascem VAZIOS — valor padrão de
// refinamento não consta das fontes ([FALTA]); vazio = não informado, e o
// resultado declara a premissa usada. IR/INSS/ISS são estimativas separadas
// e ajustáveis, nunca somadas ao IBS/CBS (spec §6.2).
const CAMPOS_REFINAMENTO = [
  ['custos', 'Custos diretos do serviço (R$)', 'Material, aluguel, ferramentas ligados a este serviço.'],
  ['taxas', 'Taxas de cartão/Pix/boleto (R$)', 'Quanto a forma de pagamento consome deste preço.'],
  ['creditos', 'Compras com nota que geram crédito (R$)', 'Material/insumos com documento fiscal — crédito potencial no regime regular.'],
  ['iss', 'ISS estimado (R$)', 'ISS municipal continua em 2027–2028; confirme o valor no seu município.'],
  ['ir', 'IR estimado (R$)', 'Estimativa separada e ajustável — não é somada ao IBS/CBS.'],
  ['inss', 'INSS estimado (R$)', 'Estimativa separada e ajustável — não é somada ao IBS/CBS.'],
  ['folha', 'Folha/pró-labore para o Fator R (R$)', 'Para quem está no Simples: folha e pró-labore mudam anexo e conta.'],
  ['receitaAcumulada12', 'Receita acumulada de 12 meses (R$)', 'Para o Simples: define faixa e anexo.'],
  ['patronal', 'INSS patronal estimado (R$)', 'Entra na comparação PF vs. PJ com custo completo.'],
  ['proLabore', 'Pró-labore (R$)', 'Entra na comparação PF vs. PJ com custo completo.'],
  ['contabilidade', 'Contabilidade mensal (R$)', 'Entra na comparação PF vs. PJ com custo completo.'],
];

function el(tag, classe, texto) {
  const node = document.createElement(tag);
  if (classe) node.className = classe;
  if (texto != null) node.textContent = texto;
  return node;
}

function campoDinheiro(id, rotulo, ajuda) {
  const wrap = el('div', 'campo');
  const label = el('label', null, rotulo);
  label.htmlFor = id;
  const input = document.createElement('input');
  input.id = id;
  input.name = id;
  input.type = 'number';
  input.inputMode = 'decimal';
  input.min = '0';
  input.step = 'any';
  input.placeholder = '0,00';
  // Sem restauração de formulário do navegador: ao atualizar a página, o
  // estado (exemplo na primeira abertura, zerado depois de "Nova
  // simulação") é reaplicado em vez de o navegador trazer de volta o
  // último cálculo digitado.
  input.autocomplete = 'off';
  wrap.append(label, input);
  if (ajuda) wrap.append(el('p', 'ajuda', ajuda));
  return wrap;
}

function campoSelecao(id, rotulo, opcoes, ajuda, placeholder) {
  const wrap = el('div', 'campo');
  const label = el('label', null, rotulo);
  label.htmlFor = id;
  const select = document.createElement('select');
  select.id = id;
  select.name = id;
  select.autocomplete = 'off';
  if (placeholder) {
    // Opção neutra "Selecione...": é o estado zerado — nenhuma escolha
    // suposta em nome da pessoa.
    const opcaoNeutra = document.createElement('option');
    opcaoNeutra.value = '';
    opcaoNeutra.textContent = placeholder;
    select.append(opcaoNeutra);
  }
  for (const [valor, texto] of Object.entries(opcoes)) {
    const option = document.createElement('option');
    option.value = valor;
    option.textContent = texto;
    select.append(option);
  }
  wrap.append(label, select);
  if (ajuda) wrap.append(el('p', 'ajuda', ajuda));
  return { wrap, select };
}

function numeroOuNull(input) {
  if (!input || input.value.trim() === '') return null;
  const valor = Number(input.value.replace(',', '.'));
  return Number.isFinite(valor) ? valor : null;
}

function pergunta(numero, titulo, ajuda) {
  const fieldset = el('fieldset', 'pergunta');
  fieldset.append(el('legend', null, `${numero}. ${titulo}`));
  if (ajuda) fieldset.append(el('p', 'ajuda', ajuda));
  return fieldset;
}

/**
 * Monta o fluxo de 5 perguntas + refinamento e liga ao motor.
 * Espera na página: #fluxo, #resultado, #refinamento, #compartilhar.
 */
export function montarFluxo() {
  const raiz = document.querySelector('#fluxo');
  const areaResultado = document.querySelector('#resultado');
  const areaRefinamento = document.querySelector('#refinamento');
  const areaCompartilhar = document.querySelector('#compartilhar');
  const areaComparacao = document.querySelector('#comparacao');
  const areaDetalhes = document.querySelector('#detalhes-resultado');
  if (!raiz || !areaResultado) return;

  const form = el('form', 'fluxo-form');
  form.noValidate = false;
  form.autocomplete = 'off';

  // Pergunta 1 — perfil e tipo de serviço (com classificação do personal).
  const p1 = pergunta(1, 'Qual é a sua profissão?', 'Escolha como você se reconhece — sem jargão tributário.');
  const perfil = campoSelecao(
    'perfil',
    'Profissão',
    Object.fromEntries(Object.entries(PERFIS).map(([k, v]) => [k, v.rotulo])),
    null,
    'Selecione sua profissão...',
  );
  const servico = campoSelecao(
    'tipoServico',
    PERFIS.personal.perguntaServico,
    {},
    null,
    'Selecione primeiro a profissão',
  );
  const atualizarServicos = () => {
    const dados = PERFIS[perfil.select.value];
    if (!dados) {
      // Sem profissão escolhida não há serviço a supor: campo neutro e
      // desabilitado até a pessoa escolher a profissão.
      const opcaoNeutra = document.createElement('option');
      opcaoNeutra.value = '';
      opcaoNeutra.textContent = 'Selecione primeiro a profissão';
      servico.select.replaceChildren(opcaoNeutra);
      servico.select.value = '';
      servico.select.disabled = true;
      return;
    }
    servico.select.disabled = false;
    servico.select.replaceChildren(
      ...Object.entries(dados.servicos).map(([valor, texto]) => {
        const option = document.createElement('option');
        option.value = valor;
        option.textContent = texto;
        return option;
      }),
    );
    // Ao escolher a profissão, o primeiro serviço dela fica selecionado
    // à vista (editável, classificação conservadora) — padrão declarado,
    // nunca um valor escondido.
    servico.select.value = Object.keys(dados.servicos)[0];
  };
  perfil.select.addEventListener('change', atualizarServicos);
  p1.append(perfil.wrap, servico.wrap);

  // Pergunta 2 — regime atual ou "não sei".
  const p2 = pergunta(
    2,
    'Como você trabalha hoje?',
    'Se não souber, escolha "não sei": mostramos o enquadramento provável e as premissas.',
  );
  const regime = campoSelecao('regime', 'Seu regime hoje', REGIMES);
  // Trava de elegibilidade na oferta (spec §5.2, §13: nenhum regime
  // inelegível oferecido): os quatro perfis do MVP não são MEI/nano pelo
  // nome da profissão (tecnologia: [FALTA] a confirmar, spec §4.4), então
  // as opções ficam visíveis para educação, mas desabilitadas — sem
  // preço de nano com imposto zero para quem não pode ser nano.
  for (const opcao of regime.select.options) {
    if (opcao.value === 'mei' || opcao.value === 'nano') {
      opcao.disabled = true;
      opcao.textContent += ' — não se aplica a estes perfis';
    }
  }
  p2.append(regime.wrap);

  // Pergunta 3 — receita anual total, somando todas as fontes.
  const p3 = pergunta(
    3,
    'Quanto você fatura por ano, somando tudo?',
    'Some todas as fontes: serviço principal, palestras, aulas, cursos e livros. ' +
      'É a soma que vale para os limites de MEI, nano e Simples.',
  );
  p3.append(campoDinheiro('receitaPrincipal', 'Serviço principal (R$/ano)'));
  const detalhesFontes = el('details', 'fontes-adicionais');
  detalhesFontes.append(el('summary', null, 'Tenho outras fontes de renda (palestras, aulas, cursos, livros)'));
  for (const [tipo, rotulo] of Object.entries(FONTES_ADICIONAIS)) {
    detalhesFontes.append(campoDinheiro(`fonte-${tipo}`, `${rotulo} (R$/ano)`));
  }
  const totalFontes = el('p', 'total-fontes');
  totalFontes.setAttribute('aria-live', 'polite');
  p3.append(detalhesFontes, totalFontes);

  const lerFontes = () => {
    const fontes = [];
    const principal = numeroOuNull(form.querySelector('#receitaPrincipal'));
    if (principal != null) fontes.push({ tipo: 'servico_principal', valor: principal, valorAnual: principal });
    for (const tipo of Object.keys(FONTES_ADICIONAIS)) {
      const valor = numeroOuNull(form.querySelector(`#fonte-${tipo}`));
      if (valor != null && valor > 0) fontes.push({ tipo, valor, valorAnual: valor });
    }
    return fontes;
  };
  const atualizarTotal = () => {
    const total = lerFontes().reduce((soma, f) => soma + f.valor, 0);
    totalFontes.textContent = total > 0
      ? `Receita anual total somando as fontes: ${total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`
      : '';
  };
  p3.addEventListener('input', atualizarTotal);

  // Pergunta 4 — modo e lucro desejado ou preço atual (spec §6.1).
  const p4 = pergunta(4, 'Quanto você quer que sobre?');
  const modos = el('div', 'campo modos');
  const opcoesModo = [
    ['lucro_desejado', 'Quero que sobre um lucro certo — calcule quanto cobrar'],
    ['manter_preco', 'Quero manter meu preço atual — mostre quanto sobra'],
  ];
  for (const [valor, texto] of opcoesModo) {
    const label = el('label', 'opcao-radio');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'modo';
    radio.autocomplete = 'off';
    radio.value = valor;
    if (valor === 'lucro_desejado') radio.checked = true;
    label.append(radio, document.createTextNode(` ${texto}`));
    modos.append(label);
  }
  const campoLucro = campoDinheiro('lucroDesejado', 'Lucro que você quer que sobre neste serviço (R$)');
  const campoPreco = campoDinheiro('precoAtual', 'Preço que você cobra hoje por este serviço (R$)');
  campoPreco.hidden = true;
  modos.addEventListener('change', () => {
    const modo = form.querySelector('input[name="modo"]:checked')?.value;
    campoLucro.hidden = modo !== 'lucro_desejado';
    campoPreco.hidden = modo !== 'manter_preco';
  });
  // Data do serviço: define o período (jan–fev/2027 vs. a partir de
  // mar/2027, spec §9.3). Nasce na vigência do pacote de regras — dado
  // versionado, não data cravada na interface (spec §9.2).
  const campoData = el('div', 'campo');
  const labelData = el('label', null, 'Quando você vai prestar esse serviço?');
  labelData.htmlFor = 'dataServico';
  const inputData = document.createElement('input');
  inputData.id = 'dataServico';
  inputData.name = 'dataServico';
  inputData.type = 'date';
  inputData.autocomplete = 'off';
  inputData.value = PACOTE_2027?.vigenciaCobranca ?? PACOTE_2027?.vigencia_cobranca ?? '';
  campoData.append(
    labelData,
    inputData,
    el(
      'p',
      'ajuda',
      'Em janeiro–fevereiro de 2027 ainda vale o regime atual; a cobrança nova de IBS/CBS ' +
        'começa em março de 2027 (premissa exibida no resultado).',
    ),
  );
  p4.append(modos, campoLucro, campoPreco, campoData);

  // Pergunta 5 — cliente pessoa física ou empresa.
  const p5 = pergunta(
    5,
    'Quem paga pelo seu serviço?',
    'Empresa do regime regular aproveita o crédito do imposto destacado; pessoa física, não. ' +
      'Isso muda a comparação de regimes.',
  );
  const cliente = campoSelecao('cliente', 'Seu cliente é', {
    pf: 'Pessoa física',
    empresa: 'Empresa',
  }, null, 'Selecione...');
  const clienteRegime = campoSelecao('clienteRegime', 'Se for empresa, qual é o regime dela?', {
    nao_sei: 'Não sei',
    simples_das: 'Simples Nacional (dentro do DAS)',
    simples_hibrido: 'Simples Nacional híbrido',
    presumido: 'Lucro Presumido / regime regular',
    mei: 'MEI',
  });
  clienteRegime.wrap.hidden = true;
  cliente.select.addEventListener('change', () => {
    clienteRegime.wrap.hidden = cliente.select.value !== 'empresa';
  });
  p5.append(cliente.wrap, clienteRegime.wrap);

  const botao = el('button', 'botao botao-calcular', 'Ver quanto cobrar');
  botao.type = 'submit';

  // Exemplo pré-preenchido ao abrir (layout aprovado em 2026-12-22):
  // personal trainer, R$ 60.000/ano, lucro desejado de R$ 330, cliente
  // pessoa física e data do serviço na vigência do pacote de regras
  // (2027-03-01) — preço esperado de R$ 354,25. É só um exemplo editável:
  // o resultado atualiza ao digitar, sem depender do botão.
  const TEXTO_AVISO_EXEMPLO =
    'Exemplo preenchido — troque pelos seus números. O resultado atualiza ao digitar.';
  const avisoExemplo = el('p', 'aviso-exemplo', TEXTO_AVISO_EXEMPLO);
  avisoExemplo.id = 'aviso-exemplo';
  avisoExemplo.setAttribute('role', 'note');
  // Botão "Nova simulação" no topo do fluxo (acesso imediato também no
  // celular, antes de rolar); o mesmo botão existe acima do cartão de
  // resultado fixo (index.html). Ambos zeram tudo sem recarregar.
  const botaoNovaTopo = el('button', 'botao botao-nova-simulacao', 'Nova simulação');
  botaoNovaTopo.type = 'button';
  const linhaExemplo = el('div', 'linha-exemplo');
  linhaExemplo.append(avisoExemplo, botaoNovaTopo);
  form.append(linhaExemplo, p1, p2, p3, p4, p5, botao);
  raiz.replaceChildren(form);

  // Refinamento opcional (spec §8.3) recolhido em "ajustes opcionais":
  // não alonga a página nem compete com as 5 perguntas. Campos vazios =
  // não informado (premissa declarada).
  let formRefinamento = null;
  let detalhesAjustes = null;
  const montarRefinamento = (recalcular) => {
    if (!areaRefinamento || formRefinamento) return;
    formRefinamento = el('form', 'refinamento-form');
    formRefinamento.autocomplete = 'off';
    const detalhes = el('details', 'ajustes-opcionais');
    detalhesAjustes = detalhes;
    detalhes.append(el('summary', null, 'Ajustes opcionais — refinar a conta'));
    const fieldset = el('fieldset', 'pergunta');
    fieldset.append(
      el('legend', null, 'Refinar a conta (opcional)'),
      el(
        'p',
        'ajuda',
        'Custos e ajustes finos entram só agora, depois do primeiro resultado. ' +
          'Deixe vazio o que não souber: campo vazio é "não informado" e o resultado ' +
          'declara a premissa usada — nenhum padrão silencioso.',
      ),
    );
    for (const [id, rotulo, ajuda] of CAMPOS_REFINAMENTO) {
      fieldset.append(campoDinheiro(`ref-${id}`, rotulo, ajuda));
    }
    const btn = el('button', 'botao', 'Recalcular com o refinamento');
    btn.type = 'submit';
    detalhes.append(fieldset, btn);
    formRefinamento.append(detalhes);
    formRefinamento.addEventListener('submit', (evento) => {
      evento.preventDefault();
      recalcular();
    });
    // Ao digitar nos ajustes, o resultado também atualiza (debounce curto).
    formRefinamento.addEventListener('input', agendarRecalculo);
    formRefinamento.addEventListener('change', agendarRecalculo);
    areaRefinamento.replaceChildren(formRefinamento);
  };

  const lerRefinamento = () => {
    const refinamento = {};
    for (const [id] of CAMPOS_REFINAMENTO) {
      refinamento[id] = formRefinamento
        ? numeroOuNull(formRefinamento.querySelector(`#ref-${id}`))
        : null;
    }
    return refinamento;
  };

  const executar = ({ rolar = false, registrar = false } = {}) => {
    // Estado zerado/incompleto: sem profissão, sem cliente ou sem
    // lucro/preço não há cálculo a mostrar — cartão neutro orientando o
    // preenchimento, nunca preço com valor suposto nem resíduo do
    // cálculo anterior. Valor zero/negativo continua sendo erro
    // declarado do motor (a pessoa digitou algo inválido).
    const modoAtual = form.querySelector('input[name="modo"]:checked')?.value ?? 'lucro_desejado';
    const alvoAtual = numeroOuNull(
      form.querySelector(modoAtual === 'manter_preco' ? '#precoAtual' : '#lucroDesejado'),
    );
    const faltando = [];
    if (!perfil.select.value) faltando.push(['sua profissão', perfil.select]);
    if (!cliente.select.value) faltando.push(['quem paga pelo serviço (pessoa física ou empresa)', cliente.select]);
    if (alvoAtual == null) {
      faltando.push([
        modoAtual === 'manter_preco' ? 'o preço que você cobra hoje' : 'o lucro que você quer que sobre',
        form.querySelector(modoAtual === 'manter_preco' ? '#precoAtual' : '#lucroDesejado'),
      ]);
    }
    if (faltando.length) {
      renderizarResultadoNeutro(
        areaResultado,
        faltando.map(([texto]) => texto),
        { comparacao: areaComparacao, detalhes: areaDetalhes },
      );
      if (areaCompartilhar) areaCompartilhar.replaceChildren();
      if (rolar) faltando[0][1]?.focus();
      return;
    }
    const fontes = lerFontes();
    const modo = form.querySelector('input[name="modo"]:checked')?.value ?? 'lucro_desejado';
    const entrada = {
      perfil: perfil.select.value,
      tipoServico: servico.select.value,
      regime: regime.select.value,
      receitaAnual: fontes.reduce((soma, f) => soma + f.valor, 0),
      fontes,
      modo,
      lucroDesejado: numeroOuNull(form.querySelector('#lucroDesejado')),
      precoAtual: numeroOuNull(form.querySelector('#precoAtual')),
      cliente: cliente.select.value,
      clienteRegime: cliente.select.value === 'empresa' ? clienteRegime.select.value : null,
      dataServico: inputData.value || null,
      refinamento: lerRefinamento(),
    };

    let resultado;
    let eleg = null;
    let comparacao = null;
    let itensChecklist = [];
    try {
      resultado = calcular(entrada, PACOTE_2027);
      if (resultado && !resultado.erro) {
        eleg = elegibilidade(entrada, PACOTE_2027);
        comparacao = compararRegimes(entrada, PACOTE_2027);
        itensChecklist = checklist(entrada, PACOTE_2027);
      }
    } catch (erro) {
      resultado = { erro: `Não foi possível calcular: ${erro?.message ?? erro}` };
    }

    renderizarResultado(
      areaResultado,
      {
        entrada,
        resultado,
        elegibilidade: eleg,
        comparacao,
        checklistItens: itensChecklist,
        pacote: PACOTE_2027,
      },
      { comparacao: areaComparacao, detalhes: areaDetalhes },
    );

    if (resultado && !resultado.erro) {
      // Métrica anônima só na ação explícita do botão — nunca a cada tecla.
      if (registrar) registrarEventoAnonimo('simulacao_concluida', { perfil: entrada.perfil });
      if (areaCompartilhar) {
        montarCompartilhamento(areaCompartilhar, resumoCurto(entrada, resultado, PACOTE_2027));
      }
    } else if (areaCompartilhar) {
      // Sem resíduo: erro não mantém botões com o resumo da simulação anterior.
      areaCompartilhar.replaceChildren();
    }
    // Rolar até o resultado só no clique do botão (no celular); ao digitar,
    // a barra fixa e o cartão fixo já mostram o preço sem tirar o foco.
    if (rolar) areaResultado.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Resultado ao digitar: input/change com debounce curto, sem depender do
  // botão (que continua como reforço e leva ao resultado no celular).
  let temporizador = null;
  function agendarRecalculo() {
    if (!avisoExemplo.hidden && avisoExemplo.dataset.editado !== 'sim') {
      avisoExemplo.dataset.editado = 'sim';
      avisoExemplo.textContent =
        'Resultado atualizado ao digitar — ajuste as respostas e veja o preço mudar.';
    }
    clearTimeout(temporizador);
    temporizador = setTimeout(() => executar(), 250);
  }
  form.addEventListener('input', agendarRecalculo);
  form.addEventListener('change', agendarRecalculo);

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    clearTimeout(temporizador);
    executar({ rolar: true, registrar: true });
  });

  // PDF do resumo (spec §10): abrir os recolhíveis antes de imprimir para
  // premissas, comparação e memória irem no papel; fechar depois.
  let recolhiveisAbertosParaImpressao = [];
  window.addEventListener('beforeprint', () => {
    recolhiveisAbertosParaImpressao = [...document.querySelectorAll('details:not([open])')];
    for (const d of recolhiveisAbertosParaImpressao) d.open = true;
  });
  window.addEventListener('afterprint', () => {
    for (const d of recolhiveisAbertosParaImpressao) d.open = false;
    recolhiveisAbertosParaImpressao = [];
  });

  // Dois estados de abertura, reaplicados por completo (todos os
  // campos) para vencer a restauração de formulário do navegador:
  // 1) exemplo pré-preenchido aprovado — só na primeira abertura da
  //    sessão (aba nova), com a faixa "Exemplo preenchido";
  // 2) zerado de verdade — depois de "Nova simulação", inclusive ao
  //    atualizar a página (F5): nenhum valor suposto, nenhum cálculo
  //    anterior, nenhuma faixa de exemplo.
  // Para o F5 manter o zerado sem guardar dado algum da pessoa, fica só
  // uma flag de sessão ("zerado") no sessionStorage — sem valores,
  // sem profissão, sem números; fechar a aba apaga e a próxima abertura
  // volta ao exemplo. Nenhum dado do usuário é armazenado.
  const CHAVE_ZERADO = 'quanto-cobrar:zerado';
  const sessaoZerada = () => {
    try { return sessionStorage.getItem(CHAVE_ZERADO) === '1'; } catch { return false; }
  };
  const marcarSessaoZerada = () => {
    try { sessionStorage.setItem(CHAVE_ZERADO, '1'); } catch { /* sem armazenamento: zera na tela mesmo assim */ }
  };

  const limparCamposComuns = () => {
    for (const tipo of Object.keys(FONTES_ADICIONAIS)) {
      form.querySelector(`#fonte-${tipo}`).value = '';
    }
    detalhesFontes.open = false;
    form.querySelector('#precoAtual').value = '';
    clienteRegime.select.value = 'nao_sei';
    clienteRegime.wrap.hidden = true;
    if (formRefinamento) {
      for (const [id] of CAMPOS_REFINAMENTO) {
        formRefinamento.querySelector(`#ref-${id}`).value = '';
      }
    }
    if (detalhesAjustes) detalhesAjustes.open = false;
  };

  const aplicarEstadoInicial = () => {
    perfil.select.value = 'personal';
    atualizarServicos();
    servico.select.value = Object.keys(PERFIS.personal.servicos)[0];
    regime.select.value = 'nao_sei';
    form.querySelector('#receitaPrincipal').value = '60000';
    limparCamposComuns();
    for (const radio of form.querySelectorAll('input[name="modo"]')) {
      radio.checked = radio.value === 'lucro_desejado';
    }
    campoLucro.hidden = false;
    campoPreco.hidden = true;
    form.querySelector('#lucroDesejado').value = '330';
    inputData.value = PACOTE_2027?.vigenciaCobranca ?? PACOTE_2027?.vigencia_cobranca ?? '';
    cliente.select.value = 'pf';
    delete avisoExemplo.dataset.editado;
    avisoExemplo.textContent = TEXTO_AVISO_EXEMPLO;
    avisoExemplo.hidden = false;
    atualizarTotal();
  };

  // Zerado de verdade (decisão de Joaquim em 2026-12-22): valores
  // vazios (receita, fontes, lucro/preço, refinamentos, data),
  // profissão e cliente sem escolha ("Selecione..."), serviço neutro
  // desabilitado, regime "não sei" e modo "lucro desejado" como
  // padrões neutros declarados e visíveis. O resultado neutro vem do
  // gate em executar() — sem preço, imposto, checklist ou comparação
  // do cálculo anterior.
  const aplicarEstadoZerado = () => {
    perfil.select.value = '';
    atualizarServicos();
    regime.select.value = 'nao_sei';
    form.querySelector('#receitaPrincipal').value = '';
    limparCamposComuns();
    for (const radio of form.querySelectorAll('input[name="modo"]')) {
      radio.checked = radio.value === 'lucro_desejado';
    }
    campoLucro.hidden = false;
    campoPreco.hidden = true;
    form.querySelector('#lucroDesejado').value = '';
    inputData.value = '';
    cliente.select.value = '';
    delete avisoExemplo.dataset.editado;
    avisoExemplo.textContent = '';
    avisoExemplo.hidden = true;
    atualizarTotal();
  };

  // "Nova simulação": zera tudo sem recarregar, marca a sessão como
  // zerada (F5 mantém zerado) e leva a pessoa de volta à primeira
  // pergunta (foco visível para quem usa teclado).
  const novaSimulacao = () => {
    clearTimeout(temporizador);
    marcarSessaoZerada();
    aplicarEstadoZerado();
    executar();
    const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    raiz.scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth', block: 'start' });
    perfil.select.focus({ preventScroll: true });
  };
  for (const botaoNova of document.querySelectorAll('.botao-nova-simulacao')) {
    if (botaoNova.dataset.ligado === 'sim') continue;
    botaoNova.dataset.ligado = 'sim';
    botaoNova.addEventListener('click', novaSimulacao);
  }

  // Volta pelo histórico (bfcache): reaplica o estado da sessão
  // (zerado se a pessoa já zerou; senão o exemplo) em vez de mostrar a
  // simulação anterior congelada na página restaurada.
  window.addEventListener('pageshow', (evento) => {
    if (!evento.persisted) return;
    clearTimeout(temporizador);
    if (sessaoZerada()) aplicarEstadoZerado();
    else aplicarEstadoInicial();
    executar();
  });

  // Primeira renderização: exemplo pré-preenchido já com resultado na
  // tela — ou o estado zerado, se esta sessão já clicou em "Nova
  // simulação" e a página foi atualizada. O estado é aplicado DEPOIS
  // de o formulário entrar na página: é na inserção que o navegador
  // restauraria os valores da visita anterior, e a reaplicação
  // completa vence essa restauração.
  montarRefinamento(() => executar());
  if (sessaoZerada()) aplicarEstadoZerado();
  else aplicarEstadoInicial();
  executar();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', montarFluxo);
  } else {
    montarFluxo();
  }
}
