// Testes do motor — casos T1–T6 da spec §12.2 + pacote de regras (spec §3.3, §9.2).
// Assinatura do documento indexado no RAG: 4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae
import test from 'node:test';
import assert from 'node:assert/strict';

import { PACOTE_2027 } from '../js/regras/pacote-2027.js';
import { calcular, baseDoPrecoFinal } from '../js/motor/calculo.js';
import { compararRegimes, periodoDaSimulacao } from '../js/motor/cenarios.js';
import { checklist } from '../js/motor/checklist.js';

const DATA_VIGENCIA = '2027-03-15';

// ---------- Pacote de regras (Task 2 do plano) ----------

test('pacote: vigência da cobrança é dado versionado 2027-03-01 com fonte', () => {
  assert.equal(PACOTE_2027.vigenciaCobranca, '2027-03-01');
  assert.ok(PACOTE_2027.versao);
  assert.match(PACOTE_2027.vigenciaFonte, /STF|Toffoli|ADI/i);
});

test('pacote: alíquotas 2027 com CBS e IBS separados (spec §3.3)', () => {
  const a = PACOTE_2027.aliquotas;
  assert.deepEqual([a.padrao.cbs, a.padrao.ibs, a.padrao.total], [0.104, 0.001, 0.105]);
  assert.deepEqual([a.reducao30.cbs, a.reducao30.ibs, a.reducao30.total], [0.0728, 0.0007, 0.0735]);
  assert.deepEqual([a.reducao50.cbs, a.reducao50.ibs, a.reducao50.total], [0.052, 0.0005, 0.0525]);
  assert.deepEqual([a.reducao60.cbs, a.reducao60.ibs, a.reducao60.total], [0.0416, 0.0004, 0.042]);
});

test('pacote: limites MEI 110 mil / nano 55 mil marcados como premissa a confirmar', () => {
  assert.equal(PACOTE_2027.limites.mei.valor, 110000);
  assert.equal(PACOTE_2027.limites.nano.valor, 55000);
  assert.equal(PACOTE_2027.limites.mei.premissa, true);
  assert.equal(PACOTE_2027.limites.nano.premissa, true);
});

test('pacote: tabelas Simples/DAS-MEI/IRPF são null com nota [FALTA] (spec §14.2)', () => {
  assert.equal(PACOTE_2027.tabelas.simples, null);
  assert.equal(PACOTE_2027.tabelas.dasMei, null);
  assert.equal(PACOTE_2027.tabelas.irpf, null);
  assert.match(PACOTE_2027.tabelas.nota, /FALTA/);
});

test('pacote: perfis e regimes do MVP presentes', () => {
  for (const p of ['personal', 'nutricionista', 'social_media', 'tecnologia']) {
    assert.ok(PACOTE_2027.perfis[p], `perfil ${p}`);
  }
  for (const r of ['mei', 'nano', 'pf', 'simples_das', 'simples_hibrido', 'presumido']) {
    assert.ok(PACOTE_2027.regimes[r], `regime ${r}`);
  }
  // Tecnologia: premissa provisória declarada (spec §4.4)
  assert.equal(PACOTE_2027.perfis.tecnologia.premissaProvisoria, true);
});

// ---------- T1–T3: preço por fora a partir de R$ 1.000 de serviço ----------

test('T1 nutricionista PF: redução 60% → 4,20%, total R$ 1.042,00', () => {
  const r = calcular(
    { perfil: 'nutricionista', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 1000, cliente: 'pf', dataServico: DATA_VIGENCIA },
    PACOTE_2027,
  );
  assert.equal(r.periodo, 'vigencia');
  assert.equal(r.valorServico, 1000);
  assert.equal(r.imposto.aliquotaEfetiva, 0.042);
  assert.equal(r.imposto.reducao, 0.6);
  assert.equal(r.imposto.cbs, 41.6);
  assert.equal(r.imposto.ibs, 0.4);
  assert.equal(r.imposto.total, 42);
  assert.equal(r.precoCliente, 1042);
  assert.equal(r.lucroEstimado, 1000);
  assert.equal(r.cenarioAlternativo, null);
});

