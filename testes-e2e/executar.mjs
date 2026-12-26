// Suíte E2E Playwright data-driven — Quanto Cobrar na Reforma Tributária
// (auditoria de cobertura Goten, 2026-12-22, pedido de Joaquim).
//
// Dirige a UI de verdade: perfil, tipo de serviço, regime/"não sei",
// receita e fontes, modo, lucro/preço, data, cliente PF/PJ e regime do
// cliente, refinamentos; confere na tela preço, imposto R$ e %,
// enquadramento/travas, cenário alternativo, checklist e erros.
// Inelegível também é caso executado: o esperado é a trava/mensagem,
// nunca preço inventado. Lacuna [FALTA] da spec: assert do comportamento
// declarado (premissa visível/"confirmar"/abstenção), nunca valor inventado.
//
// Uso:
//   npm install            (nesta pasta; PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
//                           se já houver Chromium em cache)
//   npm test               (sobe servidor estático local equivalente)
//   BASE_URL=http://127.0.0.1:43180/ npm test   (aplicação já servida)
//
// Saída: resumo no console, resultados.json e capturas em resultados/
// (pasta ignorada pelo Git). Código de saída != 0 se algum caso falhar.

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const RAIZ_REPO = fileURLToPath(new URL('..', import.meta.url));
const DIR_RESULTADOS = fileURLToPath(new URL('resultados/', import.meta.url));

// ---------- utilidades de assert/formatação ----------

const norm = (texto) => String(texto ?? '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brl = (v) => norm(brlFmt.format(v));
const pct = (fracao) => `${(fracao * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const arred = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

function afirmar(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem);
}
function contem(texto, trecho, rotulo) {
  afirmar(norm(texto).includes(norm(trecho)), `${rotulo}: esperado conter "${trecho}"; tela: "${norm(texto).slice(0, 400)}"`);
}
function naoContem(texto, trecho, rotulo) {
  afirmar(!norm(texto).includes(norm(trecho)), `${rotulo}: não deveria conter "${trecho}"`);
}

// ---------- servidor estático equivalente (se BASE_URL não vier) ----------

const TIPOS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.md': 'text/markdown', '.json': 'application/json' };

async function subirServidor() {
  const servidor = createServer(async (req, res) => {
    try {
      const caminho = normalize(join(RAIZ_REPO, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
      if (!caminho.startsWith(RAIZ_REPO)) { res.writeHead(403).end(); return; }
      const arquivo = caminho.endsWith('/') || caminho === RAIZ_REPO ? join(RAIZ_REPO, 'index.html') : caminho;
      const dados = await readFile(arquivo);
      res.writeHead(200, { 'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream' });
      res.end(dados);
    } catch {
      res.writeHead(404).end('não encontrado');
    }
  });
  await new Promise((resolve) => servidor.listen(0, '127.0.0.1', resolve));
  return { servidor, url: `http://127.0.0.1:${servidor.address().port}/` };
}

async function executavelChromium() {
  if (process.env.PLAYWRIGHT_CHROMIUM_PATH) return process.env.PLAYWRIGHT_CHROMIUM_PATH;
  // Chromium em cache do Playwright (sem baixar navegador novo):
  // Linux em ~/.cache, Windows em %LOCALAPPDATA%\ms-playwright.
  const caches = [
    join(homedir(), '.cache', 'ms-playwright'),
    join(homedir(), 'AppData', 'Local', 'ms-playwright'),
  ];
  for (const cache of caches) {
    if (!existsSync(cache)) continue;
    const pastas = (await readdir(cache)).filter((p) => p.startsWith('chromium-')).sort().reverse();
    for (const pasta of pastas) {
      for (const rel of ['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-win64/chrome.exe', 'chrome-win/chrome.exe']) {
        const candidato = join(cache, pasta, rel);
        if (existsSync(candidato)) return candidato;
      }
    }
  }
  return undefined; // navegador padrão do Playwright instalado
}

// ---------- preenchimento da UI ----------

async function zerar(page) {
  await page.locator('#fluxo .botao-nova-simulacao').click();
  await page.waitForTimeout(80);
}

async function preencher(page, entrada) {
  await zerar(page);
  if (entrada.perfil) await page.selectOption('#perfil', entrada.perfil);
  if (entrada.servico) await page.selectOption('#tipoServico', entrada.servico);
  if (entrada.regime && !['mei', 'nano'].includes(entrada.regime)) {
    await page.selectOption('#regime', entrada.regime);
  }
  if (entrada.receita !== undefined) await page.fill('#receitaPrincipal', String(entrada.receita));
  if (entrada.fontes) {
    await page.evaluate(() => { document.querySelector('.fontes-adicionais').open = true; });
    for (const [tipo, valor] of Object.entries(entrada.fontes)) {
      await page.fill(`#fonte-${tipo}`, String(valor));
    }
  }
  if (entrada.modo) {
    await page.check(`input[name="modo"][value="${entrada.modo}"]`);
  }
  if (entrada.lucro !== undefined) await page.fill('#lucroDesejado', String(entrada.lucro));
  if (entrada.preco !== undefined) await page.fill('#precoAtual', String(entrada.preco));
  if (entrada.data) await page.fill('#dataServico', entrada.data);
  if (entrada.cliente) await page.selectOption('#cliente', entrada.cliente);
  if (entrada.clienteRegime) await page.selectOption('#clienteRegime', entrada.clienteRegime);
  if (entrada.refinamento) {
    await page.evaluate(() => { document.querySelector('.ajustes-opcionais').open = true; });
    for (const [campo, valor] of Object.entries(entrada.refinamento)) {
      await page.fill(`#ref-${campo}`, String(valor));
    }
  }
  // Live update tem debounce de 250ms.
  await page.waitForTimeout(320);
}

async function tela(page) {
  // textContent (não innerText): enquadramento/premissas/alternativo vivem
  // em <details> recolhidos, cujo conteúdo o innerText omite.
  const textoDe = (seletor) => page.evaluate(
    (s) => document.querySelector(s)?.textContent ?? '', seletor).catch(() => '');
  const [resultado, comparacao, detalhes, compartilhar, fluxo] = await Promise.all([
    textoDe('#resultado'), textoDe('#comparacao'), textoDe('#detalhes-resultado'),
    textoDe('#compartilhar'), textoDe('#fluxo'),
  ]);
  const preco = await page.locator('#resultado .preco-total').innerText().catch(() => null);
  const imposto = await page.locator('#resultado .imposto-total').innerText().catch(() => null);
  return { resultado, comparacao, detalhes, compartilhar, fluxo, preco, imposto };
}

