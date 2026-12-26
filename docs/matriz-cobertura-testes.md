# Matriz de cobertura de testes — Quanto Cobrar na Reforma Tributária

- **Autor:** Goten (Q.A./revisão), software house Dev/QA de Joaquim Cartaxo.
- **Data:** 2026-12-22. **Base:** commit `7c7e720` (auditoria de cobertura);
  correção "Nova simulação zera de verdade" do mesmo dia (ver seção 7).
- **Pergunta de Joaquim:** os testes abrangem todos os cenários possíveis
  para todas as profissões? **Resposta curta: não — e este documento
  mostra exatamente o que está coberto, o que é trava/lacuna declarada e
  o que continua descoberto e por quê.** Com esta auditoria, toda
  combinação perfil × regime × modo × cliente do MVP passou a ser
  executada (motor + tela), mas restam lacunas `[FALTA]` da spec nas
  quais nenhum valor esperado pode ser inventado: nesses pontos o teste
  confere a abstenção/premissa visível, não um número.
- **Spec-fonte:** `docs/design-specs-quanto-cobrar-reforma-tributaria.md`,
  assinatura do PDF indexado no RAG-DEV/RAG-QA
  `4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae`.
  Os 15 cenários RAG (`docs/cenarios-qa-rag.md`, CT-01–CT-15) e os
  cenários de responsividade R1–R14 + identidade
  (`docs/cenarios-responsividade-layout.md`) são fontes complementares;
  layout, exemplo pré-preenchido, live update, identidade visual e o
  botão Nova simulação são decisões de Joaquim de 2026-12-22, posteriores
  à spec — abstenção quanto à spec nesses pontos, sem citação inventada.

## Contagens (separadas, como pedido)

| Suíte | Antes | Agora | Comando |
|---|---:|---:|---|
| Unitários do motor/contratos (`node --test`) | 33 | **145** | `node --test` na raiz do repo |
| E2E Playwright dirigindo a UI (`testes-e2e/`) | 0 | **200 casos** (198 da auditoria + 2 do zerar de verdade) | `cd testes-e2e && npm test` |
| Cenários RAG-QA fundamentados | 15 | 15 (inalterados) | `docs/cenarios-qa-rag.md` |
| Cenários de responsividade/identidade | R1–R14 + revalidação | idem + spot E2E | `docs/cenarios-responsividade-layout.md` |

Playwright: o **Playwright MCP não está configurado** neste ambiente
(nenhum servidor MCP dele disponível ao agente); foi usado o pacote
**Playwright 1.66.1** como dependência de desenvolvimento local de
`testes-e2e/` (só arquivos de teste + lockfile), com o Chromium já em
cache (`~/.cache/ms-playwright/chromium-1259`), sem baixar navegador
novo. A suíte é reproduzível por comando e aceita
`BASE_URL=http://127.0.0.1:43180/` para rodar contra a aplicação
servida no Windows; a execução registrada nesta auditoria foi contra
servidor estático local equivalente servindo o mesmo repo, com a URL do
Windows conferida à parte (200 repetido).

Legenda das células: **AUTO** = teste automatizado do motor
(`tests/motor.test.js`, `tests/elegibilidade.test.js`,
`tests/cobertura-matriz.test.js`); **E2E** = caso Playwright na tela
(`testes-e2e/executar.mjs`, grupo indicado); **MANUAL/RAG** = cenário
documentado executado em rodada anterior; **TRAVA** = inelegível por
regra, e a trava é o comportamento esperado testado; **[FALTA]** =
lacuna da spec §14.2, abstenção declarada — o teste confere a premissa
visível/"confirmar", nunca um valor inventado.

## 1. Matriz principal — 4 perfis × 6 regimes × 2 modos × cliente PF/PJ

Alíquotas conservadoras (spec §4): personal 7,35% (30%) + alternativo
4,20% (60%) só com alerta NBS; nutricionista 4,20% (60%); social media
10,50% (padrão); tecnologia 10,50% como **premissa provisória declarada**
(classificação é [FALTA], spec §4.4).

