// Motor de cálculo — fórmulas por fora (spec §3.4), dois modos (spec §6.1),
// lucro-alvo por simulação iterativa, período pré-vigência sem conta inventada
// (spec §9.3). Regras vêm do pacote versionado; nada de alíquota/data no código.

const ALIASES_PERFIL = {
  personal_trainer: 'personal',
  'personal trainer': 'personal',
  educacao_fisica: 'personal',
  'social-media': 'social_media',
  'social media': 'social_media',
  marketing_digital: 'social_media',
  tech: 'tecnologia',
};

export function normalizarPerfil(perfil) {
  if (!perfil) return null;
  const chave = String(perfil).trim().toLowerCase();
  return ALIASES_PERFIL[chave] ?? chave;
}

export function arredondar(valor) {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

function numero(valor) {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
}

// Período da simulação a partir da data do serviço e da vigência DO PACOTE
// (spec §9.2–9.3). Sem data informada, simula a partir da vigência.
export function periodoDaSimulacao(dataServico, pacote) {
  // Data ausente ou fora do formato AAAA-MM-DD válido = não informada:
  // simula na vigência com premissa declarada, nunca classifica em
  // silêncio por comparação de texto (auditoria de cobertura Goten).
  if (!dataServico || !/^\d{4}-\d{2}-\d{2}$/.test(String(dataServico))) return 'vigencia';
  return String(dataServico) < pacote.vigenciaCobranca ? 'pre_vigencia' : 'vigencia';
}

function dataValida(dataServico) {
  return Boolean(dataServico) && /^\d{4}-\d{2}-\d{2}$/.test(String(dataServico));
}

// Base do serviço quando o preço final está travado (spec §3.3–3.4, caso T4).
export function baseDoPrecoFinal(precoFinal, aliquotaEfetiva) {
  const preco = Number(precoFinal);
  const aliquota = Number(aliquotaEfetiva);
  if (!Number.isFinite(preco) || preco <= 0) return null;
  if (!Number.isFinite(aliquota) || aliquota < 0) return null;
  return arredondar(preco / (1 + aliquota));
}

function refinamentoDe(entrada) {
  const r = entrada.refinamento ?? {};
  // Valor negativo de custo/taxa/imposto estimado/crédito é entrada
  // inválida, não desconto: tratado como não informado (0), nunca reduz
  // o valor do serviço nem infla o lucro (auditoria de cobertura Goten).
  const naoNegativo = (valor) => Math.max(numero(valor), 0);
  return {
    custos: naoNegativo(r.custos),
    taxas: naoNegativo(r.taxas),
    iss: naoNegativo(r.iss),
    ir: naoNegativo(r.ir),
    inss: naoNegativo(r.inss),
    creditos: naoNegativo(r.creditos),
  };
}

// Lucro estimado a partir do valor do serviço (spec §3.4): custos diretos,
// taxas, ISS e estimativas separadas de IR/INSS. Créditos de IBS/CBS reduzem
// o imposto a recolher, não são receita — ficam fora do lucro.
function lucroDe(valorServico, ref) {
  return valorServico - ref.custos - ref.taxas - ref.iss - ref.ir - ref.inss;
}

// Lucro-alvo por simulação iterativa (spec §3.4): testa preço, aplica as
// regras, compara o lucro e ajusta (bisseção) até atingir o alvo. Nunca
// gross-up simplista somando IR/INSS.
function valorServicoParaLucroAlvo(lucroAlvo, ref) {
  let baixo = 0;
  let alto = Math.max(lucroAlvo + ref.custos + ref.taxas + ref.iss + ref.ir + ref.inss, 1);
  while (lucroDe(alto, ref) < lucroAlvo) alto *= 2;
  for (let i = 0; i < 200; i++) {
    const meio = (baixo + alto) / 2;
    if (lucroDe(meio, ref) < lucroAlvo) baixo = meio;
    else alto = meio;
    if (alto - baixo < 0.0001) break;
  }
  return arredondar((baixo + alto) / 2);
}

function aliquotaDoPerfil(perfil, pacote) {
  const dados = pacote.perfis[perfil];
  if (!dados) return { chave: 'padrao', dados: null };
  return { chave: dados.aliquotaConservadora, dados };
}

// Monta o resultado para uma chave de alíquota (ou regime sem alíquota por fora).
function montarResultado({ entrada, pacote, ref, periodo, chaveAliquota, premissas, alertas }) {
  const regime = entrada.regime ?? 'nao_sei';
  const aliquota = chaveAliquota ? pacote.aliquotas[chaveAliquota] : null;

  let valorServico;
  if (entrada.modo === 'manter_preco') {
    valorServico = aliquota
      ? baseDoPrecoFinal(entrada.precoAtual, aliquota.total)
      : arredondar(numero(entrada.precoAtual));
  } else {
    valorServico = valorServicoParaLucroAlvo(numero(entrada.lucroDesejado), ref);
  }

  let precoCliente;
  let imposto;
  if (periodo === 'pre_vigencia') {
    // Jan–fev/2027 (ou antes da vigência do pacote): NÃO inventar a conta do
    // regime vigente em 2026-12-31 (spec §9.3 [FALTA]). IBS/CBS não aplicado.
    precoCliente = entrada.modo === 'manter_preco' ? arredondar(numero(entrada.precoAtual)) : valorServico;
    imposto = {
      cbs: null, ibs: null, total: null, liquido: null, creditos: null,
      aliquotaEfetiva: null, reducao: null,
      motivo: 'IBS/CBS ainda não cobrado neste período; conta do regime vigente não detalhada nas fontes ([FALTA] spec §9.3).',
    };
  } else if (regime === 'nano') {
    precoCliente = valorServico;
    imposto = {
      cbs: 0, ibs: 0, total: 0, liquido: 0, creditos: 0,
      aliquotaEfetiva: 0, reducao: null,
      motivo: 'Nanoempreendedor não é contribuinte de IBS/CBS (spec §5.1).',
    };
  } else if (!aliquota) {
    // MEI / Simples dentro do DAS: IBS/CBS dentro da guia, tabela [FALTA].
    precoCliente = entrada.modo === 'manter_preco' ? arredondar(numero(entrada.precoAtual)) : valorServico;
    imposto = {
      cbs: null, ibs: null, total: null, liquido: null, creditos: null,
      aliquotaEfetiva: null, reducao: null,
      motivo:
        'IBS/CBS dentro do DAS; redução percentual (30/50/60%) nunca se aplica ao DAS e a ' +
        'tabela/valores de 2027 são [FALTA] a confirmar (spec §5.1–5.2, §14.2).',
    };
  } else {
    const cbs = arredondar(valorServico * aliquota.cbs);
    let ibs = arredondar(valorServico * aliquota.ibs);
    let total = arredondar(cbs + ibs);
    if (entrada.modo === 'manter_preco') {
      // Reconciliação de centavos (spec §3.4): preço travado = valor do
      // serviço + imposto destacado. Sem isso, ex.: nutricionista a
      // R$ 1.000 mostrava base R$ 959,69 + imposto R$ 40,30 = R$ 999,99.
      total = arredondar(numero(entrada.precoAtual) - valorServico);
      ibs = arredondar(total - cbs);
    }
    precoCliente = entrada.modo === 'manter_preco'
      ? arredondar(numero(entrada.precoAtual))
      : arredondar(valorServico + total);
    const creditos = arredondar(Math.max(ref.creditos, 0));
    imposto = {
      cbs, ibs, total,
      creditos,
      liquido: arredondar(Math.max(total - creditos, 0)),
      aliquotaEfetiva: aliquota.total,
      reducao: aliquota.reducao,
      motivo: aliquota.motivo,
    };
  }

  return {
    precoCliente,
    valorServico,
    imposto,
    lucroEstimado: arredondar(lucroDe(valorServico, ref)),
    periodo,
    premissas,
    alertas,
    cenarioAlternativo: null,
    pacoteVersao: pacote.versao,
  };
}

export function calcular(entradaBruta, pacote) {
  const entrada = { ...entradaBruta, perfil: normalizarPerfil(entradaBruta?.perfil) };
  const periodo = periodoDaSimulacao(entrada.dataServico, pacote);
  const ref = refinamentoDe(entrada);
  const regime = entrada.regime ?? 'nao_sei';
  const { chave: chaveConservadora, dados: dadosPerfil } = aliquotaDoPerfil(entrada.perfil, pacote);

  const premissas = [
    `Cobrança IBS/CBS a partir de ${pacote.vigenciaCobranca} (${pacote.vigenciaFonte})`,
    `Pacote de regras versão ${pacote.versao}. Simulador educacional de precificação: não é calculadora oficial nem aconselhamento jurídico/contábil.`,
  ];
  const alertas = [];

  if (!dataValida(entrada.dataServico)) {
    premissas.push('Data do serviço não informada ou inválida: simulação feita para o período de vigência da cobrança.');
  }
  if (periodo === 'pre_vigencia') {
    premissas.push(
      'Período pré-vigência: permanece o regime vigente em 2026-12-31 (PIS/Cofins etc. seguem; ' +
      'CBS/IBS em teste) — não é suspensão de imposto. As regras detalhadas deste período por ' +
      'regime são [FALTA] (spec §9.3); por isso o IBS/CBS não é aplicado e a conta do regime ' +
      'vigente não é inventada aqui.',
    );
    alertas.push('Não precifique este período com o IBS/CBS da vigência, nem o período de vigência sem ele (spec §9.3).');
  }
  if (dadosPerfil?.premissaProvisoria) premissas.push(dadosPerfil.motivoConservador);
  else if (dadosPerfil) premissas.push(dadosPerfil.motivoConservador);
  if (!dadosPerfil) {
    premissas.push('Perfil sem regra específica no pacote: usada a alíquota padrão como premissa declarada; confirme a classificação com contador.');
  }
  if (regime === 'nao_sei') {
    premissas.push(
      'Regime não informado ("não sei"): simulação no enquadramento provável de contribuinte ' +
      'com IBS/CBS por fora; confirme o regime real — a trava de elegibilidade indica o que é ' +
      'elegível, inelegível ou "confirmar" (spec §5.2, §8.2).',
    );
  }
  if (ref.ir || ref.inss || ref.iss) {
    premissas.push('IR, INSS e ISS são estimativas separadas e ajustáveis do refinamento, nunca somadas ao IBS/CBS (spec §6.2).');
  }

  // Entrada inválida: erro declarado, sem divisão por zero (Review Focus).
  const alvo = entrada.modo === 'manter_preco' ? numero(entrada.precoAtual) : numero(entrada.lucroDesejado);
  if (!(alvo > 0)) {
    return {
      erro: 'entrada_invalida',
      mensagem:
        entrada.modo === 'manter_preco'
          ? 'Informe um preço atual maior que zero para simular.'
          : 'Informe um lucro desejado maior que zero para simular.',
      precoCliente: null,
      valorServico: null,
      imposto: { cbs: null, ibs: null, total: null, liquido: null, creditos: null, aliquotaEfetiva: null, reducao: null, motivo: null },
      lucroEstimado: null,
      periodo,
      premissas,
      alertas,
      cenarioAlternativo: null,
      pacoteVersao: pacote.versao,
    };
  }

  // Regimes sem IBS/CBS por fora: MEI, nano e Simples dentro do DAS.
  const semAliquotaPorFora = ['mei', 'nano', 'simples_das'].includes(regime);
  if (regime === 'nano') {
    alertas.push('Nano não é contribuinte de IBS/CBS, mas isso não isenta IRPF nem INSS; e não gera crédito para cliente empresa (spec §5.1).');
  }
  if (regime === 'mei' || regime === 'simples_das') {
    premissas.push(pacote.tabelas.nota);
    alertas.push('Redução percentual (30/50/60%) nunca se aplica ao DAS (spec §5.1).');
  }

  const resultado = montarResultado({
    entrada, pacote, ref, periodo,
    chaveAliquota: semAliquotaPorFora ? null : chaveConservadora,
    premissas, alertas,
  });

  if (periodo === 'vigencia' && resultado.imposto.total > 0) {
    alertas.push(
      'Fluxo de caixa: com o split payment, o IBS/CBS destacado é segregado na liquidação — ' +
      'imposto destacado não é dinheiro livre do prestador (spec §3.5).',
    );
    if (entrada.cliente === 'pf') {
      alertas.push('Cliente pessoa física não recupera o imposto destacado (spec §4.3, §6.3).');
    } else if (entrada.cliente === 'empresa') {
      if (entrada.clienteRegime === 'simples_das') {
        alertas.push('Cliente empresa no Simples dentro do DAS não apropria créditos de IBS/CBS (spec §5.1): o destaque não vira crédito cheio para ela.');
      } else if (entrada.clienteRegime === 'presumido' || entrada.clienteRegime === 'simples_hibrido') {
        alertas.push('Cliente empresa do regime regular pode tomar crédito do IBS/CBS destacado, condicionado ao pagamento (spec §5.3).');
      } else {
        alertas.push('Crédito do cliente empresa depende do regime dela: regime regular credita o destaque; Simples dentro do DAS não apropria créditos. Confirme o regime do cliente (spec §5.1, §6.3).');
      }
    }
  }

  // Cenário alternativo (classificação ambígua): só com alerta (spec §4).
  if (dadosPerfil?.aliquotaAlternativa && !semAliquotaPorFora && periodo === 'vigencia') {
    const alternativo = montarResultado({
      entrada, pacote, ref, periodo,
      chaveAliquota: dadosPerfil.aliquotaAlternativa,
      premissas: [...premissas],
      alertas: [dadosPerfil.alertaAlternativo],
    });
    alternativo.alerta = dadosPerfil.alertaAlternativo;
    resultado.cenarioAlternativo = alternativo;
  }

  return resultado;
}