async function cartaoRegime(page, titulo) {
  return page.evaluate((t) => {
    const cartoes = [...document.querySelectorAll('#comparacao .regime-card')];
    const cartao = cartoes.find((c) => c.querySelector('h4')?.textContent.trim() === t);
    return cartao ? cartao.textContent : '';
  }, titulo);
}

// ---------- tabela de casos ----------

const PERFIS = {
  personal: { aliquota: 0.0735, servicos: ['acompanhamento_treino', 'aula_modalidade', 'acesso_academia', 'consultoria_online'] },
  nutricionista: { aliquota: 0.042, servicos: ['consulta', 'acompanhamento', 'consultoria_online'] },
  social_media: { aliquota: 0.105, servicos: ['gestao_redes', 'producao_conteudo', 'publicidade', 'consultoria'] },
  tecnologia: { aliquota: 0.105, servicos: ['desenvolvimento_software', 'qa_testes', 'ia_automacao', 'consultoria_tecnica'] },
};
const REGIMES = ['mei', 'nano', 'pf', 'simples_das', 'simples_hibrido', 'presumido', 'nao_sei'];

const casos = [];
const caso = (grupo, nome, entrada, verificar) => casos.push({ grupo, nome, entrada, verificar });

// Matriz principal: 4 perfis × 7 regimes × 2 modos × cliente PF/PJ = 112.
for (const [perfil, dados] of Object.entries(PERFIS)) {
  for (const regime of REGIMES) {
    for (const modo of ['lucro_desejado', 'manter_preco']) {
      for (const cliente of ['pf', 'empresa']) {
        caso('matriz', `${perfil} × ${regime} × ${modo} × cliente ${cliente}`,
          {
            perfil, regime, modo, cliente,
            clienteRegime: cliente === 'empresa' ? 'presumido' : undefined,
            receita: 60000, data: '2027-03-01',
            ...(modo === 'lucro_desejado' ? { lucro: 1000 } : { preco: 1000 }),
          },
          async (page) => {
            const t = await tela(page);
            // Trava sempre visível no enquadramento e na comparação.
            contem(t.detalhes, 'MEI: Não se aplica', 'enquadramento MEI');
            contem(t.detalhes, 'Nanoempreendedor: Não se aplica', 'enquadramento nano');
            contem(t.detalhes, 'Simples Nacional dentro do DAS: Confirmar', 'enquadramento Simples');
            contem(t.comparacao, 'Não se aplicam neste caso: MEI; Nanoempreendedor', 'comparação exclui inelegíveis');
            contem(t.resultado, 'O que fazer agora', 'checklist junto ao resultado');

            if (['mei', 'nano'].includes(regime)) {
              // Inelegível: opção desabilitada na oferta, sem preço de nano.
              const desabilitada = await page.evaluate(
                (r) => document.querySelector(`#regime option[value="${r}"]`).disabled, regime);
              afirmar(desabilitada, `opção ${regime} deveria estar desabilitada para ${perfil}`);
              const rotulo = await page.evaluate(
                (r) => document.querySelector(`#regime option[value="${r}"]`).textContent, regime);
              contem(rotulo, 'não se aplica a estes perfis', 'rótulo da trava');
              return;
            }
            if (regime === 'simples_das') {
              afirmar(norm(t.preco) === brl(1000), `preço DAS esperado ${brl(1000)}, tela ${t.preco}`);
              contem(t.imposto, '—', 'imposto DAS é abstenção [FALTA], não valor inventado');
              contem(t.detalhes, '[FALTA]', 'premissa [FALTA] da tabela do DAS');
              contem(t.resultado, 'Fator R', 'checklist do Simples');
              return;
            }
            const a = dados.aliquota;
            if (modo === 'lucro_desejado') {
              afirmar(norm(t.preco) === brl(arred(1000 * (1 + a))), `preço esperado ${brl(arred(1000 * (1 + a)))}, tela ${t.preco}`);
              contem(t.imposto, brl(arred(1000 * a)), 'imposto em R$');
            } else {
              afirmar(norm(t.preco) === brl(1000), `preço travado esperado ${brl(1000)}, tela ${t.preco}`);
              const base = arred(1000 / (1 + a));
              contem(t.imposto, brl(arred(1000 - base)), 'imposto da base erodida');
              contem(t.resultado, brl(base), 'valor que fica para o serviço');
            }
            contem(t.imposto, pct(a), 'imposto em %');
            if (perfil === 'personal') {
              contem(t.detalhes, 'Cenário alternativo de classificação', 'alternativo do personal');
              contem(t.detalhes, 'NBS 1.2205.12.00', 'alerta de classificação do alternativo');
            } else {
              naoContem(t.detalhes, 'Cenário alternativo de classificação', 'sem alternativo fora do personal');
            }
            if (perfil === 'tecnologia') contem(t.detalhes, 'provisória', 'premissa provisória tecnologia');
          });
      }
    }
  }
}

// Tipos de serviço de cada profissão (classificação nunca assume redução maior).
for (const [perfil, dados] of Object.entries(PERFIS)) {
  for (const servico of dados.servicos) {
    caso('servicos', `${perfil} serviço ${servico} mantém conservador`,
      { perfil, servico, regime: 'pf', modo: 'lucro_desejado', lucro: 1000, receita: 60000, cliente: 'pf', data: '2027-03-01' },
      async (page) => {
        const t = await tela(page);
        afirmar(norm(t.preco) === brl(arred(1000 * (1 + dados.aliquota))), `preço ${t.preco}`);
        contem(t.imposto, pct(dados.aliquota), 'alíquota conservadora');
      });
  }
}