| Perfil | MEI | Nano | PF contribuinte | Simples DAS | Simples híbrido | Lucro Presumido | "Não sei" |
|---|---|---|---|---|---|---|---|
| Personal | TRAVA AUTO+E2E | TRAVA AUTO+E2E | AUTO+E2E | AUTO+E2E [FALTA tabela] | AUTO+E2E | AUTO+E2E | AUTO+E2E |
| Nutricionista | TRAVA AUTO+E2E | TRAVA AUTO+E2E | AUTO+E2E | AUTO+E2E [FALTA tabela] | AUTO+E2E | AUTO+E2E | AUTO+E2E |
| Social media | TRAVA AUTO+E2E | TRAVA AUTO+E2E | AUTO+E2E | AUTO+E2E [FALTA tabela] | AUTO+E2E | AUTO+E2E | AUTO+E2E |
| Tecnologia | TRAVA AUTO+E2E [FALTA classificação] | TRAVA AUTO+E2E [FALTA] | AUTO+E2E premissa provisória | AUTO+E2E [FALTA] | AUTO+E2E | AUTO+E2E | AUTO+E2E |

Cada célula ofertável/confirmar é executada nos **2 modos** (lucro
desejado; manter preço com erosão da base) e para **cliente PF e PJ**
(empresa do regime regular): 4 × 5 × 2 × 2 = **80 testes** nomeados
`matriz <perfil> × <regime> × <modo> × cliente <pf|empresa>` em
`tests/cobertura-matriz.test.js` e os mesmos 80 casos no grupo `matriz`
do E2E, conferindo na tela preço, imposto em R$ e %, enquadramento,
alternativo (só personal), checklist e premissas. As células MEI/nano
(4 × 2 × 2 × 2 = 32 casos E2E) executam a **trava**: opção desabilitada
na oferta com o rótulo "não se aplica a estes perfis", enquadramento
"Não se aplica" e exclusão da comparação ofertada — nenhum preço de
nano com imposto zero é apresentado a quem não pode ser nano. No motor,
a trava é testada em `trava <perfil>: MEI/nano inelegíveis…` e nos
testes T7 pré-existentes. Tipos de serviço de cada profissão (15
combinações) são executados no E2E grupo `servicos`, sempre no cenário
conservador — aula de modalidade do personal **não** assume 60%.

Observação de desenho: o motor puro (`calcular`) ainda sabe calcular
MEI/nano hipotéticos (teste pré-existente `nano: não contribuinte…`,
útil para quando um perfil elegível entrar); quem não oferece é a
elegibilidade/comparação/UI. Pedreiro/pintor/construção (redução de
50%) estão **fora do MVP** (spec §2.2, §4.5, §12.3): só o dado da
alíquota e o caso T4 de base são testados; nenhum perfil/tela promete
esse tratamento.

## 2. Elegibilidade, fronteiras e múltiplas fontes

| Caso | Cobertura |
|---|---|
| Ocupação não permitida (4 perfis, qualquer receita) | AUTO T7 + `trava <perfil>`; E2E `matriz`/`receita-fronteira` |
| Nano: 4 requisitos cumulativos, um a um | AUTO `nano só com os 4 requisitos cumulativos` |
| Nano: receita 54.999,99 / 55.000 exata / 55.000,01 | AUTO fronteira nano; E2E receita 54.999,99/55.000 nos 4 perfis |
| MEI: teto exato 110.000 / 110.000,01 (outra ocupação permitida) | AUTO fronteira MEI; E2E nos 4 perfis (trava) |
| Receita alta com "não sei" (200 mil) | AUTO pré-existente + E2E `receita-fronteira` |
| Receita ausente/nula/negativa/texto | AUTO `receita ausente/negativa/inválida = confirmar`; E2E receita vazia/negativa |
| Simples sem anexo/Fator R; só um dos dois; com os dois | AUTO elegibilidade; E2E `refinamento` (folha+receita acumulada segue "Confirmar": a UI não coleta anexo — ver lacunas) |
| Múltiplas fontes somando nas travas (abaixo/no teto/acima) | AUTO T8 + `múltiplas fontes: soma manda nas travas`; E2E grupo `fontes` |
| Aviso de múltiplas inscrições (ocupação/endereço) | AUTO checklist T8; E2E `fontes` |
| Fonte negativa não abate a soma | AUTO + E2E `fontes` |

