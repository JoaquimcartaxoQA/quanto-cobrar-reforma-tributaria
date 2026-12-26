# Quanto Cobrar na Reforma Tributária — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** MVP estático da calculadora "Quanto Cobrar na Reforma Tributária" conforme spec aprovada por Joaquim em 2026-12-22, com motor de cálculo no navegador, pacotes de regras versionados, 4 perfis, 6 regimes com trava de elegibilidade, resultado com imposto explícito + checklist de formalização, e testes automatizados cobrindo T1–T8 e a fronteira de data.

**Architecture:** Site estático sem backend/login (spec §9.1). Motor puro em JavaScript (módulos ES) separado da UI: `regras/` (pacotes de dados versionados), `motor/` (cálculo, elegibilidade, cenários), `ui/` (fluxo de 5 perguntas, resultado, compartilhamento). Testes do motor com o runner nativo do Node (`node --test`), sem dependências externas, para rodar igual no Windows de Joaquim e em qualquer ambiente.

**Tech Stack:** HTML/CSS/JS vanilla (módulos ES), Node.js apenas para testes e servidor local de verificação. Sem framework, sem build — GitHub Pages serve os arquivos como estão (spec §9.4).

**Spec:** `docs/design-specs-quanto-cobrar-reforma-tributaria.md` (+ PDF único) no repositório do projeto; fonte original em `~/workspace/goals/mvp-calculadora-reforma-tributaria/files/`. Implementação e cenários registram a assinatura do documento indexado no RAG e o commit da spec (spec §9.5).

## Global Constraints

- Sem login, sem backend, sem formulário, sem armazenar dado do visitante (Decisões 2, 5, 6; spec §2.2, §9.1).
- Resultado antes de pedir contato; WhatsApp só por iniciativa do visitante, mensagem pré-preenchida editável (Decisões 2, 6; spec §10).
- Imposto sempre explícito em R$ e %, com composição CBS/IBS separados, redução e motivo (Decisões 3, 8; spec §6.2).
- IR/INSS/ISS como estimativas separadas, opcionais e ajustáveis, nunca somadas ao IBS/CBS (Decisão 8; spec §6.2).
- Trava de elegibilidade: regime inelegível nunca é oferecido; falta de dado = "confirmar", nunca assumir (spec §5.2).
- Redução percentual (30/50/60%) nunca se aplica ao DAS (spec §5.1, §12.3).
- Data de vigência da cobrança é dado do pacote de regras (`vigencia_cobranca: 2027-03-01`), nunca hard-coded no motor (Decisão 11; spec §9.2).
- Resultado separado por período jan–fev/2027 vs. a partir de mar/2027, com premissa de data visível (spec §9.3).
- Classificação ambígua: cenário conservador + alternativo, premissas visíveis (Decisão 1; spec §4).
- Checklist "o que fazer agora" com "confirme na prefeitura/com contador"; não é aconselhamento jurídico (Decisão 10; spec §7).
- Comparação PF vs. PJ com custo completo (patronal, pró-labore, contabilidade), nunca só alíquota do DAS (Decisão 10c; spec §6.3).
- Métricas somente anônimas de uso; nada de nome/faturamento/resultado individual (Decisão 14; spec §11).
- Posicionamento honesto: simulador educacional, não calculadora oficial, sem promessa de "cálculo oficial garantido pela Receita" (spec §1.4–1.5).
- Lacunas [FALTA] da spec §14.2 são abstenção declarada: nenhum valor/regra inventado. WhatsApp = configuração placeholder marcada; perfil tecnologia = premissa provisória conservadora 10,50% declarada; métricas = ponto de integração desligado/documentado; tabelas Simples/DAS-MEI 2027, IRPF 2027, padrões de refinamento = campos vazios/premissa declarada.
- Sem consulta ao RAG, sem código e sem cenário (spec §9.5). Lacuna volta para a Bulma.
- Nesta rodada: sem push, sem GitHub Pages, nenhuma publicação externa — volta para aprovação de Joaquim com destino exato.

## Review Focus

- Receita anual exatamente no limite do nano (R$ 55 mil premissa 2027): elegibilidade usa "inferior a 50% do limite do MEI" (spec §5.2) — no limite exato, não é nano; o resultado deve dizer isso sem oferecer o regime.
- Lucro desejado zero ou negativo / preço atual zero: motor não pode dividir por zero nem sugerir preço absurdo; resultado declara entrada inválida e pede ajuste.
- "Não sei" no regime + receita alta: enquadramento provável não pode oferecer MEI/nano a perfil regulamentado nem cravar Simples sem anexo/Fator R — mostra "confirmar" (spec §5.2, §8.2).
- Serviço datado em jan–fev/2027: não aplicar IBS/CBS de março; período exibido com premissa declarada, sem conta inventada do período (spec §9.3).
- Múltiplas fontes somando acima do teto, cada uma abaixo: a trava usa a soma de todas as fontes (spec §5.4) e o aviso de múltiplas inscrições aparece.

