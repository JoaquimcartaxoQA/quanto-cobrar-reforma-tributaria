// Checklist "o que fazer agora" (spec §7): providências de formalização por
// perfil/regime, premissas visíveis em cada item e orientação expressa
// "confirme na prefeitura/com contador". Não é aconselhamento jurídico nem
// guia jurídico (Decisão 10); lacunas são abstenção declarada.

import { normalizarPerfil, periodoDaSimulacao } from './calculo.js';

const CONFIRME = 'confirme na prefeitura/com contador';

function item(titulo, detalhe, premissa) {
  return { titulo, detalhe, premissa: `${premissa} — ${CONFIRME}.` };
}

export function checklist(entradaBruta, pacote) {
  const entrada = entradaBruta ?? {};
  const perfil = normalizarPerfil(entrada.perfil);
  const dadosPerfil = perfil ? pacote.perfis[perfil] : null;
  const regime = entrada.regime ?? 'nao_sei';
  const periodo = periodoDaSimulacao(entrada.dataServico, pacote);
  const itens = [];

  // Premissa de data visível (spec §9.3) + lacuna jan–fev/2027 (spec §5.3):
  // sem cravar janeiro como obrigação de cobrança.
  itens.push(item(
    'Premissa de data da cobrança',
    `Cobrança de IBS/CBS a partir de ${pacote.vigenciaCobranca} (${pacote.vigenciaFonte}) ` +
    (periodo === 'pre_vigencia'
      ? 'Este serviço cai no período pré-vigência: permanece o regime vigente em 2026-12-31.'
      : 'Este serviço cai no período de vigência da cobrança.'),
    'Se a inscrição no CNPJ técnico e a emissão de documento com destaque valem desde o início ' +
    'de 2027 ou acompanham o adiamento da cobrança é [FALTA] nas fontes (spec §5.3)',
  ));

  if (regime === 'pf' || regime === 'nao_sei') {
    itens.push(item(
      'Inscrição no CNPJ técnico',
      'Cadastro da pessoa física com atividade econômica na Receita Federal (natureza jurídica ' +
      '413-8). Não cria empresa: CPF, carnê-leão/IR e INSS continuam nas regras da pessoa ' +
      'física (spec §5.3).',
      'Exigência para a PF contribuinte habitual/profissional (spec §5.3)',
    ));
    itens.push(item(
      'Inscrição municipal',
      'Cadastro na prefeitura do município onde o serviço é prestado, para ISS e emissão de ' +
      'documento fiscal (spec §7.1).',
      'Regras e valor do ISS são municipais; para PF pode ser valor fixo (spec §3.5)',
    ));
    itens.push(item(
      'Emissão de NFS-e com destaque de IBS/CBS',
      'Documento fiscal com o IBS/CBS destacado por fora, na alíquota da redução do serviço ' +
      '(spec §7.1). Cliente empresa do regime regular credita o destaque, condicionado ao ' +
      'pagamento; cliente PF não recupera (spec §5.3).',
      'Classificação do serviço (NBS/cClassTrib) decide a redução; classificação errada produz ' +
      'conta precisa sobre premissa errada (spec §1.5)',
    ));
    itens.push(item(
      'Guardar protocolos e comprovantes',
      'Guarde protocolos e comprovantes de cada etapa (inscrições, emissões, recolhimentos) ' +
      'para conferência com o contador (spec §7.1).',
      'Orientação prática de organização, não obrigação detalhada nas fontes',
    ));
  }

  if (regime === 'mei') {
    itens.push(item(
      'Limite anual e DAS-MEI',
      `Acompanhe a receita anual total frente ao teto do MEI (${pacote.limites.mei.nota}) e o ` +
      'DAS mensal, que passa a incluir parcelas fixas de IBS/CBS a partir de 2027 (spec §5.1).',
      'Valores do DAS-MEI 2027 são [FALTA] nas fontes (spec §14.2); redução percentual nunca ' +
      'se aplica ao DAS',
    ));
    itens.push(item(
      'Documento fiscal e crédito do cliente',
      'Crédito do cliente limitado à lógica do Simples/MEI (só o recolhido); MEI não pode optar ' +
      'pelo regime regular de IBS/CBS (spec §5.1).',
      'Confirme se a ocupação corresponde de fato a uma ocupação permitida ao MEI (spec §5.2)',
    ));
  }

  if (regime === 'nano') {
    itens.push(item(
      'Limite anual do nano',
      `Receita bruta anual inferior a 50% do limite do MEI (${pacote.limites.nano.nota}) ` +
      'Somando todas as fontes de renda (spec §5.4).',
      'Quatro requisitos cumulativos; ganhar pouco não basta se a ocupação não é permitida ao ' +
      'MEI (spec §5.2)',
    ));
    itens.push(item(
      'Sem IBS/CBS, mas IR e INSS continuam',
      'Nano não é contribuinte de IBS/CBS e é dispensado de CNPJ/documento fiscal de IBS/CBS ' +
      'até 2028-12-31, salvo opção pelo regime regular; isso não isenta IRPF nem INSS, e não ' +
      'gera crédito para cliente empresa (spec §5.1).',
      'Tabela de IRPF 2027 é [FALTA] nas fontes (spec §14.2)',
    ));
  }

  if (regime === 'simples_das') {
    itens.push(item(
      'Anexo, Fator R e DAS',
      'Confirme anexo e Fator R (folha/pró-labore sobre a receita) e a receita acumulada de 12 ' +
      'meses: são eles que mandam no Simples; IBS/CBS entram na guia única (spec §5.1–5.2).',
      'Tabelas do Simples 2027 e repartição do DAS são [FALTA] (spec §14.2); redução ' +
      'percentual nunca se aplica ao DAS',
    ));
    itens.push(item(
      'Crédito do cliente',
      'Sem apropriação de créditos de IBS/CBS; cliente do regime regular credita só o montante ' +
      'recolhido pelo Simples (spec §5.1).',
      'Compare com o híbrido se vende para empresas do regime regular (spec §6.3)',
    ));
  }

  if (regime === 'simples_hibrido') {
    itens.push(item(
      'Opção pelo híbrido e janelas',
      'IBS/CBS apurados por fora no regime regular, com débitos e créditos; opção semestral com ' +
      'janelas próprias (spec §5.1).',
      'Janelas de opção vigentes são [FALTA] a confirmar (spec §5.1, §14.2)',
    ));
    itens.push(item(
      'Preço por fora e crédito cheio',
      'A alíquota por fora aparece no preço final (pesa vendendo para PF) e o cliente empresa ' +
      'aproveita crédito cheio (spec §5.1). Emita documento com destaque de IBS/CBS.',
      'Avalie o tipo de cliente antes de optar (spec §6.3)',
    ));
  }

  if (regime === 'presumido') {
    itens.push(item(
      'Destaque por fora e créditos',
      'CBS substitui PIS/Cofins em 2027; IBS/CBS destacados por fora, com créditos de compras ' +
      'ligadas à atividade; ISS continua até a transição (spec §5.1).',
      'Para serviços sem redução, o salto para CBS de 10,40% por fora exige repricing e conversa ' +
      'com o cliente, especialmente B2C (spec §5.1)',
    ));
    itens.push(item(
      'Custo completo da PJ',
      'Some patronal, pró-labore e contabilidade à comparação — nunca só a alíquota do DAS ou do ' +
      'regime (spec §6.3).',
      'Padrões de patronal/pró-labore/contabilidade são [FALTA]; use os seus valores (spec §14.2)',
    ));
  }

  // Múltiplas fontes/ocupações: aviso de múltiplas inscrições (spec §5.4, T8).
  const variasFontes = Array.isArray(entrada.fontes) && entrada.fontes.length > 1;
  if (variasFontes || entrada.multiplasOcupacoes) {
    itens.push(item(
      'Aviso de múltiplas inscrições',
      'Com mais de uma ocupação/endereço/fonte de renda, pode ser necessária mais de uma ' +
      'inscrição: o CNPJ técnico é por ocupação e por endereço, e a mesma pessoa pode ter ' +
      'mais de uma (spec §5.3–5.4). A receita anual total soma todas as fontes para as travas ' +
      'de elegibilidade.',
      'Tratamento específico de cada fonte (palestra, aula, curso, livro) é [FALTA]; cada fonte ' +
      'entra com o perfil/regime declarado (spec §5.4)',
    ));
  }

  if (dadosPerfil?.premissaProvisoria) {
    itens.push(item(
      'Classificação do perfil em confirmação',
      dadosPerfil.motivoConservador,
      'Premissa provisória declarada; a validação do contador atualiza o pacote de regras, não ' +
      'o motor (spec §4.4)',
    ));
  }
  if (dadosPerfil?.alertaAlternativo) {
    itens.push(item(
      'Classificação do tipo de serviço',
      dadosPerfil.alertaAlternativo,
      'Cenário principal conservador; alternativo só com classificação confirmada (spec §4.1)',
    ));
  }

  if (periodo === 'vigencia' && regime !== 'nano') {
    itens.push(item(
      'Fluxo de caixa (split payment)',
      'Na liquidação financeira, o IBS/CBS destacado tende a ser segregado (split payment, ' +
      'implantação gradual): imposto destacado não é dinheiro livre do prestador (spec §3.5).',
      'Datas e meios de pagamento do split payment são ponto a validar (spec §14.1)',
    ));
  }

  return itens;
}