test('T2 personal: conservador 30% → 7,35%, R$ 1.073,50; alternativo 60% só com alerta', () => {
  const r = calcular(
    { perfil: 'personal', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 1000, cliente: 'pf', dataServico: DATA_VIGENCIA },
    PACOTE_2027,
  );
  assert.equal(r.imposto.aliquotaEfetiva, 0.0735);
  assert.equal(r.imposto.reducao, 0.3);
  assert.equal(r.precoCliente, 1073.5);
  assert.ok(r.cenarioAlternativo, 'cenário alternativo presente');
  assert.equal(r.cenarioAlternativo.imposto.aliquotaEfetiva, 0.042);
  assert.equal(r.cenarioAlternativo.precoCliente, 1042);
  const texto = [...(r.cenarioAlternativo.alertas ?? []), r.cenarioAlternativo.alerta ?? ''].join(' ');
  assert.match(texto, /educa[çc][ãa]o desportiva|NBS|classifica/i);
});

test('T3 social media regime regular: sem redução → 10,50%, R$ 1.105,00', () => {
  const r = calcular(
    { perfil: 'social_media', regime: 'presumido', modo: 'lucro_desejado', lucroDesejado: 1000, cliente: 'empresa', dataServico: DATA_VIGENCIA },
    PACOTE_2027,
  );
  assert.equal(r.imposto.aliquotaEfetiva, 0.105);
  assert.equal(r.imposto.reducao, 0);
  assert.equal(r.imposto.cbs, 104);
  assert.equal(r.imposto.ibs, 1);
  assert.equal(r.precoCliente, 1105);
});

test('tecnologia: padrão 10,50% como premissa provisória declarada (spec §4.4)', () => {
  const r = calcular(
    { perfil: 'tecnologia', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 1000, cliente: 'empresa', dataServico: DATA_VIGENCIA },
    PACOTE_2027,
  );
  assert.equal(r.precoCliente, 1105);
  assert.match(r.premissas.join(' '), /provis[óo]ria|confirma[çc][ãa]o/i);
});

// ---------- T4: preço final travado em R$ 1.000 → erosão da base ----------

test('T4 base do preço final travado: 904,98 / 931,53 / 950,12 / 959,69', () => {
  assert.equal(baseDoPrecoFinal(1000, 0.105), 904.98);
  assert.equal(baseDoPrecoFinal(1000, 0.0735), 931.53);
  assert.equal(baseDoPrecoFinal(1000, 0.0525), 950.12);
  assert.equal(baseDoPrecoFinal(1000, 0.042), 959.69);
});

test('manter preço: preço travado mostra base erodida e lucro estimado', () => {
  const r = calcular(
    { perfil: 'social_media', regime: 'presumido', modo: 'manter_preco', precoAtual: 1000, cliente: 'pf', dataServico: DATA_VIGENCIA },
    PACOTE_2027,
  );
  assert.equal(r.precoCliente, 1000);
  assert.equal(r.valorServico, 904.98);
  assert.equal(r.imposto.total, 95.02);
  assert.equal(r.lucroEstimado, 904.98);
});

// ---------- Lucro-alvo iterativo e entrada inválida ----------

test('lucro-alvo converge com refinamento (custos/taxas/ISS/IR/INSS separados)', () => {
  const r = calcular(
    {
      perfil: 'nutricionista', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 2000,
      cliente: 'pf', dataServico: DATA_VIGENCIA,
      refinamento: { custos: 300, taxas: 50, iss: 40, ir: 100, inss: 220 },
    },
    PACOTE_2027,
  );
  assert.equal(r.valorServico, 2710);
  assert.equal(r.lucroEstimado, 2000);
  assert.equal(r.precoCliente, 2823.82); // 2710 × 1,042
});

test('créditos reduzem o imposto a recolher, não viram receita (spec §3.4)', () => {
  const r = calcular(
    {
      perfil: 'social_media', regime: 'presumido', modo: 'lucro_desejado', lucroDesejado: 1000,
      cliente: 'empresa', dataServico: DATA_VIGENCIA, refinamento: { creditos: 30 },
    },
    PACOTE_2027,
  );
  assert.equal(r.imposto.total, 105);
  assert.equal(r.imposto.creditos, 30);
  assert.equal(r.imposto.liquido, 75);
  assert.equal(r.lucroEstimado, 1000);
});