// Fronteira de data em todos os perfis.
for (const [perfil, dados] of Object.entries(PERFIS)) {
  for (const data of ['2027-02-28', '2027-03-01']) {
    caso('fronteira-data', `${perfil} em ${data}`,
      { perfil, regime: 'pf', modo: 'lucro_desejado', lucro: 1000, receita: 60000, cliente: 'pf', data },
      async (page) => {
        const t = await tela(page);
        if (data === '2027-02-28') {
          afirmar(norm(t.preco) === brl(1000), `pré-vigência sem IBS/CBS: ${t.preco}`);
          contem(t.imposto, '—', 'imposto pré-vigência é abstenção');
          contem(t.resultado, 'Janeiro–fevereiro de 2027', 'premissa de período');
          contem(t.detalhes, '[FALTA]', 'lacuna jan–fev declarada');
        } else {
          afirmar(norm(t.preco) === brl(arred(1000 * (1 + dados.aliquota))), `vigência: ${t.preco}`);
          contem(t.resultado, 'Premissa de data: cobrança IBS/CBS a partir de 01/03/2027', 'premissa de data visível');
        }
      });
  }
}

// Receita nas fronteiras nano/MEI e receita alta com "não sei" (4 perfis).
for (const perfil of Object.keys(PERFIS)) {
  for (const receita of [54999.99, 55000, 110000, 110000.01, 200000]) {
    caso('receita-fronteira', `${perfil} receita ${receita} regime não sei`,
      { perfil, regime: 'nao_sei', modo: 'lucro_desejado', lucro: 1000, receita, cliente: 'pf', data: '2027-03-01' },
      async (page) => {
        const t = await tela(page);
        contem(t.detalhes, 'MEI: Não se aplica', 'trava MEI em qualquer receita');
        contem(t.detalhes, 'Nanoempreendedor: Não se aplica', 'trava nano em qualquer receita');
        contem(t.resultado, 'CNPJ técnico', 'checklist do enquadramento provável');
      });
  }
}

// Múltiplas fontes: soma nas travas, total na tela, múltiplas inscrições.
caso('fontes', 'fontes somando 60 mil: total e aviso de múltiplas inscrições',
  { perfil: 'personal', regime: 'pf', lucro: 330, receita: 30000, fontes: { palestras: 20000, cursos: 10000 }, cliente: 'pf', data: '2027-03-01' },
  async (page) => {
    const t = await tela(page);
    contem(t.fluxo, `Receita anual total somando as fontes: ${brl(60000)}`, 'total das fontes');
    contem(t.resultado, 'Aviso de múltiplas inscrições', 'aviso T8');
    contem(t.resultado, 'por ocupação e por endereço', 'motivo do aviso');
  });
caso('fontes', 'fontes somando acima do teto MEI (120 mil): trava se mantém',
  { perfil: 'personal', regime: 'nao_sei', lucro: 1000, receita: 80000, fontes: { palestras: 40000 }, cliente: 'empresa', clienteRegime: 'presumido', data: '2027-03-01' },
  async (page) => {
    const t = await tela(page);
    contem(t.fluxo, brl(120000), 'soma das fontes');
    contem(t.detalhes, 'MEI: Não se aplica', 'trava MEI');
    contem(t.resultado, 'Aviso de múltiplas inscrições', 'aviso T8');
  });
caso('fontes', 'todas as fontes adicionais preenchidas',
  { perfil: 'tecnologia', regime: 'pf', lucro: 5000, receita: 60000, fontes: { palestras: 10000, aulas: 8000, cursos: 12000, livros: 3000 }, cliente: 'empresa', clienteRegime: 'presumido', data: '2027-03-01' },
  async (page) => {
    const t = await tela(page);
    contem(t.fluxo, brl(93000), 'soma de todas as fontes');
    contem(t.resultado, 'Aviso de múltiplas inscrições', 'aviso T8');
  });
caso('fontes', 'fonte adicional negativa é ignorada na soma',
  { perfil: 'personal', regime: 'pf', lucro: 330, receita: 60000, fontes: { palestras: -5000 }, cliente: 'pf', data: '2027-03-01' },
  async (page) => {
    const t = await tela(page);
    contem(t.fluxo, brl(60000), 'soma sem abater fonte negativa');
  });

// Entradas inválidas e extremas na UI.
for (const [nome, entrada] of [
  ['lucro zero', { lucro: 0 }],
  ['lucro negativo', { lucro: -100 }],
]) {
  caso('invalidos', nome, { perfil: 'personal', regime: 'pf', receita: 60000, cliente: 'pf', data: '2027-03-01', ...entrada },
    async (page) => {
      const t = await tela(page);
      contem(t.resultado, 'Não deu para calcular com esses dados', 'cartão de erro');
      contem(t.resultado, 'Informe um lucro desejado maior que zero', 'mensagem legível');
      naoContem(t.resultado, 'entrada_invalida', 'sem código interno na tela');
      afirmar(norm(t.compartilhar) === '', 'sem botões de compartilhar com resíduo no erro');
      const barra = await page.locator('#barra-imposto').innerText();
      contem(barra, 'Confira os valores informados', 'barra mobile no erro');
    });
}
for (const [nome, entrada] of [
  ['preço zero', { preco: 0 }],
  ['preço negativo', { preco: -50 }],
]) {
  caso('invalidos', nome, { perfil: 'social_media', regime: 'presumido', modo: 'manter_preco', receita: 60000, cliente: 'pf', data: '2027-03-01', ...entrada },
    async (page) => {
      const t = await tela(page);
      contem(t.resultado, 'Informe um preço atual maior que zero', 'mensagem legível');
      naoContem(t.resultado, 'entrada_invalida', 'sem código interno na tela');
    });
}
// Campo essencial vazio não é erro nem preço suposto: cartão neutro
// orientando o preenchimento (zerar de verdade, Joaquim 2026-12-22).
for (const [nome, entrada] of [
  ['lucro vazio mostra estado neutro, sem preço suposto', { perfil: 'personal', regime: 'pf', receita: 60000, cliente: 'pf', data: '2027-03-01', lucro: '' }],
  ['preço vazio mostra estado neutro, sem preço suposto', { perfil: 'social_media', regime: 'presumido', modo: 'manter_preco', receita: 60000, cliente: 'pf', data: '2027-03-01', preco: '' }],
]) {
  caso('invalidos', nome, entrada, async (page) => {
    const t = await tela(page);
    contem(t.resultado, 'Nova simulação', 'cartão neutro');
    contem(t.resultado, 'Ainda falta informar', 'orientação do que falta');
    naoContem(t.resultado, 'Não deu para calcular', 'vazio não é erro');
    naoContem(t.resultado, 'O que fazer agora', 'sem checklist sem cálculo');
    afirmar(norm(t.compartilhar) === '', 'sem compartilhar sem resultado');
    const barra = await page.locator('#barra-imposto').innerText();
    contem(barra, 'Preencha as perguntas para calcular', 'barra mobile neutra');
  });
}
caso('invalidos', 'receita vazia não quebra e mantém travas',
  { perfil: 'nutricionista', regime: 'nao_sei', lucro: 1000, receita: '', cliente: 'pf', data: '2027-03-01' },
  async (page) => {
    const t = await tela(page);
    afirmar(norm(t.preco) === brl(1042), `preço ${t.preco}`);
    contem(t.detalhes, 'Nanoempreendedor: Não se aplica', 'trava nano');
  });
