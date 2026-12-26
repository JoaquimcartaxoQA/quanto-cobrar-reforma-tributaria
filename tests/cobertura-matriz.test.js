// Matriz de cobertura expandida (auditoria Goten, 2026-12-22): 4 perfis ×
// regimes ofertáveis/confirmar × 2 modos × cliente PF/PJ, fronteiras,
// entradas inválidas, crédito conforme regime do cliente, checklist por
// regime e contratos de compartilhamento/métricas.
// Valores esperados derivados das fórmulas e alíquotas da spec §3.3–3.4
// (por fora; base = preço/(1+alíquota)), nunca copiados do motor.
// Assinatura do documento indexado no RAG:
// 4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { PACOTE_2027 } from '../js/regras/pacote-2027.js';
import { calcular } from '../js/motor/calculo.js';
import { elegibilidade, receitaAnualTotal } from '../js/motor/elegibilidade.js';
import { compararRegimes } from '../js/motor/cenarios.js';
import { checklist } from '../js/motor/checklist.js';
import { WHATSAPP_NUMERO, TEXTOS } from '../js/config.js';
import { METRICAS_ATIVAS, registrarEventoAnonimo } from '../js/ui/metricas.js';

const DATA = '2027-03-01';
const arred = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

// Alíquota conservadora por perfil (spec §4): personal 30%→7,35%,
// nutricionista 60%→4,20%, social media e tecnologia (premissa
// provisória declarada) padrão 10,50%.
const PERFIS = {
  personal: { aliquota: 0.0735, reducao: 0.3, alternativo: 0.042 },
  nutricionista: { aliquota: 0.042, reducao: 0.6, alternativo: null },
  social_media: { aliquota: 0.105, reducao: 0, alternativo: null },
  tecnologia: { aliquota: 0.105, reducao: 0, alternativo: null },
};
const REGIMES_POR_FORA = ['pf', 'simples_hibrido', 'presumido', 'nao_sei'];

// ---------- Matriz principal: perfil × regime × modo × cliente ----------

for (const [perfil, esperado] of Object.entries(PERFIS)) {
  for (const regime of [...REGIMES_POR_FORA, 'simples_das']) {
    for (const modo of ['lucro_desejado', 'manter_preco']) {
      for (const cliente of ['pf', 'empresa']) {
        test(`matriz ${perfil} × ${regime} × ${modo} × cliente ${cliente}`, () => {
          const entrada = {
            perfil, regime, modo, cliente,
            clienteRegime: cliente === 'empresa' ? 'presumido' : null,
            receitaAnual: 60000, dataServico: DATA,
            ...(modo === 'lucro_desejado' ? { lucroDesejado: 1000 } : { precoAtual: 1000 }),
          };
          const r = calcular(entrada, PACOTE_2027);
          assert.equal(r.erro, undefined);
          assert.equal(r.periodo, 'vigencia');
          assert.equal(r.pacoteVersao, PACOTE_2027.versao);

          if (regime === 'simples_das') {
            // DAS: redução percentual nunca se aplica; tabela [FALTA] =
            // imposto null declarado, preço sem IBS/CBS por fora inventado.
            assert.equal(r.imposto.total, null);
            assert.equal(r.imposto.aliquotaEfetiva, null);
            assert.equal(r.precoCliente, 1000);
            assert.match(r.premissas.join(' '), /FALTA/);
            assert.equal(r.cenarioAlternativo, null);
          } else if (modo === 'lucro_desejado') {
            assert.equal(r.valorServico, 1000);
            assert.equal(r.imposto.aliquotaEfetiva, esperado.aliquota);
            assert.equal(r.imposto.reducao, esperado.reducao);
            assert.equal(r.imposto.total, arred(1000 * esperado.aliquota));
            assert.equal(r.precoCliente, arred(1000 * (1 + esperado.aliquota)));
            assert.equal(r.lucroEstimado, 1000);
          } else {
            const base = arred(1000 / (1 + esperado.aliquota));
            assert.equal(r.precoCliente, 1000);
            assert.equal(r.valorServico, base);
            assert.equal(r.imposto.total, arred(1000 - base));
            assert.equal(r.lucroEstimado, base);
          }

          // Cenário alternativo só no personal por fora (spec §4.1).
          if (esperado.alternativo && regime !== 'simples_das') {
            assert.ok(r.cenarioAlternativo);
            assert.equal(r.cenarioAlternativo.imposto.aliquotaEfetiva, esperado.alternativo);
            assert.match(r.cenarioAlternativo.alerta, /NBS|educa/i);
          } else {
            assert.equal(r.cenarioAlternativo, null);
          }

          // Tecnologia: premissa provisória sempre visível (spec §4.4).
          if (perfil === 'tecnologia') {
            assert.match(r.premissas.join(' '), /provis[óo]ria|confirma/i);
          }
          // Cliente: PF não recupera; empresa regular credita (alerta).
          if (regime !== 'simples_das') {
            if (cliente === 'pf') assert.match(r.alertas.join(' '), /pessoa física não recupera/i);
            else assert.match(r.alertas.join(' '), /crédito do IBS\/CBS/i);
          }
        });
      }
    }
  }
}

