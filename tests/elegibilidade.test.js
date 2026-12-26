// Testes de elegibilidade — T7/T8 da spec §12.2 + Review Focus do plano.
// Assinatura do documento indexado no RAG: 4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae
import test from 'node:test';
import assert from 'node:assert/strict';

import { PACOTE_2027 } from '../js/regras/pacote-2027.js';
import { elegibilidade, receitaAnualTotal } from '../js/motor/elegibilidade.js';

test('T7 personal/nutricionista/social media/tecnologia sem MEI/nano pelo nome do perfil', () => {
  for (const perfil of ['personal', 'nutricionista', 'social_media', 'tecnologia']) {
    const e = elegibilidade({ perfil, receitaAnual: 30000 }, PACOTE_2027);
    assert.equal(e.mei.status, 'inelegivel', `${perfil} MEI`);
    assert.equal(e.nano.status, 'inelegivel', `${perfil} nano`);
    assert.ok(e.mei.motivo && e.nano.motivo);
  }
});

test('T7 ganhar pouco não basta: profissão fora do MEI não recebe dispensa do nano', () => {
  const e = elegibilidade({ perfil: 'nutricionista', receitaAnual: 20000 }, PACOTE_2027);
  assert.equal(e.nano.status, 'inelegivel');
  assert.match(e.nano.motivo, /ocupa[çc][ãa]o|MEI|regulamentada/i);
});

test('nano só com os 4 requisitos cumulativos (spec §5.2)', () => {
  const ok = elegibilidade(
    { perfil: 'outra_ocupacao', receitaAnual: 40000, ehMei: false, impedimentosMei: false, ocupacaoPermitidaMei: true },
    PACOTE_2027,
  );
  assert.equal(ok.nano.status, 'elegivel');

  const ehMei = elegibilidade(
    { perfil: 'outra_ocupacao', receitaAnual: 40000, ehMei: true, impedimentosMei: false, ocupacaoPermitidaMei: true },
    PACOTE_2027,
  );
  assert.equal(ehMei.nano.status, 'inelegivel');

  const comImpedimento = elegibilidade(
    { perfil: 'outra_ocupacao', receitaAnual: 40000, ehMei: false, impedimentosMei: true, ocupacaoPermitidaMei: true },
    PACOTE_2027,
  );
  assert.equal(comImpedimento.nano.status, 'inelegivel');

  const ocupacaoFora = elegibilidade(
    { perfil: 'outra_ocupacao', receitaAnual: 40000, ehMei: false, impedimentosMei: false, ocupacaoPermitidaMei: false },
    PACOTE_2027,
  );
  assert.equal(ocupacaoFora.nano.status, 'inelegivel');
});

test('receita no limite exato do nano (R$ 55 mil) = inelegível: regra é "inferior a"', () => {
  const base = { perfil: 'outra_ocupacao', ehMei: false, impedimentosMei: false, ocupacaoPermitidaMei: true };
  assert.equal(elegibilidade({ ...base, receitaAnual: 55000 }, PACOTE_2027).nano.status, 'inelegivel');
  assert.equal(elegibilidade({ ...base, receitaAnual: 54999.99 }, PACOTE_2027).nano.status, 'elegivel');
  assert.equal(elegibilidade({ ...base, receitaAnual: 60000 }, PACOTE_2027).nano.status, 'inelegivel');
});

test('falta de dado = confirmar, nunca assumir (spec §5.2)', () => {
  const e = elegibilidade({ perfil: 'outra_ocupacao', receitaAnual: 40000 }, PACOTE_2027);
  assert.equal(e.nano.status, 'confirmar');
  assert.equal(e.mei.status, 'confirmar');
});

test('Simples sem anexo/Fator R = confirmar; com dados = elegível com premissa de tabela', () => {
  const sem = elegibilidade({ perfil: 'social_media', receitaAnual: 120000 }, PACOTE_2027);
  assert.equal(sem.simples_das.status, 'confirmar');
  assert.equal(sem.simples_hibrido.status, 'confirmar');
  assert.match(sem.simples_das.motivo, /anexo|Fator R/i);

  const com = elegibilidade(
    { perfil: 'social_media', receitaAnual: 120000, anexo: 'III', refinamento: { fatorR: 0.3 } },
    PACOTE_2027,
  );
  assert.equal(com.simples_das.status, 'elegivel');
  assert.match(com.simples_das.motivo, /FALTA|tabela|confirmar/i);
});

test('PF contribuinte e Presumido/regime regular sempre ofertáveis', () => {
  const e = elegibilidade({ perfil: 'personal', receitaAnual: 90000 }, PACOTE_2027);
  assert.equal(e.pf.status, 'elegivel');
  assert.match(e.pf.motivo, /CNPJ t[ée]cnico/i);
  assert.equal(e.presumido.status, 'elegivel');
});

test('T8 receita anual total soma todas as fontes', () => {
  assert.equal(
    receitaAnualTotal([
      { tipo: 'servico', valor: 60000 },
      { tipo: 'palestras', valor: 20000 },
      { tipo: 'aulas', valor: 10000 },
      { tipo: 'cursos', valor: 5000 },
      { tipo: 'livros', valor: 3000 },
    ]),
    98000,
  );
  assert.equal(receitaAnualTotal([1000, 2000, 500]), 3500);
  assert.equal(receitaAnualTotal([]), 0);
  assert.equal(receitaAnualTotal(undefined), 0);
});

test('T8 trava usa a soma das fontes, não cada fonte isolada', () => {
  // Cada fonte abaixo do nano, soma acima: nano inelegível.
  const e = elegibilidade(
    {
      perfil: 'outra_ocupacao', ehMei: false, impedimentosMei: false, ocupacaoPermitidaMei: true,
      fontes: [
        { tipo: 'servico', valor: 30000 },
        { tipo: 'palestras', valor: 30000 },
      ],
    },
    PACOTE_2027,
  );
  assert.equal(e.nano.status, 'inelegivel');

  // Fontes somando acima do teto MEI (premissa 110 mil): MEI inelegível.
  const e2 = elegibilidade(
    {
      perfil: 'outra_ocupacao', ocupacaoPermitidaMei: true,
      fontes: [
        { tipo: 'servico', valor: 80000 },
        { tipo: 'cursos', valor: 40000 },
      ],
    },
    PACOTE_2027,
  );
  assert.equal(e2.mei.status, 'inelegivel');
});

test('"não sei" no regime + receita alta: não oferece MEI/nano a perfil regulamentado', () => {
  const e = elegibilidade({ perfil: 'personal', regime: 'nao_sei', receitaAnual: 200000 }, PACOTE_2027);
  assert.equal(e.mei.status, 'inelegivel');
  assert.equal(e.nano.status, 'inelegivel');
  assert.equal(e.simples_das.status, 'confirmar');
});