caso('invalidos', 'receita negativa não quebra nem libera nano/MEI',
  { perfil: 'nutricionista', regime: 'nao_sei', lucro: 1000, receita: -1000, cliente: 'pf', data: '2027-03-01' },
  async (page) => {
    const t = await tela(page);
    afirmar(norm(t.preco) === brl(1042), `preço ${t.preco}`);
    contem(t.detalhes, 'MEI: Não se aplica', 'trava MEI');
  });
caso('invalidos', 'lucro extremo de um milhão',
  { perfil: 'personal', regime: 'pf', lucro: 1000000, receita: 2000000, cliente: 'empresa', clienteRegime: 'presumido', data: '2027-03-01' },
  async (page) => {
    const t = await tela(page);
    afirmar(norm(t.preco) === brl(1073500), `preço ${t.preco}`);
    contem(t.imposto, brl(73500), 'imposto extremo');
  });
caso('invalidos', 'lucro mínimo de um centavo',
  { perfil: 'nutricionista', regime: 'pf', lucro: 0.01, receita: 1000, cliente: 'pf', data: '2027-03-01' },
  async (page) => {
    const t = await tela(page);
    contem(t.resultado, 'Lucro estimado', 'resultado mínimo presente');
    naoContem(t.resultado, 'Não deu para calcular', 'sem erro no mínimo válido');
  });

// Refinamentos.
caso('refinamento', 'custos/taxas/ISS/IR/INSS separados convergem no lucro-alvo',
  { perfil: 'nutricionista', regime: 'pf', lucro: 2000, receita: 120000, cliente: 'pf', data: '2027-03-01', refinamento: { custos: 300, taxas: 50, iss: 40, ir: 100, inss: 220 } },
  async (page) => {
    const t = await tela(page);
    afirmar(norm(t.preco) === brl(2823.82), `preço ${t.preco}`);
    contem(t.detalhes, 'estimativas separadas', 'IR/INSS/ISS separados do IBS/CBS');
  });
caso('refinamento', 'crédito de compras reduz líquido, não o destacado',
  { perfil: 'social_media', regime: 'presumido', lucro: 1000, receita: 120000, cliente: 'empresa', clienteRegime: 'presumido', data: '2027-03-01', refinamento: { creditos: 30 } },
  async (page) => {
    const t = await tela(page);
    contem(t.resultado, 'Crédito estimado de compras', 'linha de crédito');
    contem(t.resultado, brl(75), 'imposto líquido');
    contem(t.imposto, brl(105), 'destacado intacto');
  });
caso('refinamento', 'crédito acima do imposto: líquido zero',
  { perfil: 'social_media', regime: 'presumido', lucro: 1000, receita: 120000, cliente: 'empresa', clienteRegime: 'presumido', data: '2027-03-01', refinamento: { creditos: 9999 } },
  async (page) => {
    const t = await tela(page);
    contem(t.resultado, 'Imposto líquido estimado', 'linha do líquido');
    contem(t.imposto, brl(105), 'destacado intacto');
  });
caso('refinamento', 'custo completo PF vs PJ com patronal/pró-labore/contabilidade',
  { perfil: 'tecnologia', regime: 'pf', lucro: 5000, receita: 180000, cliente: 'empresa', clienteRegime: 'presumido', data: '2027-03-01', refinamento: { patronal: 400, proLabore: 2000, contabilidade: 300 } },
  async (page) => {
    const cartao = await cartaoRegime(page, 'Lucro Presumido / regime regular');
    contem(cartao, 'Custo completo estimado', 'custo completo no cartão');
    contem(cartao, brl(2700), 'soma do custo completo');
    contem(cartao, brl(2300), 'lucro após custo completo');
  });
caso('refinamento', 'sem custo completo informado: declara falta, sem padrão inventado',
  { perfil: 'tecnologia', regime: 'pf', lucro: 5000, receita: 180000, cliente: 'empresa', clienteRegime: 'presumido', data: '2027-03-01' },
  async (page) => {
    const cartao = await cartaoRegime(page, 'Lucro Presumido / regime regular');
    contem(cartao, 'não informado', 'custo completo declarado como falta');
  });
caso('refinamento', 'folha e receita acumulada preenchidas: Simples segue Confirmar (anexo não coletado)',
  { perfil: 'social_media', regime: 'simples_das', lucro: 1000, receita: 120000, cliente: 'pf', data: '2027-03-01', refinamento: { folha: 40000, receitaAcumulada12: 120000 } },
  async (page) => {
    const t = await tela(page);
    contem(t.detalhes, 'Simples Nacional dentro do DAS: Confirmar', 'anexo/Fator R sem coleta completa = confirmar');
  });
caso('refinamento', 'custo negativo não altera o preço',
  { perfil: 'social_media', regime: 'presumido', lucro: 1000, receita: 120000, cliente: 'pf', data: '2027-03-01', refinamento: { custos: -500 } },
  async (page) => {
    const t = await tela(page);
    afirmar(norm(t.preco) === brl(1105), `preço ${t.preco}`);
  });

// Crédito conforme regime do cliente (comparação).
for (const [clienteRegime, trecho] of [
  ['presumido', brl(105)],
  ['simples_hibrido', brl(105)],
  ['simples_das', 'não apropria créditos'],
  ['nao_sei', 'confirme antes de prometer crédito'],
  ['mei', 'confirme antes de prometer crédito'],
]) {
  caso('credito-cliente', `cliente empresa regime ${clienteRegime}`,
    { perfil: 'social_media', regime: 'presumido', lucro: 1000, receita: 120000, cliente: 'empresa', clienteRegime, data: '2027-03-01' },
    async (page) => {
      const cartao = await cartaoRegime(page, 'Lucro Presumido / regime regular');
      contem(cartao, trecho, 'crédito do cliente no cartão do regime regular');
      if (clienteRegime === 'simples_das') naoContem(cartao, `Crédito para o cliente empresa ${brl(105)}`, 'sem crédito cheio para cliente Simples');
    });
}