Tetos MEI 110 mil / nano 55 mil são **premissa de 2027 a confirmar**
(LC 238/2026 condicionada, spec §5.2): o pacote marca `premissa: true`
e há teste disso; se o teto mudar, muda o dado do pacote, não o motor.

## 3. Data de vigência e cenário alternativo

| Caso | Cobertura |
|---|---|
| 2027-02-28 pré-vigência × 2027-03-01 vigência, 4 perfis | AUTO fronteira de data por perfil + T6; E2E grupo `fronteira-data` |
| Trocar `vigenciaCobranca` no pacote sem tocar no motor | AUTO T6 (pacote clonado) |
| Pré-vigência sem conta inventada ([FALTA] jan–fev) | AUTO+E2E: imposto `—`, premissa e [FALTA] visíveis |
| Data ausente/inválida | AUTO: vigência com premissa declarada |
| Personal conservador 30% × alternativo 60% com alerta | AUTO T2 + matriz; E2E `matriz`/`servicos` |
| Alternativo ausente nos demais perfis e no DAS/pré-vigência | AUTO matriz/fronteira; E2E `matriz` |

## 4. Créditos e cliente PJ

| Caso | Cobertura |
|---|---|
| Crédito de compras reduz o líquido, não vira receita | AUTO pré-existente + E2E `refinamento` |
| Crédito maior que o imposto: líquido com piso zero | AUTO + E2E |
| Cliente PF: crédito zero em todo regime ofertado/perfil | AUTO + E2E `matriz` |
| Cliente empresa regular/híbrido: crédito cheio | AUTO T5 + crédito do cliente; E2E `credito-cliente` |
| Cliente empresa Simples DAS: não apropria crédito | AUTO + E2E (defeito D3 corrigido, abaixo) |
| Cliente empresa "não sei"/MEI: confirmar, sem assumir cheio | AUTO + E2E |
| DAS × híbrido (só recolhido × cheio; preço por fora) | AUTO T5; E2E `matriz` |
| PF vs PJ com custo completo; sem dados, falta declarada | AUTO pré-existente + E2E `refinamento` |

## 5. Entradas inválidas, limites e refinamento

| Caso | Cobertura |
|---|---|
| Lucro/preço zero, negativo, vazio, texto, NaN, infinito | AUTO matriz de inválidos; E2E grupo `invalidos` (mensagem legível, sem código interno, sem resíduo de compartilhar) |
| Lucro extremo (R$ 1 milhão) e mínimo (R$ 0,01) | AUTO + E2E |
| Refinamento negativo (custos/taxas/ISS/IR/INSS/créditos) | AUTO + E2E (defeito D6 corrigido) |
| Custos acima da base mantendo preço: lucro negativo exibido | AUTO |
| IR/INSS/ISS como estimativas separadas ajustáveis | AUTO lucro-alvo; E2E `refinamento` |
| Padrões de refinamento/patronal/pró-labore/contabilidade | [FALTA] spec §14.2: campos vazios, falta declarada — AUTO+E2E |

## 6. Checklist, compartilhamento, métricas, Nova simulação, responsividade