test('entrada inválida: lucro/preço ≤ 0 retorna erro declarado, sem divisão por zero', () => {
  for (const entrada of [
    { perfil: 'personal', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 0, dataServico: DATA_VIGENCIA },
    { perfil: 'personal', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: -500, dataServico: DATA_VIGENCIA },
    { perfil: 'personal', regime: 'pf', modo: 'manter_preco', precoAtual: 0, dataServico: DATA_VIGENCIA },
    { perfil: 'personal', regime: 'pf', modo: 'manter_preco', dataServico: DATA_VIGENCIA },
  ]) {
    const r = calcular(entrada, PACOTE_2027);
    assert.equal(r.erro, 'entrada_invalida');
    assert.ok(r.mensagem);
    assert.equal(r.precoCliente, null);
  }
  assert.equal(baseDoPrecoFinal(0, 0.105), null);
  assert.equal(baseDoPrecoFinal(1000, -1), null);
});

// ---------- Regimes sem redução percentual no DAS / nano ----------

test('Simples dentro do DAS: redução percentual nunca se aplica; tabela [FALTA] = imposto null', () => {
  const r = calcular(
    { perfil: 'nutricionista', regime: 'simples_das', modo: 'lucro_desejado', lucroDesejado: 1000, cliente: 'pf', dataServico: DATA_VIGENCIA },
    PACOTE_2027,
  );
  assert.equal(r.imposto.total, null);
  assert.equal(r.imposto.aliquotaEfetiva, null);
  assert.match([...r.premissas, ...r.alertas].join(' '), /DAS/);
  assert.match(r.premissas.join(' '), /FALTA|confirmar/i);
});

test('nano: não contribuinte de IBS/CBS → imposto zero com alertas de IR/INSS', () => {
  const r = calcular(
    { perfil: 'personal', regime: 'nano', modo: 'lucro_desejado', lucroDesejado: 1000, cliente: 'pf', dataServico: DATA_VIGENCIA },
    PACOTE_2027,
  );
  assert.equal(r.imposto.total, 0);
  assert.equal(r.precoCliente, 1000);
  assert.match(r.alertas.join(' '), /IR|INSS/);
});

// ---------- T5: DAS vs híbrido, cliente PF vs empresa ----------

test('T5 DAS vs híbrido: crédito só recolhido no DAS, cheio no híbrido; preço por fora no híbrido', () => {
  const base = {
    perfil: 'social_media', regime: 'simples_hibrido', modo: 'lucro_desejado',
    lucroDesejado: 1000, dataServico: DATA_VIGENCIA,
  };
  const paraEmpresa = compararRegimes({ ...base, cliente: 'empresa', clienteRegime: 'presumido' }, PACOTE_2027);
  const troca = paraEmpresa.find((c) => c.id === 'trocar_regime');
  const das = troca.comparacoes.find((c) => c.regime === 'simples_das');
  const hibrido = troca.comparacoes.find((c) => c.regime === 'simples_hibrido');
  assert.equal(das.creditoCliente.tipo, 'somente_recolhido');
  assert.equal(das.creditoCliente.valor, null); // tabela DAS [FALTA], sem inventar
  assert.equal(das.reducaoPercentualAplicada, false);
  assert.equal(hibrido.creditoCliente.tipo, 'cheio');
  assert.equal(hibrido.creditoCliente.valor, 105);
  assert.equal(hibrido.precoCliente, 1105); // IBS/CBS por fora aparece no preço

  const paraPf = compararRegimes({ ...base, cliente: 'pf' }, PACOTE_2027);
  const trocaPf = paraPf.find((c) => c.id === 'trocar_regime');
  for (const c of trocaPf.comparacoes) {
    assert.equal(c.creditoCliente.valor, 0, `${c.regime}: cliente PF não recupera imposto`);
  }
});

test('cenários mínimos: manter preço, repassar, absorver, trocar de regime (spec §6.3)', () => {
  const cenarios = compararRegimes(
    { perfil: 'personal', regime: 'pf', modo: 'manter_preco', precoAtual: 1000, cliente: 'pf', dataServico: DATA_VIGENCIA },
    PACOTE_2027,
  );
  assert.deepEqual(cenarios.map((c) => c.id), ['manter_preco', 'repassar', 'absorver', 'trocar_regime']);
  const repassar = cenarios.find((c) => c.id === 'repassar');
  assert.equal(repassar.resultado.precoCliente, 1073.5);
  const absorver = cenarios.find((c) => c.id === 'absorver');
  assert.equal(absorver.resultado.precoCliente, 1000);
  assert.equal(absorver.resultado.valorServico, 931.53);
});