// Checklist por regime na UI.
for (const [regime, trecho] of [
  ['pf', 'Inscrição no CNPJ técnico'],
  ['nao_sei', 'Inscrição no CNPJ técnico'],
  ['simples_das', 'Anexo, Fator R e DAS'],
  ['simples_hibrido', 'Opção pelo híbrido e janelas'],
  ['presumido', 'Custo completo da PJ'],
]) {
  caso('checklist', `checklist do regime ${regime}`,
    { perfil: 'nutricionista', regime, lucro: 1000, receita: 90000, cliente: 'pf', data: '2027-03-01' },
    async (page) => {
      const t = await tela(page);
      contem(t.resultado, trecho, 'item do checklist');
      contem(t.resultado, 'confirme na prefeitura/com contador', 'guardrail do checklist');
      contem(t.resultado, 'Guardar protocolos e comprovantes'.slice(0, regime === 'pf' || regime === 'nao_sei' ? 99 : 0) || 'O que fazer agora', 'checklist presente');
    });
}

// Compartilhamento/PDF/WhatsApp placeholder e métricas desligadas.
caso('acoes', 'WhatsApp placeholder declara [FALTA] sem enviar',
  { perfil: 'personal', regime: 'pf', lucro: 330, receita: 60000, cliente: 'pf', data: '2027-03-01' },
  async (page) => {
    await page.getByRole('button', { name: 'Enviar resumo no WhatsApp' }).click();
    await page.waitForTimeout(150);
    const t = await tela(page);
    contem(t.compartilhar, 'ainda não foi configurado', 'aviso do placeholder');
    contem(t.compartilhar, '[FALTA]', 'lacuna declarada');
  });
caso('acoes', 'compartilhar copia texto com link ou declara o texto',
  { perfil: 'personal', regime: 'pf', lucro: 330, receita: 60000, cliente: 'pf', data: '2027-03-01' },
  async (page) => {
    // delete navigator.share não remove o método do protótipo no
    // Chromium do Windows (share() ficava pendurado sem aviso):
    // redefine a propriedade como undefined para forçar o fallback.
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    });
    await page.getByRole('button', { name: 'Compartilhar a calculadora' }).click();
    await page.waitForFunction(
      () => document.querySelector('.aviso-acao')?.textContent.trim().length > 0,
      null, { timeout: 5000 },
    ).catch(() => {});
    const t = await tela(page);
    afirmar(/copiado|Copie e compartilhe/.test(t.compartilhar), `aviso de compartilhar: ${t.compartilhar}`);
  });
caso('acoes', 'PDF chama a impressão do resumo',
  { perfil: 'personal', regime: 'pf', lucro: 330, receita: 60000, cliente: 'pf', data: '2027-03-01' },
  async (page) => {
    await page.evaluate(() => { window.__imprimiu = 0; window.print = () => { window.__imprimiu += 1; }; });
    await page.getByRole('button', { name: 'Baixar resumo em PDF' }).click();
    await page.waitForTimeout(150);
    afirmar(await page.evaluate(() => window.__imprimiu) === 1, 'window.print deveria ser chamado uma vez');
  });
caso('acoes', 'sem login, sem dados armazenados (só flag de sessão do zerado), métricas sem coleta',
  { perfil: 'personal', regime: 'pf', lucro: 330, receita: 60000, cliente: 'pf', data: '2027-03-01' },
  async (page) => {
    const estado = await page.evaluate(() => ({
      local: localStorage.length,
      sessaoChaves: Object.keys(sessionStorage),
      sessaoValores: Object.values(sessionStorage),
      senhas: document.querySelectorAll('input[type="password"]').length,
    }));
    // Só a flag "zerado" da sessão (sem profissão, sem valores) para o
    // F5 manter o estado zerado; nenhum dado do usuário guardado.
    afirmar(estado.local === 0 && estado.senhas === 0, JSON.stringify(estado));
    afirmar(estado.sessaoChaves.every((k) => k === 'quanto-cobrar:zerado')
      && estado.sessaoValores.every((v) => v === '1'), JSON.stringify(estado));
    await zerar(page);
    const t = await tela(page);
    naoContem(t.fluxo, 'Exemplo preenchido', 'faixa do exemplo some ao zerar');
    contem(t.resultado, 'Preencha as perguntas', 'resultado neutro após zerar');
  });

// ---------- casos especiais com página própria (Nova simulação etc.) ----------

async function estadoInicial(page) {
  return page.evaluate(() => ({
    perfil: document.querySelector('#perfil').value,
    servico: document.querySelector('#tipoServico').value,
    regime: document.querySelector('#regime').value,
    receita: document.querySelector('#receitaPrincipal').value,
    fontes: [...document.querySelectorAll('[id^="fonte-"]')].map((i) => i.value),
    fontesAbertas: document.querySelector('.fontes-adicionais').open,
    modo: document.querySelector('input[name="modo"]:checked').value,
    lucro: document.querySelector('#lucroDesejado').value,
    preco: document.querySelector('#precoAtual').value,
    data: document.querySelector('#dataServico').value,
    cliente: document.querySelector('#cliente').value,
    clienteRegime: document.querySelector('#clienteRegime').value,
    refinamentos: [...document.querySelectorAll('[id^="ref-"]')].map((i) => i.value),
    ajustesAbertos: document.querySelector('.ajustes-opcionais').open,
    aviso: document.querySelector('#aviso-exemplo').textContent,
    avisoOculto: document.querySelector('#aviso-exemplo').hidden,
    servicoDesabilitado: document.querySelector('#tipoServico').disabled,
    resultadoTexto: document.querySelector('#resultado').textContent,
    comparacaoTexto: document.querySelector('#comparacao').textContent,
    detalhesTexto: document.querySelector('#detalhes-resultado').textContent,
    compartilharTexto: document.querySelector('#compartilhar').textContent,
    barraImposto: document.querySelector('#barra-imposto').textContent,
    barraRotulo: document.querySelector('.barra-rotulo').textContent,
    precoTela: document.querySelector('#resultado .preco-total')?.textContent ?? '',
    impostoTela: document.querySelector('#resultado .imposto-total')?.textContent ?? '',
    barraPreco: document.querySelector('#barra-preco').textContent,
    foco: document.activeElement?.id ?? '',
  }));
}