| Caso | Cobertura |
|---|---|
| Checklist por regime (PF/"não sei", MEI, nano, DAS, híbrido, presumido) | AUTO checklist por regime; E2E grupo `checklist` (regimes ofertáveis na UI) |
| Checklist tecnologia (classificação em confirmação) e personal (NBS) | AUTO + E2E `matriz` |
| "Confirme na prefeitura/com contador" em todo item | AUTO (todos os itens) + E2E |
| WhatsApp placeholder [FALTA]: declara pendência, não envia | AUTO contrato + E2E grupo `acoes` |
| Compartilhar (texto+link) e PDF (impressão do resumo) | E2E `acoes`; cenário RAG CT-14 |
| Métricas desligadas, sem coleta; sem login; sem dados armazenados (só flag de sessão do zerado, sem valores) | AUTO contrato + E2E `acoes` |
| Botão Nova simulação zera de verdade (ver seção 7) | E2E grupo `nova-simulacao` (9 casos) + AUTO contrato da página |
| Responsividade R1–R14 + identidade visual | MANUAL/RAG executado 2026-12-22 (capturas em `hidden_files/`); E2E `responsividade-spot` revalida viewports/overflow/barra/alvos |

## 7. Cenário do botão "Nova simulação" — zerar de verdade

Fonte: decisão de Joaquim de 2026-12-22 (voz), **substituindo** o
comportamento anterior de restaurar o exemplo: "Quando eu clicar em
nova simulação, eu quero que a calculadora zere todos os valores. Não
quero nenhum valor supondo, nem o que eu já coloquei. Zere tudo
realmente, para a pessoa colocar a profissão e tudo e calcular
novamente." Abstenção quanto à spec (posterior a ela).

Comportamento final:

- **Primeira abertura (aba/sessão nova):** exemplo pré-preenchido
  aprovado — personal, acompanhamento de treino, regime "não sei",
  R$ 60.000/ano, lucro desejado R$ 330, data 2027-03-01, cliente PF,
  faixa "Exemplo preenchido", preço **R$ 354,25**, imposto
  **R$ 24,25 (7,35%)**.
- **"Nova simulação" (os dois botões):** zera tudo sem recarregar —
  receita, fontes adicionais, lucro/preço, data e refinamentos vazios
  e recolhidos; profissão "Selecione sua profissão..." e cliente
  "Selecione..." sem escolha; serviço neutro desabilitado até escolher
  a profissão (ao escolher, o primeiro serviço dela aparece
  selecionado à vista, editável); regime "não sei" e modo "lucro
  desejado" como padrões neutros declarados e visíveis; resultado
  neutro ("Preencha as perguntas..."), sem preço/imposto/checklist/
  comparação/compartilhar do cálculo anterior; barra fixa do celular
  neutra ("—"); faixa do exemplo some; foco vai à profissão.
- **Atualizar (F5) depois de zerar:** mantém zerado — nem o cálculo
  antigo, nem o exemplo. Para isso fica só uma flag de sessão
  (`quanto-cobrar:zerado=1` no `sessionStorage`, **sem valores nem
  profissão**); fechar a aba apaga a flag e a próxima abertura volta
  ao exemplo. Nenhum dado do usuário é armazenado.
- **Atualizar com cálculo editado sem zerar:** volta ao exemplo (a
  restauração de formulário do navegador não traz o cálculo anterior:
  `autocomplete=off` + reaplicação completa pós-inserção). Voltar pelo
  histórico (bfcache) reaplica o estado da sessão (zerado se já
  zerou; senão o exemplo).
- **Campo essencial vazio** (profissão, cliente ou lucro/preço): cartão
  neutro orientando o que falta — nunca preço com valor suposto.
  Valor zero/negativo continua erro declarado do motor.

Executado no E2E grupo `nova-simulacao` (9 casos), editando **todos**
os campos antes de zerar (perfil tecnologia, serviço, regime
presumido, receita, fonte adicional, modo manter preço, preço, data
pré-vigência, cliente empresa/Simples, custo de refinamento):