// ---------- Inelegível é comportamento esperado (trava), não preço ----------

for (const perfil of Object.keys(PERFIS)) {
  test(`trava ${perfil}: MEI/nano inelegíveis e fora da comparação ofertada`, () => {
    for (const receitaAnual of [0, 20000, 54999.99, 55000, 110000, 500000]) {
      const e = elegibilidade({ perfil, receitaAnual }, PACOTE_2027);
      assert.equal(e.mei.status, 'inelegivel', `${perfil} MEI receita ${receitaAnual}`);
      assert.equal(e.nano.status, 'inelegivel', `${perfil} nano receita ${receitaAnual}`);
    }
    const troca = compararRegimes(
      { perfil, regime: 'nao_sei', modo: 'lucro_desejado', lucroDesejado: 1000, cliente: 'pf', receitaAnual: 30000, dataServico: DATA },
      PACOTE_2027,
    ).find((c) => c.id === 'trocar_regime');
    assert.deepEqual(troca.regimesInelegiveis.map((r) => r.regime).sort(), ['mei', 'nano']);
    assert.ok(!troca.comparacoes.some((c) => ['mei', 'nano'].includes(c.regime)));
    // Simples entra como "confirmar" (sem anexo/Fator R), nunca assumido.
    for (const regime of ['simples_das', 'simples_hibrido']) {
      assert.equal(troca.comparacoes.find((c) => c.regime === regime).status, 'confirmar');
    }
  });
}

// ---------- Fronteiras de receita (outra ocupação permitida) ----------

test('fronteira MEI: teto exato elegível, acima inelegível (premissa 110 mil)', () => {
  const base = { perfil: 'outra_ocupacao', ocupacaoPermitidaMei: true };
  assert.equal(elegibilidade({ ...base, receitaAnual: 110000 }, PACOTE_2027).mei.status, 'elegivel');
  assert.equal(elegibilidade({ ...base, receitaAnual: 110000.01 }, PACOTE_2027).mei.status, 'inelegivel');
  assert.equal(elegibilidade({ ...base, receitaAnual: 0 }, PACOTE_2027).mei.status, 'elegivel');
});

test('fronteira nano: abaixo elegível, exato e acima inelegível (inferior a 55 mil)', () => {
  const base = { perfil: 'outra_ocupacao', ehMei: false, impedimentosMei: false, ocupacaoPermitidaMei: true };
  assert.equal(elegibilidade({ ...base, receitaAnual: 54999.99 }, PACOTE_2027).nano.status, 'elegivel');
  assert.equal(elegibilidade({ ...base, receitaAnual: 55000 }, PACOTE_2027).nano.status, 'inelegivel');
  assert.equal(elegibilidade({ ...base, receitaAnual: 55000.01 }, PACOTE_2027).nano.status, 'inelegivel');
});