function afirmarEstadoInicial(estado, rotulo) {
  afirmar(estado.perfil === 'personal', `${rotulo}: perfil ${estado.perfil}`);
  afirmar(estado.servico === 'acompanhamento_treino', `${rotulo}: serviço ${estado.servico}`);
  afirmar(estado.regime === 'nao_sei', `${rotulo}: regime ${estado.regime}`);
  afirmar(estado.receita === '60000', `${rotulo}: receita ${estado.receita}`);
  afirmar(estado.fontes.every((v) => v === ''), `${rotulo}: fontes ${estado.fontes}`);
  afirmar(estado.fontesAbertas === false, `${rotulo}: fontes recolhidas`);
  afirmar(estado.modo === 'lucro_desejado', `${rotulo}: modo ${estado.modo}`);
  afirmar(estado.lucro === '330' && estado.preco === '', `${rotulo}: lucro/preço ${estado.lucro}/${estado.preco}`);
  afirmar(estado.data === '2027-03-01', `${rotulo}: data ${estado.data}`);
  afirmar(estado.cliente === 'pf' && estado.clienteRegime === 'nao_sei', `${rotulo}: cliente ${estado.cliente}/${estado.clienteRegime}`);
  afirmar(estado.refinamentos.every((v) => v === ''), `${rotulo}: refinamentos ${estado.refinamentos}`);
  afirmar(estado.ajustesAbertos === false, `${rotulo}: ajustes recolhidos`);
  contem(estado.aviso, 'Exemplo preenchido', `${rotulo}: faixa do exemplo`);
  afirmar(norm(estado.precoTela) === brl(354.25), `${rotulo}: preço ${estado.precoTela}`);
  contem(estado.impostoTela, brl(24.25), `${rotulo}: imposto`);
  contem(estado.impostoTela, '7,35%', `${rotulo}: alíquota`);
  afirmar(norm(estado.barraPreco) === brl(354.25), `${rotulo}: barra ${estado.barraPreco}`);
}

// Estado zerado de verdade (Joaquim, 2026-12-22): nada suposto, nada do
// cálculo anterior. Padrões neutros declarados e visíveis: regime
// "não sei" e modo "lucro desejado".
function afirmarEstadoZerado(estado, rotulo) {
  afirmar(estado.perfil === '', `${rotulo}: profissão sem escolha, tela: "${estado.perfil}"`);
  afirmar(estado.servico === '' && estado.servicoDesabilitado, `${rotulo}: serviço neutro desabilitado`);
  afirmar(estado.regime === 'nao_sei', `${rotulo}: regime neutro ${estado.regime}`);
  afirmar(estado.receita === '', `${rotulo}: receita vazia, tela: "${estado.receita}"`);
  afirmar(estado.fontes.every((v) => v === ''), `${rotulo}: fontes ${estado.fontes}`);
  afirmar(estado.fontesAbertas === false, `${rotulo}: fontes recolhidas`);
  afirmar(estado.modo === 'lucro_desejado', `${rotulo}: modo neutro ${estado.modo}`);
  afirmar(estado.lucro === '' && estado.preco === '', `${rotulo}: lucro/preço vazios ${estado.lucro}/${estado.preco}`);
  afirmar(estado.data === '', `${rotulo}: data vazia, tela: "${estado.data}"`);
  afirmar(estado.cliente === '' && estado.clienteRegime === 'nao_sei', `${rotulo}: cliente sem escolha ${estado.cliente}/${estado.clienteRegime}`);
  afirmar(estado.refinamentos.every((v) => v === ''), `${rotulo}: refinamentos ${estado.refinamentos}`);
  afirmar(estado.ajustesAbertos === false, `${rotulo}: ajustes recolhidos`);
  afirmar(estado.avisoOculto === true, `${rotulo}: faixa do exemplo oculta`);
  afirmar(norm(estado.precoTela) === '—', `${rotulo}: sem preço, tela: "${estado.precoTela}"`);
  afirmar(norm(estado.impostoTela) === '', `${rotulo}: sem imposto do cálculo anterior`);
  contem(estado.resultadoTexto, 'Preencha as perguntas', `${rotulo}: orientação neutra`);
  naoContem(estado.resultadoTexto, 'O que fazer agora', `${rotulo}: sem checklist anterior`);
  naoContem(estado.resultadoTexto, brl(354.25), `${rotulo}: sem preço do exemplo`);
  afirmar(norm(estado.comparacaoTexto) === '', `${rotulo}: comparação limpa`);
  afirmar(norm(estado.detalhesTexto) === '', `${rotulo}: detalhes limpos`);
  afirmar(norm(estado.compartilharTexto) === '', `${rotulo}: compartilhar limpo`);
  afirmar(norm(estado.barraPreco) === '—', `${rotulo}: barra neutra ${estado.barraPreco}`);
  contem(estado.barraImposto, 'Preencha as perguntas para calcular', `${rotulo}: barra orientando`);
}

async function editarTudo(page) {
  await page.selectOption('#perfil', 'tecnologia');
  await page.selectOption('#tipoServico', 'ia_automacao');
  await page.selectOption('#regime', 'presumido');
  await page.fill('#receitaPrincipal', '250000');
  await page.evaluate(() => { document.querySelector('.fontes-adicionais').open = true; });
  await page.fill('#fonte-palestras', '30000');
  await page.check('input[name="modo"][value="manter_preco"]');
  await page.fill('#precoAtual', '9999');
  await page.fill('#dataServico', '2027-02-28');
  await page.selectOption('#cliente', 'empresa');
  await page.selectOption('#clienteRegime', 'simples_das');
  await page.evaluate(() => { document.querySelector('.ajustes-opcionais').open = true; });
  await page.fill('#ref-custos', '777');
  await page.waitForTimeout(320);
}

