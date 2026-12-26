// Cenários e comparação de regimes (spec §6.3): manter preço, repassar,
// absorver, trocar de regime; PF vs PJ com custo completo (patronal,
// pró-labore, contabilidade — sem padrão inventado, [FALTA] spec §14.2);
// DAS vs híbrido refletindo o crédito do cliente (caso T5).

import { calcular, periodoDaSimulacao, arredondar } from './calculo.js';
import { elegibilidade } from './elegibilidade.js';

export { periodoDaSimulacao };

const REGIMES_COMPARADOS = ['mei', 'nano', 'pf', 'simples_das', 'simples_hibrido', 'presumido'];
const REGIMES_PJ = ['mei', 'simples_das', 'simples_hibrido', 'presumido'];

function campoRefinamento(entrada, nome) {
  const valor = entrada.refinamento?.[nome];
  return valor == null || !Number.isFinite(Number(valor)) ? null : Number(valor);
}

// Custo completo PF vs PJ (Decisão 10c): nunca só a alíquota do DAS.
// Sem os campos informados, null + premissa — nenhum padrão inventado.
function custoCompleto(entrada, regime) {
  if (!REGIMES_PJ.includes(regime)) {
    return { patronal: null, proLabore: null, contabilidade: null, total: null, aplicavel: false };
  }
  const patronal = campoRefinamento(entrada, 'patronal');
  const proLabore = campoRefinamento(entrada, 'proLabore');
  const contabilidade = campoRefinamento(entrada, 'contabilidade');
  const completo = patronal !== null && proLabore !== null && contabilidade !== null;
  return {
    patronal,
    proLabore,
    contabilidade,
    total: completo ? arredondar(patronal + proLabore + contabilidade) : null,
    aplicavel: true,
  };
}

// Crédito de IBS/CBS para o cliente conforme regime do prestador e tipo de
// cliente (spec §5.1, §6.3, caso T5): PF não recupera; empresa do regime
// regular credita cheio no regime regular/híbrido e só o recolhido no DAS.
function creditoCliente(entrada, regime, resultado) {
  if (entrada.cliente !== 'empresa') {
    return { tipo: 'nenhum', valor: 0, motivo: 'Cliente pessoa física não recupera imposto (spec §6.3).' };
  }
  // O regime DO CLIENTE também manda (spec §5.1, §6.3): Simples dentro do
  // DAS não apropria créditos; sem saber o regime dela, confirmar — nunca
  // assumir crédito cheio. Híbrido/regular apuram por fora e creditam.
  if (entrada.clienteRegime === 'simples_das') {
    return {
      tipo: 'nenhum',
      valor: 0,
      motivo: 'Cliente empresa no Simples dentro do DAS não apropria créditos de IBS/CBS (spec §5.1).',
    };
  }
  if (entrada.clienteRegime !== 'presumido' && entrada.clienteRegime !== 'simples_hibrido') {
    return {
      tipo: 'confirmar',
      valor: null,
      motivo:
        'Crédito depende do regime da empresa cliente (regular/híbrido credita o destaque; ' +
        'Simples dentro do DAS não apropria) — confirme antes de prometer crédito (spec §5.1, §6.3).',
    };
  }
  if (regime === 'nano') {
    return { tipo: 'nenhum', valor: 0, motivo: 'Nano não gera crédito para cliente empresa (spec §5.1).' };
  }
  if (regime === 'mei' || regime === 'simples_das') {
    return {
      tipo: 'somente_recolhido',
      valor: null, // tabela DAS [FALTA]: estrutura sem valor inventado
      motivo:
        'Cliente do regime regular credita só o montante recolhido pelo Simples/MEI; valor ' +
        '[FALTA] enquanto a tabela/repartição do DAS 2027 não for confirmada (spec §5.1, §14.2).',
    };
  }
  return {
    tipo: 'cheio',
    valor: resultado.imposto.total,
    motivo: 'IBS/CBS destacado por fora: crédito cheio para empresa do regime regular, condicionado ao pagamento (spec §5.1, §5.3).',
  };
}