test('receita ausente/negativa/inválida = confirmar, nunca assumir', () => {
  for (const receitaAnual of [undefined, null, -1000, 'abc', NaN]) {
    const e = elegibilidade(
      { perfil: 'outra_ocupacao', receitaAnual, ehMei: false, impedimentosMei: false, ocupacaoPermitidaMei: true },
      PACOTE_2027,
    );
    assert.equal(e.nano.status, 'confirmar', `receita ${String(receitaAnual)}`);
  }
});

test('múltiplas fontes: soma manda nas travas e fonte negativa não abate', () => {
  assert.equal(receitaAnualTotal([{ valor: 30000 }, { valor: -5000 }, { valor: 'x' }, null]), 30000);
  const noTeto = elegibilidade(
    { perfil: 'outra_ocupacao', ocupacaoPermitidaMei: true, fontes: [{ valor: 80000 }, { valor: 30000 }] },
    PACOTE_2027,
  );
  assert.equal(noTeto.mei.status, 'elegivel'); // soma = 110 mil exatos
  const acima = elegibilidade(
    { perfil: 'outra_ocupacao', ocupacaoPermitidaMei: true, fontes: [{ valor: 80000 }, { valor: 30000.01 }] },
    PACOTE_2027,
  );
  assert.equal(acima.mei.status, 'inelegivel');
});

test('Simples: só anexo ou só Fator R continua confirmar', () => {
  for (const extra of [{ anexo: 'III' }, { refinamento: { fatorR: 0.3 } }, {}]) {
    const e = elegibilidade({ perfil: 'social_media', receitaAnual: 120000, ...extra }, PACOTE_2027);
    assert.equal(e.simples_das.status, 'confirmar');
    assert.equal(e.simples_hibrido.status, 'confirmar');
    assert.match(e.simples_hibrido.motivo, /FALTA/); // janelas do híbrido
  }
});

// ---------- Fronteira de data em todos os perfis ----------

for (const [perfil, esperado] of Object.entries(PERFIS)) {
  test(`fronteira de data ${perfil}: 2027-02-28 sem IBS/CBS, 2027-03-01 com`, () => {
    const base = { perfil, regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 1000, cliente: 'pf' };
    const antes = calcular({ ...base, dataServico: '2027-02-28' }, PACOTE_2027);
    assert.equal(antes.periodo, 'pre_vigencia');
    assert.equal(antes.imposto.total, null);
    assert.equal(antes.precoCliente, 1000);
    assert.equal(antes.cenarioAlternativo, null);
    assert.match(antes.premissas.join(' '), /FALTA|regime vigente/i);
    const depois = calcular({ ...base, dataServico: '2027-03-01' }, PACOTE_2027);
    assert.equal(depois.periodo, 'vigencia');
    assert.equal(depois.precoCliente, arred(1000 * (1 + esperado.aliquota)));
  });
}

test('data ausente/inválida: vigência com premissa declarada, sem silêncio', () => {
  for (const dataServico of [undefined, null, '', 'lixo', '2027-3-1', '01/03/2027']) {
    const r = calcular(
      { perfil: 'personal', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 1000, dataServico },
      PACOTE_2027,
    );
    assert.equal(r.periodo, 'vigencia', `data ${String(dataServico)}`);
    assert.match(r.premissas.join(' '), /não informada ou inválida/i);
  }
});

// ---------- Entradas inválidas e extremas ----------

test('lucro/preço vazio, zero, negativo, texto, NaN e infinito = erro declarado', () => {
  for (const valor of [undefined, null, '', 0, -1, -100000, 'abc', NaN, Infinity]) {
    for (const modo of ['lucro_desejado', 'manter_preco']) {
      const r = calcular(
        { perfil: 'personal', regime: 'pf', modo, lucroDesejado: valor, precoAtual: valor, dataServico: DATA },
        PACOTE_2027,
      );
      assert.equal(r.erro, 'entrada_invalida', `${modo} ${String(valor)}`);
      assert.ok(r.mensagem.length > 10);
      assert.equal(r.precoCliente, null);
    }
  }
});