const casosEspeciais = [
  {
    grupo: 'nova-simulacao', nome: 'desktop: editar tudo e zerar de verdade pelo botão do topo',
    executar: async (contexto, baseUrl, capturar) => {
      const page = await contexto.newPage();
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(baseUrl, { waitUntil: 'load' });
      await editarTudo(page);
      await capturar(page, 'nova-desktop-editado');
      await page.locator('#fluxo .botao-nova-simulacao').click();
      await page.waitForTimeout(500);
      afirmarEstadoZerado(await estadoInicial(page), 'zerar pelo topo');
      await capturar(page, 'nova-desktop-zerado');
      await page.close();
    },
  },
  {
    grupo: 'nova-simulacao', nome: 'desktop: zerar de verdade pelo botão acima do cartão sticky',
    executar: async (contexto, baseUrl) => {
      const page = await contexto.newPage();
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(baseUrl, { waitUntil: 'load' });
      await editarTudo(page);
      await page.locator('.resultado-fixo > .botao-nova-simulacao').click();
      await page.waitForTimeout(500);
      afirmarEstadoZerado(await estadoInicial(page), 'zerar pelo cartão');
      await page.close();
    },
  },
  {
    grupo: 'nova-simulacao', nome: 'atualizar depois de zerar mantém zerado (nem cálculo antigo, nem exemplo)',
    executar: async (contexto, baseUrl) => {
      const page = await contexto.newPage();
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(baseUrl, { waitUntil: 'load' });
      await editarTudo(page);
      await page.locator('#fluxo .botao-nova-simulacao').click();
      await page.waitForTimeout(300);
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(300);
      afirmarEstadoZerado(await estadoInicial(page), 'reload após zerar');
      await page.close();
    },
  },
  {
    grupo: 'nova-simulacao', nome: 'atualizar com cálculo editado volta ao exemplo (sem restauração do navegador)',
    executar: async (contexto, baseUrl) => {
      const page = await contexto.newPage();
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(baseUrl, { waitUntil: 'load' });
      await editarTudo(page);
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(300);
      afirmarEstadoInicial(await estadoInicial(page), 'reload editado');
      await page.close();
    },
  },
  {
    grupo: 'nova-simulacao', nome: 'voltar pelo histórico (bfcache) reaplica o exemplo',
    executar: async (contexto, baseUrl) => {
      const page = await contexto.newPage();
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(baseUrl, { waitUntil: 'load' });
      await editarTudo(page);
      await page.goto(`${baseUrl}README.md`, { waitUntil: 'load' });
      await page.goBack({ waitUntil: 'load' });
      await page.waitForTimeout(600);
      afirmarEstadoInicial(await estadoInicial(page), 'voltar pelo histórico');
      await page.close();
    },
  },
  {
    grupo: 'nova-simulacao', nome: 'teclado: Enter no botão zera e foco vai à primeira pergunta; alvos ≥44px',
    executar: async (contexto, baseUrl) => {
      const page = await contexto.newPage();
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(baseUrl, { waitUntil: 'load' });
      await editarTudo(page);
      const alturas = await page.evaluate(() =>
        [...document.querySelectorAll('.botao-nova-simulacao')].map((b) => b.getBoundingClientRect().height));
      afirmar(alturas.length === 2 && alturas.every((h) => h >= 44), `alturas dos botões: ${alturas}`);
      await page.locator('#fluxo .botao-nova-simulacao').focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);
      const estado = await estadoInicial(page);
      afirmarEstadoZerado(estado, 'zerar por teclado');
      afirmar(estado.foco === 'perfil', `foco esperado em #perfil, tela: ${estado.foco}`);
      await page.close();
    },
  },
  {
    grupo: 'nova-simulacao', nome: 'celular 390px: editar, zerar de verdade pelo topo, barra neutra e alvo ≥44px',
    executar: async (contexto, baseUrl, capturar) => {
      const page = await contexto.newPage();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(baseUrl, { waitUntil: 'load' });
      await editarTudo(page);
      await page.locator('#fluxo .botao-nova-simulacao').scrollIntoViewIfNeeded();
      const altura = await page.evaluate(() =>
        document.querySelector('#fluxo .botao-nova-simulacao').getBoundingClientRect().height);
      afirmar(altura >= 44, `altura do botão no celular: ${altura}`);
      await page.locator('#fluxo .botao-nova-simulacao').click();
      await page.waitForTimeout(500);
      afirmarEstadoZerado(await estadoInicial(page), 'zerar no celular');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      afirmar(!overflow, 'sem rolagem horizontal no celular');
      await capturar(page, 'nova-celular-390-zerado');
      await page.close();
    },
  },
  {
    // Cenário literal de Joaquim (2026-12-22): personal calcula, clica
    // em Nova simulação (zera tudo), escolhe nutricionista, preenche e
    // clica em calcular.
    grupo: 'nova-simulacao', nome: 'cenário Joaquim: personal calcula → Nova simulação zera → nutricionista calcula',
    executar: async (contexto, baseUrl, capturar) => {
      const page = await contexto.newPage();
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(baseUrl, { waitUntil: 'load' });
      // Primeira abertura: exemplo personal já calculado.
      afirmarEstadoInicial(await estadoInicial(page), 'abertura com exemplo');
      await page.locator('#fluxo .botao-nova-simulacao').click();
      await page.waitForTimeout(500);
      afirmarEstadoZerado(await estadoInicial(page), 'zerado antes da nutricionista');
      await capturar(page, 'nova-desktop-zerado-joaquim');
      // Escolhe nutricionista e preenche os valores dela.
      await page.selectOption('#perfil', 'nutricionista');
      await page.selectOption('#tipoServico', 'consulta');
      await page.fill('#receitaPrincipal', '90000');
      await page.fill('#lucroDesejado', '1000');
      await page.fill('#dataServico', '2027-03-01');
      await page.selectOption('#cliente', 'pf');
      await page.getByRole('button', { name: 'Ver quanto cobrar' }).click();
      await page.waitForTimeout(400);
      const t = await tela(page);
      afirmar(norm(t.preco) === brl(1042), `preço nutricionista esperado ${brl(1042)}, tela ${t.preco}`);
      contem(t.imposto, brl(42), 'imposto nutricionista em R$');
      contem(t.imposto, '4,20%', 'alíquota nutricionista');
      contem(t.resultado, 'O que fazer agora', 'checklist da nutricionista');
      naoContem(t.fluxo, 'Exemplo preenchido', 'faixa do exemplo não volta');
      await capturar(page, 'nova-desktop-nutricionista');
      await page.close();
    },
  },
  {
    grupo: 'nova-simulacao', nome: 'zerar, preencher de novo e atualizar: volta zerado, sem o cálculo preenchido',
    executar: async (contexto, baseUrl) => {
      const page = await contexto.newPage();
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(baseUrl, { waitUntil: 'load' });
      await page.locator('#fluxo .botao-nova-simulacao').click();
      await page.waitForTimeout(300);
      await page.selectOption('#perfil', 'nutricionista');
      await page.fill('#receitaPrincipal', '90000');
      await page.fill('#lucroDesejado', '1000');
      await page.selectOption('#cliente', 'pf');
      await page.waitForTimeout(400);
      const t = await tela(page);
      afirmar(norm(t.preco) === brl(1042), `preço antes do reload ${t.preco}`);
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(300);
      afirmarEstadoZerado(await estadoInicial(page), 'reload após zerar e preencher');
      await page.close();
    },
  },
  {
    grupo: 'responsividade-spot', nome: 'viewports 1920/1440/1024/768/390/360 sem overflow e barra coerente',
    executar: async (contexto, baseUrl, capturar) => {
      const page = await contexto.newPage();
      for (const [largura, altura] of [[1920, 1080], [1440, 900], [1024, 768], [768, 900], [390, 844], [360, 800]]) {
        await page.setViewportSize({ width: largura, height: altura });
        await page.goto(baseUrl, { waitUntil: 'load' });
        await page.waitForTimeout(200);
        const medida = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          barraVisivel: getComputedStyle(document.querySelector('#barra-mobile')).display !== 'none',
          preco: document.querySelector('#resultado .preco-total')?.textContent ?? '',
          menorBotao: Math.min(...[...document.querySelectorAll('button')].filter((b) => b.offsetParent !== null).map((b) => b.getBoundingClientRect().height)),
        }));
        afirmar(!medida.overflow, `overflow em ${largura}px`);
        afirmar(norm(medida.preco) === brl(354.25), `preço do exemplo em ${largura}px: ${medida.preco}`);
        afirmar(medida.menorBotao >= 44, `menor botão em ${largura}px: ${medida.menorBotao}`);
        if (largura >= 960) afirmar(!medida.barraVisivel, `barra oculta no desktop ${largura}px`);
        else afirmar(medida.barraVisivel, `barra visível em ${largura}px`);
        if ([1440, 390].includes(largura)) await capturar(page, `responsividade-${largura}`);
      }
      await page.close();
    },
  },
];