export function compararRegimes(entrada, pacote) {
  const periodo = periodoDaSimulacao(entrada.dataServico, pacote);
  const resultadoBase = calcular(entrada, pacote);

  // Referências para os cenários: preço atual (se houver) e valor do serviço.
  const precoAtual = Number(entrada.precoAtual) > 0
    ? Number(entrada.precoAtual)
    : resultadoBase.valorServico;
  // Repassar/trocar de regime preservam o valor que hoje fica para o serviço:
  // o lucro desejado informado ou, no modo manter-preço, o próprio preço atual
  // (antes da reforma ele era o valor do serviço; absorver mostra a erosão).
  const lucroReferencia = entrada.modo === 'lucro_desejado' && Number(entrada.lucroDesejado) > 0
    ? Number(entrada.lucroDesejado)
    : precoAtual;

  const manter = calcular({ ...entrada, modo: 'manter_preco', precoAtual }, pacote);
  const repassar = calcular({ ...entrada, modo: 'lucro_desejado', lucroDesejado: lucroReferencia }, pacote);
  const absorver = calcular({ ...entrada, modo: 'manter_preco', precoAtual }, pacote);

  // Trocar de regime: só regimes elegíveis ou "confirmar" são oferecidos;
  // inelegíveis ficam listados à parte, com motivo, sem serem ofertados.
  const trava = elegibilidade(entrada, pacote);
  const comparacoes = [];
  const regimesInelegiveis = [];
  for (const regime of REGIMES_COMPARADOS) {
    const { status, motivo } = trava[regime];
    if (status === 'inelegivel') {
      regimesInelegiveis.push({ regime, status, motivo });
      continue;
    }
    const resultado = calcular(
      { ...entrada, regime, modo: 'lucro_desejado', lucroDesejado: lucroReferencia },
      pacote,
    );
    const custo = custoCompleto(entrada, regime);
    const premissas = [...resultado.premissas];
    if (custo.aplicavel && custo.total === null) {
      premissas.push(
        'Comparação PF vs PJ com custo completo: informe patronal, pró-labore e contabilidade ' +
        'no refinamento — padrões por perfil/regime são [FALTA], nenhum valor foi inventado ' +
        '(spec §6.3, §14.2). Nunca comparar só pela alíquota do DAS.',
      );
    }
    if (status === 'confirmar') premissas.push(`Elegibilidade a confirmar: ${motivo}`);
    comparacoes.push({
      regime,
      rotulo: pacote.regimes[regime].rotulo,
      status,
      motivoElegibilidade: motivo,
      precoCliente: resultado.precoCliente,
      valorServico: resultado.valorServico,
      impostoTotal: resultado.imposto.total,
      aliquotaEfetiva: resultado.imposto.aliquotaEfetiva,
      reducaoPercentualAplicada: pacote.regimes[regime].aplicaReducaoPercentual && resultado.imposto.reducao > 0,
      lucroEstimado: resultado.lucroEstimado,
      creditoCliente: creditoCliente(entrada, regime, resultado),
      custoCompleto: custo,
      lucroAposCustoCompleto: custo.total !== null && resultado.lucroEstimado !== null
        ? arredondar(resultado.lucroEstimado - custo.total)
        : null,
      premissas,
      alertas: resultado.alertas,
      resultado,
    });
  }

  return [
    {
      id: 'manter_preco',
      titulo: 'Manter o preço atual',
      descricao: 'Preço final travado: a base do serviço cai para caber o IBS/CBS por fora (erosão da base, spec §3.3).',
      periodo,
      resultado: manter,
    },
    {
      id: 'repassar',
      titulo: 'Repassar o imposto',
      descricao: 'Preço sobe para preservar o valor do serviço/lucro, com o imposto explícito no documento (spec §6.3).',
      periodo,
      resultado: repassar,
    },
    {
      id: 'absorver',
      titulo: 'Absorver o imposto',
      descricao: 'Mesmo preço ao cliente assumindo o IBS/CBS: o lucro estimado mostra quanto sobra (spec §6.1–6.3).',
      periodo,
      resultado: absorver,
    },
    {
      id: 'trocar_regime',
      titulo: 'Trocar de regime (comparação PF vs PJ com custo completo)',
      descricao:
        'Regimes elegíveis ou a confirmar, com crédito do cliente (só recolhido no DAS; cheio no ' +
        'híbrido/regime regular) e custo completo patronal + pró-labore + contabilidade (spec §6.3).',
      periodo,
      comparacoes,
      regimesInelegiveis,
    },
  ];
}
