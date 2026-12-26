// Pacote de regras versionado — 2027 (spec §9.1–9.2: regras são dados, não código).
// Fonte: spec aprovada "Quanto Cobrar na Reforma Tributária" (Bulma, 2026-12-22),
// indexada no RAG-DEV/RAG-QA com assinatura
// 4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae.
// Lacunas [FALTA] da spec §14.2 entram como null + nota — nunca valor inventado.

export const PACOTE_2027 = {
  versao: '2027.1',
  ano: 2027,

  // Data de início da cobrança IBS/CBS como DADO (spec §3.2, §9.2): se o
  // referendo do STF mudar o quadro, troca-se aqui, sem tocar no motor.
  vigenciaCobranca: '2027-03-01',
  vigenciaFonte:
    'STF, ADIs 8.053 e 8.071: acordo homologado pelo ministro Dias Toffoli em ' +
    '2026-12-21 adiando a cobrança de CBS, novas alíquotas do IBS e Imposto ' +
    'Seletivo de 2027-01-01 para 2027-03-01; referendo no plenário físico ' +
    'pendente, sem data (spec §3.2). Jan–fev/2027: regime vigente em 2026-12-31.',

  // Alíquotas 2027 por fora, CBS e IBS separados (spec §3.3).
  // CBS padrão 10,40% (referência 10,5% − 0,1 p.p. em 2027–2028) + IBS 0,10%.
  aliquotas: {
    padrao: {
      reducao: 0,
      cbs: 0.104,
      ibs: 0.001,
      total: 0.105,
      motivo: 'Sem redução específica: CBS 10,40% + IBS 0,10% = 10,50% por fora (spec §3.3).',
      fonte: 'Resolução do Senado Federal nº 61/2026 e LC 214/2025, via spec §3.3.',
    },
    reducao30: {
      reducao: 0.3,
      cbs: 0.0728,
      ibs: 0.0007,
      total: 0.0735,
      motivo: 'Redução de 30% (profissões do art. 127 da LC 214/2025): 7,35% por fora (spec §3.3).',
      fonte: 'LC 214/2025, art. 127, via spec §3.3.',
    },
    reducao50: {
      reducao: 0.5,
      cbs: 0.052,
      ibs: 0.0005,
      total: 0.0525,
      motivo:
        'Redução de 50% (construção civil do regime específico, quando aplicável): ' +
        '5,25% por fora (spec §3.3). Perfil fora do MVP (spec §4.5); dado mantido para o motor.',
      fonte: 'LC 214/2025, regime específico de bens imóveis, via spec §3.3 e §4.5.',
    },
    reducao60: {
      reducao: 0.6,
      cbs: 0.0416,
      ibs: 0.0004,
      total: 0.042,
      motivo: 'Redução de 60% (saúde/educação desportiva e outros, quando aplicável): 4,20% por fora (spec §3.3).',
      fonte: 'LC 214/2025, via spec §3.3.',
    },
  },

  // Tetos MEI/nano 2027: premissa a confirmar (spec §5.2 — LC 238/2026
  // condicionada à previsão orçamentária; nunca promessa absoluta).
  limites: {
    mei: {
      valor: 110000,
      premissa: true,
      nota: 'Premissa 2027 a confirmar: teto MEI de R$ 110 mil (LC 238/2026, condicionada à previsão orçamentária) — spec §5.2.',
    },
    nano: {
      valor: 55000,
      premissa: true,
      nota:
        'Premissa 2027 a confirmar: nano com receita bruta anual INFERIOR a 50% do limite ' +
        'do MEI (abaixo de R$ 55 mil); no limite exato, não é nano — spec §5.2.',
    },
  },

  // Quatro perfis do MVP (spec §4). Classificação ambígua: conservador +
  // alternativo com alerta, premissas visíveis (Decisão 1).
  perfis: {
    personal: {
      rotulo: 'Personal trainer / educação física',
      meiNanoPeloNome: false,
      aliquotaConservadora: 'reducao30',
      motivoConservador:
        'Redução de 30% (art. 127, X) quando o serviço está vinculado à habilitação e ' +
        'fiscalização do conselho → 7,35% em 2027 (spec §4.1).',
      aliquotaAlternativa: 'reducao60',
      alertaAlternativo:
        'Cenário alternativo de 60% (4,20%) SOMENTE se o serviço for educação desportiva ' +
        'classificada na NBS 1.2205.12.00 (ex.: instrução em natação, artes marciais, ioga). ' +
        'Acompanhamento de treino, aula de modalidade e plano/acesso de academia não são ' +
        'automaticamente equivalentes; confirme a classificação do serviço (spec §4.1).',
      notaMeiNano:
        'Não aparece como ocupação MEI; não é nano só por faturar pouco (spec §4.1).',
    },
    nutricionista: {
      rotulo: 'Nutricionista',
      meiNanoPeloNome: false,
      aliquotaConservadora: 'reducao60',
      motivoConservador:
        'Redução de 60%: serviços de nutrição no Anexo III da LC 214/2025, item 22, ' +
        'NBS 1.2301.99.00 → 4,20% em 2027 (spec §4.2).',
      aliquotaAlternativa: null,
      alertaAlternativo: null,
      notaMeiNano:
        'Profissão regulamentada fora do MEI: não é MEI nem nano, qualquer que seja o ' +
        'faturamento; sem dispensa de receita abaixo de R$ 55 mil (spec §4.2).',
    },
    social_media: {
      rotulo: 'Social media / marketing digital',
      meiNanoPeloNome: false,
      aliquotaConservadora: 'padrao',
      motivoConservador:
        'Sem redução específica em regra → padrão de 10,50% em 2027, salvo serviço ' +
        'específico com outro tratamento (spec §4.3).',
      aliquotaAlternativa: null,
      alertaAlternativo: null,
      notaMeiNano:
        'Não há ocupação MEI com esse nome; não assumir MEI nem nano sem corresponder de ' +
        'fato a uma ocupação permitida (spec §4.3).',
    },
    tecnologia: {
      rotulo: 'Tecnologia — software, Q.A., IA e automação',
      meiNanoPeloNome: false,
      aliquotaConservadora: 'padrao',
      premissaProvisoria: true,
      motivoConservador:
        'Premissa provisória de trabalho: padrão sem redução (10,50% em 2027). A ' +
        'classificação tributária deste perfil está em confirmação — redução aplicável, ' +
        'CNAEs, anexo/Fator R e elegibilidade MEI/nano são [FALTA] (spec §4.4, §14.2). ' +
        'Validar com contador antes de divulgar.',
      aliquotaAlternativa: null,
      alertaAlternativo: null,
      notaMeiNano:
        'Elegibilidade MEI/nano por ocupação correspondente é [FALTA] (spec §4.4): não ' +
        'oferecer MEI/nano pelo nome do perfil até a classificação ser confirmada.',
    },
  },

  // Seis regimes comparáveis (spec §5.1).
  regimes: {
    mei: {
      rotulo: 'MEI',
      aplicaReducaoPercentual: false,
      nota:
        'DAS-MEI de valor fixo mensal (parcelas fixas de IBS/CBS a partir de 2027); não pode ' +
        'optar pelo regime regular; redução percentual (30/50/60%) nunca se aplica ao DAS (spec §5.1).',
    },
    nano: {
      rotulo: 'Nanoempreendedor',
      aplicaReducaoPercentual: false,
      nota:
        'Não é contribuinte de IBS/CBS; dispensado de CNPJ e de documento fiscal de IBS/CBS ' +
        'até 2028-12-31, salvo opção pelo regime regular; não isenta IRPF nem INSS; não gera ' +
        'crédito para cliente empresa (spec §5.1).',
    },
    pf: {
      rotulo: 'Pessoa física contribuinte (CNPJ técnico)',
      aplicaReducaoPercentual: true,
      nota:
        'IBS/CBS por fora conforme a redução do serviço, mais IR (carnê-leão/retido), INSS de ' +
        'contribuinte individual e ISS municipal quando aplicável; precisa de CNPJ técnico e ' +
        'documento fiscal, sem virar empresa (spec §5.1, §5.3).',
    },
    simples_das: {
      rotulo: 'Simples Nacional dentro do DAS',
      aplicaReducaoPercentual: false,
      nota:
        'IBS/CBS dentro da guia única; não apropria créditos; cliente do regime regular credita ' +
        'só o montante recolhido pelo Simples; redução percentual nunca se aplica ao DAS (spec §5.1).',
    },
    simples_hibrido: {
      rotulo: 'Simples Nacional híbrido',
      aplicaReducaoPercentual: true,
      nota:
        'Simples para os demais tributos e IBS/CBS por fora no regime regular, com débitos e ' +
        'créditos; cliente empresa aproveita crédito cheio; para cliente PF a alíquota por fora ' +
        'aparece no preço final (spec §5.1). Janelas de opção: [FALTA] confirmar as vigentes.',
    },
    presumido: {
      rotulo: 'Lucro Presumido / regime regular',
      aplicaReducaoPercentual: true,
      nota:
        'CBS substitui PIS/Cofins em 2027; IBS/CBS destacados por fora, com créditos; ISS ' +
        'continua até a transição (spec §5.1).',
    },
  },

  // [FALTA] spec §14.2: tabelas não constam das fontes — null, sem invenção.
  tabelas: {
    simples: null,
    dasMei: null,
    irpf: null,
    nota:
      '[FALTA] Tabelas do Simples 2027, repartição interna do DAS, valores do DAS-MEI 2027 e ' +
      'tabela de IRPF 2027 não constam das fontes (spec §5.2, §14.2). Enquanto não ' +
      'confirmados em fonte oficial, o motor exibe a estrutura e marca o número como ' +
      'premissa a confirmar — nunca inventa valor.',
  },
};