// ---------- execução ----------

async function main() {
  await mkdir(DIR_RESULTADOS, { recursive: true });
  const externo = process.env.BASE_URL;
  const { servidor, url } = externo ? { servidor: null, url: externo } : await subirServidor();
  const executavel = await executavelChromium();
  const navegador = await chromium.launch({
    ...(executavel ? { executablePath: executavel } : {}),
    args: ['--no-sandbox'],
  });
  const contexto = await navegador.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
    reducedMotion: 'reduce', // sem animação de rolagem: suíte determinística e mais rápida
  });
  const resultados = [];
  const capturar = async (page, nome) => {
    await page.screenshot({ path: join(DIR_RESULTADOS, `${nome}.png`) }).catch(() => {});
  };

  const page = await contexto.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await capturar(page, 'exemplo-inicial-desktop');
  await page.close();

  // Casos data-driven em 4 páginas paralelas (mesmo navegador/contexto):
  // cada caso zera de verdade pelo botão Nova simulação antes de
  // preencher, então não há estado compartilhado entre casos.
  const TRABALHADORES = 4;
  await Promise.all(Array.from({ length: TRABALHADORES }, async (_, trabalhador) => {
    const pagina = await contexto.newPage();
    await pagina.goto(url, { waitUntil: 'load' });
    for (let indice = trabalhador; indice < casos.length; indice += TRABALHADORES) {
      const c = casos[indice];
      const numero = indice + 1;
      const inicio = Date.now();
      try {
        await preencher(pagina, c.entrada);
        await c.verificar(pagina);
        resultados.push({ numero, grupo: c.grupo, nome: c.nome, status: 'passou', ms: Date.now() - inicio });
      } catch (erro) {
        resultados.push({ numero, grupo: c.grupo, nome: c.nome, status: 'falhou', erro: String(erro.message ?? erro), ms: Date.now() - inicio });
        await capturar(pagina, `falha-${numero}`);
        await pagina.goto(url, { waitUntil: 'load' }).catch(() => {});
      }
    }
    await pagina.close();
  }));
  resultados.sort((a, b) => a.numero - b.numero);
  let numero = casos.length;

  for (const c of casosEspeciais) {
    numero += 1;
    const inicio = Date.now();
    try {
      await c.executar(contexto, url, capturar);
      resultados.push({ numero, grupo: c.grupo, nome: c.nome, status: 'passou', ms: Date.now() - inicio });
    } catch (erro) {
      resultados.push({ numero, grupo: c.grupo, nome: c.nome, status: 'falhou', erro: String(erro.message ?? erro), ms: Date.now() - inicio });
    }
  }

  await navegador.close();
  servidor?.close();

  const passaram = resultados.filter((r) => r.status === 'passou').length;
  const falharam = resultados.length - passaram;
  const porGrupo = {};
  for (const r of resultados) {
    porGrupo[r.grupo] ??= { total: 0, passaram: 0 };
    porGrupo[r.grupo].total += 1;
    if (r.status === 'passou') porGrupo[r.grupo].passaram += 1;
  }
  const relatorio = {
    geradoEm: new Date().toISOString(),
    baseUrl: url,
    servidor: externo ? 'externo (BASE_URL)' : 'estático local equivalente (repo)',
    chromium: executavel ?? 'padrão do Playwright',
    total: resultados.length,
    passaram,
    falharam,
    porGrupo,
    resultados,
  };
  await writeFile(join(DIR_RESULTADOS, 'resultados.json'), JSON.stringify(relatorio, null, 2));
  console.log(`E2E Playwright: ${passaram}/${resultados.length} passaram, ${falharam} falharam (base: ${url})`);
  for (const [grupo, dados] of Object.entries(porGrupo)) {
    console.log(`  ${grupo}: ${dados.passaram}/${dados.total}`);
  }
  for (const r of resultados.filter((x) => x.status === 'falhou')) {
    console.log(`  FALHA #${r.numero} [${r.grupo}] ${r.nome}: ${r.erro}`);
  }
  process.exitCode = falharam ? 1 : 0;
}

main().catch((erro) => {
  console.error('Erro fatal na suíte E2E:', erro);
  process.exitCode = 2;
});