---

## Estrutura de arquivos (repositório `quanto-cobrar-reforma-tributaria`)

```
index.html                  # página única: entrada por profissão, fluxo, resultado
css/estilo.css              # layout mobile-first
js/regras/pacote-2027.js    # pacote de regras versionado (dados: alíquotas, reduções, tetos, vigência, perfis, regimes)
js/motor/calculo.js         # fórmulas-base, modos de cálculo, simulação iterativa de lucro-alvo
js/motor/elegibilidade.js   # trava de elegibilidade (nano 4 requisitos, MEI por ocupação, Simples confirmar)
js/motor/cenarios.js        # cenários (manter/repassar/absorver/trocar regime) e comparação PF vs PJ custo completo
js/motor/checklist.js       # checklist de formalização por perfil/regime + aviso múltiplas inscrições
js/ui/fluxo.js              # 5 perguntas + refinamento opcional
js/ui/resultado.js          # render do resultado: imposto explícito, premissas, período, checklist
js/ui/compartilhar.js       # WhatsApp (placeholder), compartilhar, PDF (print)
js/ui/metricas.js           # ponto de integração desligado/documentado ([FALTA] ferramenta)
js/config.js                # configuração marcada: WhatsApp placeholder, textos provisórios declarados
tests/motor.test.js         # T1–T8 + fronteira de data + troca de data no pacote
tests/elegibilidade.test.js # T7/T8 detalhados + casos do Review Focus
docs/design-specs-*.md/.pdf # spec-fonte versionada
docs/plano-implementacao.md # este plano
docs/cenarios-qa-rag.md     # cenários do Goten via RAG-QA (revisão humana)
README.md                   # como rodar/testar, assinatura RAG, commit da spec, lacunas
```

Contrato central (todas as tarefas usam estes nomes):
- `PACOTE_2027` — objeto de dados versionado com `versao`, `vigenciaCobranca`, `aliquotas` (padrão/30/50/60 com CBS e IBS separados), `limites` (MEI/nano com fonte e premissa), `perfis`, `regimes`.
- `calcular(entrada, pacote)` → resultado com `precoCliente`, `imposto {cbs, ibs, total, aliquotaEfetiva, reducao, motivo}`, `valorServico`, `lucroEstimado`, `periodo`, `premissas[]`, `alertas[]`.
- `elegibilidade(entrada, pacote)` → por regime: `'elegivel' | 'inelegivel' | 'confirmar'` + motivo.
- `compararRegimes(entrada, pacote)` → lista de cenários com custo completo.
- `checklist(entrada, pacote)` → itens `{titulo, detalhe, premissa}`.

---

### Task 1: Repositório, spec-fonte versionada e indexação no RAG

**Files:**
- Create: estrutura acima (pastas), `README.md`, `docs/` com spec MD+PDF e este plano
- Test: verificação manual de `git log` e assinatura registrada

**Interfaces:**
- Consumes: spec aprovada + PDF único; aprovação de indexação de Joaquim (painel, 2026-12-22)
- Produces: repo local com commit da spec; assinatura do documento indexado registrada no README e neste plano

- [ ] **Step 1:** Criar `C:\Projects\Active\quanto-cobrar-reforma-tributaria`, copiar spec MD+PDF para `docs/`, `git init`, commit inicial só da spec+plano. Esperado: `git log` mostra o commit; hash registrado.
- [ ] **Step 2:** Indexar o PDF único via `indexar_documento(pdf, autorizar_envio=true)` (aprovação já dada para este documento). Esperado: estado + assinatura retornados; registrar assinatura no README.
- [ ] **Step 3:** Buscas de fundamentação no RAG (`buscar_documentacao`) sobre: alíquotas/reduções, elegibilidade nano/MEI, modos de cálculo, checklist, fronteira de data. Esperado: trechos com página/seção arquivados como evidência da rodada.
- [ ] **Step 4:** Commit `docs: spec aprovada, plano e assinatura RAG`.

### Task 2: Pacote de regras versionado (Kakaroto)

**Files:**
- Create: `js/regras/pacote-2027.js`
- Test: `tests/motor.test.js` (parte de dados)

**Interfaces:**
- Consumes: spec §3.3 (alíquotas), §3.2/§9.2 (vigência), §4 (perfis), §5 (regimes/limites)
- Produces: `PACOTE_2027` com os campos do contrato central; cada dado com `fonte` e, quando premissa, `premissa: true`

