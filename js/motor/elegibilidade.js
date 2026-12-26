// Trava de elegibilidade (spec §5.2): regime inelegível nunca é oferecido;
// falta de dado = "confirmar", nunca assumir. Receita soma todas as fontes
// (spec §5.4).

import { normalizarPerfil, arredondar } from './calculo.js';

// Soma de todas as fontes de renda (serviço, palestras, aulas, cursos,
// livros...). Aceita números ou objetos { valor } / { receitaAnual }.
export function receitaAnualTotal(fontes) {
  if (!Array.isArray(fontes)) return 0;
  const soma = fontes.reduce((total, fonte) => {
    const valor = typeof fonte === 'number' ? fonte : Number(fonte?.valor ?? fonte?.receitaAnual ?? 0);
    // Fonte negativa é entrada inválida: não abate a soma das travas.
    return total + (Number.isFinite(valor) && valor > 0 ? valor : 0);
  }, 0);
  return arredondar(soma);
}

function receitaDe(entrada) {
  if (Array.isArray(entrada.fontes) && entrada.fontes.length > 0) {
    return receitaAnualTotal(entrada.fontes);
  }
  if (entrada.receitaAnual == null || entrada.receitaAnual === '') return null;
  const receita = Number(entrada.receitaAnual);
  return Number.isFinite(receita) && receita >= 0 ? receita : null;
}

export function elegibilidade(entradaBruta, pacote) {
  const entrada = entradaBruta ?? {};
  const perfil = normalizarPerfil(entrada.perfil);
  const dadosPerfil = perfil ? pacote.perfis[perfil] : null;
  const receita = receitaDe(entrada);
  const limiteMei = pacote.limites.mei.valor;
  const limiteNano = limiteMei / 2; // inferior a 50% do limite do MEI

  // --- MEI ---
  let mei;
  if (dadosPerfil && !dadosPerfil.meiNanoPeloNome) {
    mei = { status: 'inelegivel', motivo: dadosPerfil.notaMeiNano };
  } else if (entrada.ocupacaoPermitidaMei === false) {
    mei = { status: 'inelegivel', motivo: 'Ocupação não permitida ao MEI (Anexo XI da Resolução CGSN nº 140/2018) — spec §5.2.' };
  } else if (receita !== null && receita > limiteMei) {
    mei = {
      status: 'inelegivel',
      motivo: `Receita anual total acima do teto do MEI (premissa 2027 de R$ ${limiteMei.toLocaleString('pt-BR')}, a confirmar) — spec §5.2.`,
    };
  } else if (entrada.ocupacaoPermitidaMei === true && receita !== null) {
    mei = {
      status: 'elegivel',
      motivo: `Ocupação permitida e receita dentro do teto (premissa 2027 a confirmar: ${pacote.limites.mei.nota})`,
    };
  } else {
    mei = {
      status: 'confirmar',
      motivo: 'MEI só para ocupação permitida correspondente ao serviço real; confirme a ocupação e a receita anual total (spec §5.2).',
    };
  }

  // --- Nanoempreendedor: quatro requisitos cumulativos (spec §5.2) ---
  let nano;
  if (dadosPerfil && !dadosPerfil.meiNanoPeloNome) {
    nano = {
      status: 'inelegivel',
      motivo: `Ganhar pouco não basta: ${dadosPerfil.notaMeiNano} Ocupação fora da lista do MEI = fora da exceção do nano (spec §5.2).`,
    };
  } else if (entrada.ehMei === true) {
    nano = { status: 'inelegivel', motivo: 'Requisito do nano: não ser MEI (spec §5.2).' };
  } else if (entrada.ocupacaoPermitidaMei === false) {
    nano = { status: 'inelegivel', motivo: 'Requisito do nano: exercer ocupação permitida ao MEI (spec §5.2).' };
  } else if (entrada.impedimentosMei === true) {
    nano = { status: 'inelegivel', motivo: 'Requisito do nano: não ter impedimentos do MEI (spec §5.2).' };
  } else if (receita !== null && receita >= limiteNano) {
    nano = {
      status: 'inelegivel',
      motivo:
        `Receita bruta anual não é inferior a 50% do limite do MEI (premissa 2027: abaixo de ` +
        `R$ ${limiteNano.toLocaleString('pt-BR')}; no limite exato, não é nano) — spec §5.2.`,
    };
  } else if (
    entrada.ehMei === false &&
    entrada.impedimentosMei === false &&
    entrada.ocupacaoPermitidaMei === true &&
    receita !== null
  ) {
    nano = {
      status: 'elegivel',
      motivo: `Quatro requisitos cumpridos (não MEI, receita inferior a 50% do teto, sem impedimentos, ocupação permitida). ${pacote.limites.nano.nota}`,
    };
  } else {
    nano = {
      status: 'confirmar',
      motivo:
        'Nano exige quatro requisitos cumulativos: não ser MEI, receita inferior a 50% do limite ' +
        'do MEI, sem impedimentos do MEI e ocupação permitida ao MEI; faltam dados para confirmar (spec §5.2).',
    };
  }

  // --- Pessoa física contribuinte ---
  const pf = {
    status: 'elegivel',
    motivo:
      'PF que fornece serviços de forma habitual/profissional é contribuinte de IBS/CBS: precisa ' +
      'de CNPJ técnico e documento fiscal, sem virar empresa; IR e INSS seguem nas regras da PF (spec §5.3).',
  };

  // --- Simples (DAS e híbrido): sem anexo/Fator R = confirmar ---
  const anexo = entrada.anexo ?? entrada.refinamento?.anexo;
  const fatorR = entrada.fatorR ?? entrada.refinamento?.fatorR;
  const simplesConfirmado = anexo != null && fatorR != null;
  const motivoSimples = simplesConfirmado
    ? 'Anexo e Fator R informados; tabelas do Simples 2027 e repartição do DAS são [FALTA] a ' +
      'confirmar em fonte oficial antes de cravar valores (spec §5.2, §14.2).'
    : 'Simples depende de receita acumulada de 12 meses, anexo e Fator R; sem esses dados, ' +
      'confirmar — não assumir enquadramento (spec §5.2).';
  const simples_das = { status: simplesConfirmado ? 'elegivel' : 'confirmar', motivo: motivoSimples };
  const simples_hibrido = {
    status: simplesConfirmado ? 'elegivel' : 'confirmar',
    motivo: `${motivoSimples} Janelas de opção pelo híbrido: [FALTA] confirmar as vigentes (spec §5.1).`,
  };

  // --- Lucro Presumido / regime regular ---
  const presumido = {
    status: 'elegivel',
    motivo: 'Regime regular: IBS/CBS por fora com créditos; CBS substitui PIS/Cofins em 2027 (spec §5.1).',
  };

  return { mei, nano, pf, simples_das, simples_hibrido, presumido };
}