1. Desktop 1440: zerar pelo botão do topo — estado zerado sem resíduo
   (capturas `nova-desktop-editado.png` e `nova-desktop-zerado.png`).
2. Desktop: zerar pelo botão acima do cartão sticky — idem.
3. Atualizar depois de zerar: mantém zerado.
4. Atualizar com cálculo editado (sem zerar): volta ao exemplo.
5. Voltar pelo histórico (bfcache): exemplo reaplicado (sem zerar).
6. Teclado: Enter no botão zera e o foco vai à profissão (`#perfil`);
   os dois botões têm alvo ≥44px.
7. Celular 390×844: editar, zerar pelo topo, barra neutra, alvo
   ≥44px, sem rolagem horizontal
   (captura `nova-celular-390-zerado.png`).
8. **Cenário literal de Joaquim:** abertura com exemplo personal
   calculado → Nova simulação zera tudo → escolhe nutricionista
   (consulta), receita R$ 90.000, lucro R$ 1.000, cliente PF, clica em
   "Ver quanto cobrar" → preço **R$ 1.042,00**, imposto
   **R$ 42,00 (4,20%)**, checklist presente, faixa do exemplo ausente.
9. Zerar, preencher de novo e atualizar: volta zerado, sem o cálculo
   preenchido.

Testes antigos ajustados por mudança de requisito (não falha
escondida): 5 casos `nova-simulacao` que esperavam a restauração do
exemplo ao zerar/reload passaram a esperar o estado zerado (topo,
cartão, reload após zerar, teclado, celular); 1 caso `acoes` (faixa do
exemplo após zerar → faixa oculta + só flag de sessão, sem dados);
2 casos `invalidos` (lucro/preço vazios: erro → cartão neutro). Os
casos de reload editado e bfcache sem zerar seguem esperando o
exemplo, sem mudança.

## 8. Defeitos encontrados nesta auditoria e corrigidos

Correções mínimas, fundamentadas na spec; nenhuma regra, alíquota,
valor ou premissa tributária foi alterada.

- **D1 — Regime inelegível ofertado na tela.** MEI/nano eram
  selecionáveis para os 4 perfis e o resultado principal mostrava
  preço de nano com imposto zero, com a trava escondida num recolhível.
  Spec §5.2/§13: nenhum regime inelegível oferecido. Correção: opções
  visíveis mas desabilitadas, com o rótulo da trava
  (`js/ui/fluxo.js`).
- **D2 — Erro de entrada mostrava o código interno** `entrada_invalida`
  em vez da mensagem, e os botões de compartilhar da simulação anterior
  ficavam na tela. Correção: mensagem legível
  (`js/ui/resultado.js`) e limpeza do compartilhar no erro
  (`js/ui/fluxo.js`).
- **D3 — Crédito do cliente ignorava o regime do cliente.** Empresa no
  Simples DAS (que não apropria créditos, spec §5.1) e empresa de
  regime desconhecido recebiam crédito cheio na comparação/alerta.
  Correção em `js/motor/cenarios.js` e `js/motor/calculo.js`: DAS =
  zero, desconhecido/MEI = confirmar, regular/híbrido = cheio.
- **D4 — Centavo não reconciliava mantendo preço** (nutricionista a
  R$ 1.000: base R$ 959,69 + imposto R$ 40,30 = R$ 999,99). Spec §3.4:
  preço = valor do serviço + imposto. Correção de arredondamento em
  `js/motor/calculo.js` (total = preço − base; IBS residual).
- **D5 — Alerta do cenário alternativo não aparecia no bloco do
  alternativo.** O motor entrega o alerta (60% só se educação desportiva
  NBS 1.2205.12.00, spec §4.1), mas a tela só o mostrava no checklist.
  Correção: renderizar `cenarioAlternativo.alerta` no bloco
  (`js/ui/resultado.js`).