- [ ] **Step 1:** Teste falhando: pacote expõe `vigenciaCobranca === '2027-03-01'`, totais 10,50/7,35/5,25/4,20 com CBS/IBS separados, tetos MEI 110 mil/nano 55 mil marcados como premissa a confirmar.
- [ ] **Step 2:** Rodar `node --test` — esperado FAIL (módulo inexistente).
- [ ] **Step 3:** Implementar o pacote só com dados da spec; [FALTA]s como `null` + nota, nunca valor inventado (tabelas Simples, DAS-MEI, IRPF).
- [ ] **Step 4:** Testes passam. **Step 5:** Commit.

### Task 3: Motor de cálculo — fórmulas e modos (Kakaroto, TDD)

**Files:**
- Create: `js/motor/calculo.js`
- Test: `tests/motor.test.js`

**Interfaces:**
- Consumes: `PACOTE_2027`; spec §3.4 (fórmulas), §6.1 (modos), §12.2 (T1–T4)
- Produces: `calcular(entrada, pacote)` conforme contrato; `baseDoPrecoFinal(precoFinal, aliquotaEfetiva)`

- [ ] **Step 1:** Testes falhando T1 (nutricionista R$ 1.000 → 4,20%, R$ 1.042,00), T2 (personal 30% → 7,35%, R$ 1.073,50; alternativo 60% só com alerta), T3 (social media → 10,50%, R$ 1.105,00), T4 (preço travado R$ 1.000 → bases 904,98/931,53/950,12/959,69).
- [ ] **Step 2:** `node --test` FAIL. **Step 3:** Implementar fórmulas por fora e modo manter-preço.
- [ ] **Step 4:** Modo lucro-desejado por simulação iterativa (spec §3.4), com teste de convergência e de entrada inválida (lucro ≤ 0).
- [ ] **Step 5:** Testes passam, commit.

### Task 4: Elegibilidade e multi-fontes (Kakaroto, TDD)

**Files:**
- Create: `js/motor/elegibilidade.js`
- Test: `tests/elegibilidade.test.js`

**Interfaces:**
- Consumes: spec §5.2 (nano 4 requisitos), §4 (perfis × MEI/nano), §5.4 (soma das fontes)
- Produces: `elegibilidade(entrada, pacote)`; `receitaAnualTotal(fontes)`

- [ ] **Step 1:** Testes falhando T7 (personal/nutricionista/social media sem MEI/nano pelo nome; nano só com 4 requisitos; receita no limite exato ≠ nano) e T8 (soma das fontes nas travas).
- [ ] **Step 2:** FAIL. **Step 3:** Implementar trava com `'confirmar'` onde falta dado; Simples sem anexo/Fator R = confirmar.
- [ ] **Step 4:** Passa, commit.

### Task 5: Cenários, comparação PF vs PJ e período (Kakaroto, TDD)

**Files:**
- Create: `js/motor/cenarios.js`
- Test: `tests/motor.test.js` (T5, T6)

**Interfaces:**
- Consumes: spec §6.3 (cenários, custo completo, cliente PF/empresa), §9.3 (período), §12.2 T5/T6
- Produces: `compararRegimes(entrada, pacote)`, `periodoDaSimulacao(dataServico, pacote)`

- [ ] **Step 1:** Testes falhando T5 (DAS vs. híbrido para PF e empresa regime regular: crédito só recolhido vs. cheio, preço por fora no híbrido — estrutura/premissas, sem tabela inventada) e T6 (2027-02-28 vs. 2027-03-01; trocar `vigenciaCobranca` num pacote clonado muda o resultado sem tocar no motor).
- [ ] **Step 2:** FAIL. **Step 3:** Implementar; jan–fev/2027 sem conta inventada: período com premissa declarada (spec §9.3 [FALTA]).
- [ ] **Step 4:** Passa, commit.

### Task 6: Checklist de formalização (Kakaroto/Gohan)

**Files:**
- Create: `js/motor/checklist.js`
- Test: `tests/motor.test.js` (itens por perfil/regime)

**Interfaces:**
- Consumes: spec §7 (conteúdo e guardrails), §5.3–5.4 (CNPJ técnico, múltiplas inscrições)
- Produces: `checklist(entrada, pacote)` com premissa e "confirme na prefeitura/com contador" em cada item

- [ ] **Step 1:** Teste falhando: PF contribuinte recebe CNPJ técnico, inscrição municipal, NFS-e com destaque, guardar protocolos; multi-ocupação recebe aviso de múltiplas inscrições; nenhum item crava data de janeiro como obrigação de cobrança ([FALTA] §5.3).
- [ ] **Step 2:** FAIL. **Step 3:** Implementar só com passos derivados da spec. **Step 4:** Passa, commit.