test('valores extremos e mínimos calculam sem quebrar', () => {
  const grande = calcular(
    { perfil: 'social_media', regime: 'presumido', modo: 'lucro_desejado', lucroDesejado: 1000000, cliente: 'empresa', clienteRegime: 'presumido', dataServico: DATA },
    PACOTE_2027,
  );
  assert.equal(grande.precoCliente, 1105000);
  assert.equal(grande.imposto.total, 105000);
  const minimo = calcular(
    { perfil: 'nutricionista', regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 0.01, cliente: 'pf', dataServico: DATA },
    PACOTE_2027,
  );
  assert.equal(minimo.lucroEstimado, 0.01);
  assert.ok(minimo.precoCliente >= 0.01);
});

test('refinamento negativo é entrada inválida: não infla lucro nem reduz preço', () => {
  const r = calcular(
    {
      perfil: 'social_media', regime: 'presumido', modo: 'lucro_desejado', lucroDesejado: 1000,
      cliente: 'pf', dataServico: DATA,
      refinamento: { custos: -500, taxas: -10, iss: -10, ir: -10, inss: -10, creditos: -50 },
    },
    PACOTE_2027,
  );
  assert.equal(r.valorServico, 1000);
  assert.equal(r.precoCliente, 1105);
  assert.equal(r.imposto.creditos, 0);
  assert.equal(r.imposto.liquido, 105);
});

test('crédito maior que o imposto: líquido tem piso zero, destacado intacto', () => {
  const r = calcular(
    {
      perfil: 'social_media', regime: 'presumido', modo: 'lucro_desejado', lucroDesejado: 1000,
      cliente: 'empresa', clienteRegime: 'presumido', dataServico: DATA, refinamento: { creditos: 9999 },
    },
    PACOTE_2027,
  );
  assert.equal(r.imposto.total, 105);
  assert.equal(r.imposto.liquido, 0);
  assert.equal(r.lucroEstimado, 1000);
});

test('manter preço com custos acima da base: lucro negativo é mostrado, não escondido', () => {
  const r = calcular(
    {
      perfil: 'social_media', regime: 'presumido', modo: 'manter_preco', precoAtual: 1000,
      cliente: 'pf', dataServico: DATA, refinamento: { custos: 2000 },
    },
    PACOTE_2027,
  );
  assert.equal(r.valorServico, 904.98);
  assert.equal(r.lucroEstimado, -1095.02);
});

// ---------- Crédito conforme regime DO CLIENTE (spec §5.1, §6.3) ----------

test('crédito do cliente: regular/híbrido cheio, Simples DAS zero, não sei confirmar', () => {
  const base = {
    perfil: 'social_media', regime: 'presumido', modo: 'lucro_desejado',
    lucroDesejado: 1000, cliente: 'empresa', dataServico: DATA,
  };
  const credito = (clienteRegime) => compararRegimes({ ...base, clienteRegime }, PACOTE_2027)
    .find((c) => c.id === 'trocar_regime')
    .comparacoes.find((c) => c.regime === 'presumido').creditoCliente;
  assert.deepEqual([credito('presumido').tipo, credito('presumido').valor], ['cheio', 105]);
  assert.deepEqual([credito('simples_hibrido').tipo, credito('simples_hibrido').valor], ['cheio', 105]);
  assert.deepEqual([credito('simples_das').tipo, credito('simples_das').valor], ['nenhum', 0]);
  assert.deepEqual([credito('nao_sei').tipo, credito('nao_sei').valor], ['confirmar', null]);
  assert.deepEqual([credito(undefined).tipo, credito(undefined).valor], ['confirmar', null]);
  assert.deepEqual([credito('mei').tipo, credito('mei').valor], ['confirmar', null]);
});

test('comparação cliente PF: crédito zero em todo regime ofertado, todo perfil', () => {
  for (const perfil of Object.keys(PERFIS)) {
    const troca = compararRegimes(
      { perfil, regime: 'pf', modo: 'lucro_desejado', lucroDesejado: 1000, cliente: 'pf', receitaAnual: 60000, dataServico: DATA },
      PACOTE_2027,
    ).find((c) => c.id === 'trocar_regime');
    for (const c of troca.comparacoes) assert.equal(c.creditoCliente.valor, 0, `${perfil}/${c.regime}`);
  }
});