- **D6 — Entradas negativas/inválidas aceitas em silêncio:** custo de
  refinamento negativo reduzia o preço e inflava o lucro; receita
  nula/negativa e data inválida eram classificadas sem aviso.
  Correção: refinamento negativo = não informado; receita
  ausente/negativa = confirmar; data inválida = não informada com
  premissa declarada (`js/motor/calculo.js`,
  `js/motor/elegibilidade.js`).

## 9. O que continua descoberto — e por quê

**Lacunas de spec [FALTA] (abstenção para a Bulma/contador; teste
confere só a premissa visível):**

1. Classificação do perfil tecnologia (redução, CNAEs, anexo/Fator R,
   MEI/nano) — premissa provisória de 10,50% declarada.
2. Tabelas do Simples 2027, repartição e valores do DAS/DAS-MEI,
   janelas do híbrido — imposto do DAS é `—` declarado; sem valor
   esperado testável até a fonte oficial.
3. Tabela de IRPF 2027 e efeito do IBS/CBS na base do IR; INSS/ISS
   reais por município — só estimativas ajustáveis do usuário.
4. Regras detalhadas de jan–fev/2027 por regime e a obrigação de CNPJ
   técnico/documento nesse período.
5. Tratamento específico de cada fonte (palestra, aula, curso, livro)
   além da soma nas travas e do aviso de inscrições.
6. Padrões de patronal/pró-labore/contabilidade/refinamento.
7. Número de WhatsApp e textos exatos de lead/compartilhamento
   (placeholder testado como placeholder).
8. Ferramenta de métricas anônimas (desligada e testada como desligada).
9. A UI coleta folha e receita acumulada, mas **não coleta o anexo** do
   Simples; por isso o enquadramento do Simples permanece "Confirmar"
   mesmo com refinamento preenchido. Decisão para a Bulma: coletar o
   anexo ou derivar Fator R/anexo por perfil com fonte — sem isso, não
   há como testar "elegível" do Simples pela tela (o motor testa com
   anexo+Fator R informados).
10. O campo de refinamento "Compras com nota que geram crédito (R$)" é
    tratado pelo motor como **valor do crédito** já apurado, não como
    valor da compra × alíquota; a spec não define a conversão. Confirmar
    a semântica do campo com a Bulma antes de divulgar.

**Fora do MVP / não testável aqui:**

- Pedreiro, pintor e construção civil 50% (perfil adiado, spec §4.5).
- Os 3 casos reais de validação (Ivano multi-fontes, Joaquim
  tecnologia, nutricionista/social media) e a revisão de contador
  (spec §12.1, §13) — dependem de pessoas, não de automação.
- Publicação no GitHub Pages/domínio (decisão e destino exatos de
  Joaquim) e o envio real ao WhatsApp (número [FALTA]).
- Aparelho físico, Safari/iOS real (zoom de input, `safe-area`),
  teclado virtual e leitores de tela: validação foi Chromium headless
  emulado (limitação já registrada nos cenários de responsividade).
- Impressão/PDF real em papel: o E2E confere o acionamento da
  impressão; o layout impresso foi conferido só via CSS de impressão
  nas rodadas anteriores.
- Alíquotas futuras (2029–2033) e referendo do STF: fora do ano útil
  do MVP; a arquitetura de pacote versionado é testada trocando a
  vigência como dado.

## 10. Evidências desta auditoria

- `node --test`: **145/145** (33 pré-existentes + 112 novos em
  `tests/cobertura-matriz.test.js`).
- E2E Playwright: **200 casos** executados contra servidor estático
  local equivalente ao repo; relatório caso a caso em
  `testes-e2e/resultados/resultados.json` (gerado na execução, fora do
  Git) e capturas representativas arquivadas fora do repo em
  `hidden_files/cobertura-playwright-2026-12-22/` do workspace da meta.
- URL servida no Windows `http://127.0.0.1:43180/`: 200 em checagem
  repetida, conferida via SSH após o commit.
- Nenhum push/publicação foi feito; commit local apenas.