### Task 7: Frontend — fluxo curto e resultado (Gohan)

**Files:**
- Create: `index.html`, `css/estilo.css`, `js/ui/fluxo.js`, `js/ui/resultado.js`, `js/config.js`
- Test: verificação manual servindo localmente + conferência dos valores T1–T3 na tela

**Interfaces:**
- Consumes: contrato central (`calcular`, `elegibilidade`, `compararRegimes`, `checklist`); spec §8 (5 perguntas), §6.2/§6.4 (resultado), §1.2 (nome/subtítulo), §1.4 (posicionamento honesto)
- Produces: página única mobile-first; entrada na língua de cada profissão; refinamento opcional pós-resultado

- [ ] **Step 1:** Estrutura da página com nome/subtítulo aprovados e aviso de simulador educacional.
- [ ] **Step 2:** Fluxo de 5 perguntas (perfil+serviço com classificação do personal, regime ou "não sei", receita anual total, lucro/preço por modo, cliente PF/empresa).
- [ ] **Step 3:** Resultado: imposto em destaque R$/% com composição, premissas, período e premissa de data, cenários/comparação, checklist, memória de cálculo com versão do pacote.
- [ ] **Step 4:** Refinamento opcional (custos, taxas, ISS, folha/Fator R, patronal/pró-labore/contabilidade, IR/INSS/ISS ajustáveis) — campos vazios/premissa declarada.
- [ ] **Step 5:** Commit.

### Task 8: Compartilhar, WhatsApp placeholder, PDF e métricas desligadas (Gohan)

**Files:**
- Create: `js/ui/compartilhar.js`, `js/ui/metricas.js`
- Modify: `js/config.js`, `index.html`

**Interfaces:**
- Consumes: spec §10 (três ações; [FALTA] número/textos), §11 (métricas anônimas; [FALTA] ferramenta)
- Produces: botões WhatsApp/compartilhar/PDF funcionais; `registrarEventoAnonimo()` desligado e documentado

- [ ] **Step 1:** WhatsApp com número placeholder claramente marcado em `config.js` e mensagem pré-preenchida editável com resumo curto; sem número real, botão declara a pendência em vez de enviar para lugar nenhum.
- [ ] **Step 2:** Compartilhar com texto pronto + link da página; PDF via impressão do resumo (premissas, versão do pacote, data).
- [ ] **Step 3:** Métricas: ponto de integração desligado, documentado no código e README; nenhum dado coletado.
- [ ] **Step 4:** Commit.

### Task 9: Cenários do Goten via RAG-QA

**Files:**
- Create: `docs/cenarios-qa-rag.md` (cópia em `~/workspace/goals/mvp-calculadora-reforma-tributaria/files/cenarios-qa-rag.md`)

**Interfaces:**
- Consumes: PDF indexado (Task 1), `gerar_cenarios` com pedidos por área (cálculo por perfil, elegibilidade, fronteira de data, fluxo/resultado, compartilhamento)
- Produces: cenários com citação literal, página, seção, assinatura; status e lacunas declarados

- [ ] **Step 1:** Gerar cenários por área via RAG; nunca completar lacuna com suposição.
- [ ] **Step 2:** Salvar com assinatura do documento e commit da spec; marcar para revisão humana de Joaquim.
- [ ] **Step 3:** Commit.

### Task 10: Verificação final da rodada

**Files:**
- Modify: `README.md` (resultado dos testes, URL local, lacunas, o que falta para publicar)

**Interfaces:**
- Consumes: Tasks 1–9
- Produces: evidência de testes passando e site respondendo localmente no Windows

- [ ] **Step 1:** `node --test` completo — esperado: todos passando, saída registrada.
- [ ] **Step 2:** Servir o site no Windows de forma persistente (skill persistent_remote_server) e confirmar resposta na URL local exata; se não for possível, declarar a limitação.
- [ ] **Step 3:** Conferir critérios de aceite da spec §13 item a item: o que esta rodada cumpre, o que depende de casos reais/contador/publicação aprovada.
- [ ] **Step 4:** Commit final da rodada. Sem push/publicação.

## Fora desta rodada (aguardando Joaquim/contador)

- Push e publicação no GitHub Pages (destino exato para aprovação; [FALTA] nome do repo/URL — spec §9.4).
- Número de WhatsApp e textos exatos de lead/compartilhamento ([FALTA] §10).
- Ferramenta de métricas anônimas ([FALTA] §11).
- Validação com os 3 casos reais e revisão de contador (spec §12.1) — critérios de aceite para divulgar, não para esta rodada de desenvolvimento.
- Tabelas Simples/DAS-MEI 2027, IRPF 2027, classificação do perfil tecnologia e demais [FALTA] da spec §14.2.