test('PF vs PJ com custo completo: patronal/pró-labore/contabilidade sem padrão inventado', () => {
  const semDados = compararRegimes(
    { perfil: 'tecnologia', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 5000, cliente: 'empresa', dataServico: DATA_VIGENCIA },
    PACOTE_2027,
  ).find((c) => c.id === 'trocar_regime');
  const pj = semDados.comparacoes.find((c) => c.regime === 'presumido');
  assert.equal(pj.custoCompleto.patronal, null);
  assert.equal(pj.custoCompleto.proLabore, null);
  assert.equal(pj.custoCompleto.contabilidade, null);
  assert.match(pj.premissas.join(' '), /FALTA|informe|confirmar/i);

  const comDados = compararRegimes(
    {
      perfil: 'tecnologia', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 5000,
      cliente: 'empresa', dataServico: DATA_VIGENCIA,
      refinamento: { patronal: 400, proLabore: 2000, contabilidade: 300 },
    },
    PACOTE_2027,
  ).find((c) => c.id === 'trocar_regime');
  const pj2 = comDados.comparacoes.find((c) => c.regime === 'presumido');
  assert.equal(pj2.custoCompleto.total, 2700);
});

// ---------- T6: fronteira de data e vigência como dado ----------

test('T6 fronteira: 2027-02-28 pré-vigência sem conta inventada; 2027-03-01 com IBS/CBS', () => {
  const entrada = { perfil: 'nutricionista', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 1000, cliente: 'pf' };
  const antes = calcular({ ...entrada, dataServico: '2027-02-28' }, PACOTE_2027);
  assert.equal(antes.periodo, 'pre_vigencia');
  assert.equal(antes.imposto.total, null);
  assert.equal(antes.imposto.cbs, null);
  assert.equal(antes.imposto.ibs, null);
  assert.match(antes.premissas.join(' '), /2026-12-31|pr[ée]-vig[êe]ncia|regime vigente/i);

  const depois = calcular({ ...entrada, dataServico: '2027-03-01' }, PACOTE_2027);
  assert.equal(depois.periodo, 'vigencia');
  assert.equal(depois.precoCliente, 1042);

  assert.equal(periodoDaSimulacao('2027-02-28', PACOTE_2027), 'pre_vigencia');
  assert.equal(periodoDaSimulacao('2027-03-01', PACOTE_2027), 'vigencia');
});

test('T6 trocar vigenciaCobranca no pacote clonado muda o resultado sem tocar no motor', () => {
  const pacoteClonado = structuredClone(PACOTE_2027);
  pacoteClonado.vigenciaCobranca = '2027-01-01';
  const entrada = {
    perfil: 'nutricionista', regime: 'pf', modo: 'lucro_desejado',
    lucroDesejado: 1000, cliente: 'pf', dataServico: '2027-02-15',
  };
  assert.equal(calcular(entrada, PACOTE_2027).periodo, 'pre_vigencia');
  const comNovaData = calcular(entrada, pacoteClonado);
  assert.equal(comNovaData.periodo, 'vigencia');
  assert.equal(comNovaData.precoCliente, 1042);
});

// ---------- Checklist (Task 6 do plano) ----------

test('checklist PF: CNPJ técnico, inscrição municipal, NFS-e com destaque, protocolos', () => {
  const itens = checklist(
    { perfil: 'personal', regime: 'pf', cliente: 'pf', dataServico: DATA_VIGENCIA },
    PACOTE_2027,
  );
  const texto = itens.map((i) => `${i.titulo} ${i.detalhe}`).join(' | ');
  assert.match(texto, /CNPJ t[ée]cnico/i);
  assert.match(texto, /inscri[çc][ãa]o municipal/i);
  assert.match(texto, /NFS-e/i);
  assert.match(texto, /protocolo/i);
  for (const i of itens) {
    assert.match(i.premissa, /confirme na prefeitura\/com contador/i);
  }
  // Não cravar janeiro como obrigação de cobrança ([FALTA] spec §5.3)
  assert.doesNotMatch(texto, /janeiro[^.]*obriga[çc][ãa]o de cobran[çc]a/i);
});

test('checklist multi-fontes: aviso de múltiplas inscrições (T8)', () => {
  const itens = checklist(
    {
      perfil: 'personal', regime: 'pf', cliente: 'pf', dataServico: DATA_VIGENCIA,
      fontes: [
        { tipo: 'servico', valor: 60000 },
        { tipo: 'palestras', valor: 20000 },
        { tipo: 'cursos', valor: 10000 },
      ],
    },
    PACOTE_2027,
  );
  assert.match(itens.map((i) => `${i.titulo} ${i.detalhe}`).join(' | '), /m[úu]ltiplas inscri[çc][õo]es/i);
});