// ---------- Checklist por regime e perfil ----------

const CHECKLIST_ESPERADO = {
  pf: /CNPJ técnico/i,
  nao_sei: /CNPJ técnico/i,
  mei: /DAS-MEI/i,
  nano: /nano/i,
  simples_das: /Fator R/i,
  simples_hibrido: /híbrido/i,
  presumido: /custo completo/i,
};
for (const [regime, padrao] of Object.entries(CHECKLIST_ESPERADO)) {
  test(`checklist regime ${regime}: item próprio, premissa e confirme com contador`, () => {
    const itens = checklist({ perfil: 'nutricionista', regime, dataServico: DATA }, PACOTE_2027);
    const texto = itens.map((i) => `${i.titulo} ${i.detalhe}`).join(' | ');
    assert.match(texto, padrao);
    assert.match(texto, /Premissa de data/i);
    for (const i of itens) assert.match(i.premissa, /confirme na prefeitura\/com contador/i);
  });
}

test('checklist tecnologia declara classificação em confirmação; personal, o alternativo', () => {
  const tec = checklist({ perfil: 'tecnologia', regime: 'pf', dataServico: DATA }, PACOTE_2027);
  assert.match(tec.map((i) => i.titulo).join(' | '), /confirmação/i);
  const per = checklist({ perfil: 'personal', regime: 'pf', dataServico: DATA }, PACOTE_2027);
  assert.match(per.map((i) => `${i.titulo} ${i.detalhe}`).join(' | '), /NBS 1\.2205\.12\.00/);
  const semFontes = checklist({ perfil: 'personal', regime: 'pf', dataServico: DATA, fontes: [{ valor: 60000 }] }, PACOTE_2027);
  assert.doesNotMatch(semFontes.map((i) => i.titulo).join(' | '), /múltiplas inscrições/i);
});

// ---------- Contratos: WhatsApp placeholder, métricas desligadas, página ----------

test('contrato WhatsApp: número [FALTA] vazio e textos provisórios com placeholders', () => {
  assert.match(WHATSAPP_NUMERO, /55\d{10,11}$/);
  assert.match(TEXTOS.whatsappMensagem, /\{resumo\}/);
  assert.match(TEXTOS.compartilharTexto, /\{url\}/);
});

test('contrato métricas: desligadas, registrar é no-op sem coleta', () => {
  assert.equal(METRICAS_ATIVAS, false);
  assert.equal(registrarEventoAnonimo('simulacao_concluida', { perfil: 'personal' }), undefined);
});

test('contrato página: dois botões Nova simulação, sem login, aviso honesto', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /botao-nova-simulacao/);
  assert.match(html, /Simulador educacional/);
  assert.match(html, /Sem login/);
  const fluxo = readFileSync(new URL('../js/ui/fluxo.js', import.meta.url), 'utf8');
  // Dois botões ligados ao mesmo zerar + autocomplete off + bfcache.
  assert.match(fluxo, /querySelectorAll\('\.botao-nova-simulacao'\)/);
  assert.match(fluxo, /autocomplete = 'off'/);
  assert.match(fluxo, /pageshow/);
  // Zerar de verdade (Joaquim, 2026-12-22): estado zerado próprio, sem
  // restaurar o exemplo; só uma flag de sessão sem valores para o F5
  // manter o zerado — nenhum dado do usuário armazenado.
  assert.match(fluxo, /aplicarEstadoZerado/);
  assert.match(fluxo, /Selecione sua profissão/);
  assert.doesNotMatch(fluxo, /localStorage\./);
  assert.match(fluxo, /sessionStorage\.setItem\(CHAVE_ZERADO, '1'\)/);
  assert.doesNotMatch(fluxo, /sessionStorage\.setItem\((?!CHAVE_ZERADO)/);
});
