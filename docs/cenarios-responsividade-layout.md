# Cenários adicionais de responsividade — novo layout (2026-12-22)

**Produto:** calculadora "Quanto Cobrar na Reforma Tributária" — layout refeito e aprovado por Joaquim em 2026-12-22.
**Autor:** Goten (Q.A./revisão). **Data da validação:** 2026-12-22.
**Relação com os cenários existentes:** complementa os 15 cenários de `cenarios-qa-rag.md` (arquivo não alterado), que só citam genericamente o fluxo curto no celular, sem cenário de responsividade/viewport. Estes cenários aguardam a mesma revisão humana.

## Fontes e regra de fundamentação

- **Spec:** `design-specs-quanto-cobrar-reforma-tributaria.md` / PDF indexado no RAG-QA, assinatura `4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae`. Páginas citadas são as do PDF (13 páginas), localizadas por extração de texto do PDF-fonte em 2026-12-22.
- **Decisão de layout de 2026-12-22 (posterior à spec):** desktop em duas colunas (5 perguntas à esquerda; cartão de resultado sticky à direita com preço, imposto IBS/CBS e checklist "o que fazer agora" logo abaixo), comparação de regimes em cartões em largura total, live update ao digitar, exemplo pré-preenchido, celular em coluna única com barra fixa de preço/imposto no rodapé, breakpoints `<640 / ≥640 / ≥960px`, container de 1180px.
- Onde o detalhe testado é só dessa decisão (colunas, sticky, barra fixa, breakpoints, tamanhos de alvo/fonte, exemplo, live update), a spec **não cobre** o ponto: registro **abstenção quanto à spec** e uso a decisão de 2026-12-22 como fonte complementar, sem citação literal inventada. Onde a spec cobre o comportamento (fluxo no celular sem login, imposto explícito, checklist junto ao resultado, comparação, ações pós-resultado), cito seção/página.

## Método de validação executada

- Skill `webapp_testing` lida e seguida no que coube (servir localmente, esperar renderização, inspecionar DOM, capturar screenshots). O pacote Playwright (Python/Node) **não está instalado** neste ambiente; havia Chromium em cache (`~/.cache/ms-playwright/chromium-1259`), dirigido via **CDP com script Node, sem instalar nada** (mesmo método do Gohan).
- Servido `/tmp/calc` (cópia idêntica à do Windows, hashes conferidos pelo orquestrador) com `python3 -m http.server` local; viewports emulados via `Emulation.setDeviceMetricsOverride` (mobile=true nos celulares/tablet).
- Medições via `getBoundingClientRect`/`getComputedStyle` no DOM renderizado + screenshots em `hidden_files/responsividade-2026-12-22/` (19 arquivos).
- `node --test` em `/tmp/calc`: **33/33 passando** (confirmado nesta rodada).
- Nenhum código da calculadora foi editado; defeito encontrado está reportado como defeito, sem correção.

## Resumo dos checks medidos (2026-12-22)

| Viewport | Colunas | Overflow horizontal | Preço do exemplo | Imposto | Barra mobile | Botão mín. | Input mín. |
|---|---|---|---|---|---|---|---|
| 1440×900 | 2 (fluxo 698px + resultado 430px, container 1180px) | não | R$ 354,25 | R$ 24,25 (7,35%) | oculta (`display:none`) | 44px | 16px / 48px alt. |
| 1280×800 | 2 (698 + 430, container 1180px) | não | R$ 354,25 | R$ 24,25 (7,35%) | oculta | 44px | 16px / 48px |
| 1024×768 | 2 (527 + 430, container 1009px) | não | R$ 354,25 | R$ 24,25 (7,35%) | oculta | 44px | 16px / 48px |
| 768×900 (tablet) | 1 (736px) | não | R$ 354,25 | R$ 24,25 (7,35%) | visível (flex) | — | 16px |
| 390×844 | 1 (358px) | não | R$ 354,25 | R$ 24,25 (7,35%) | fixa, 390×79px, rodapé | 48px | 16px / 48px |
| 360×800 | 1 (328px) | não | R$ 354,25 | R$ 24,25 (7,35%) | fixa, 360×79px, rodapé | 48px | 16px / 48px |

Live update (todas as viewports): lucro desejado 330 → 400 ⇒ preço R$ 354,25 → **R$ 429,40**, imposto R$ 24,25 → **R$ 29,40 (7,35%)**, barra mobile acompanhando, sem clique em "Ver quanto cobrar".

**Defeito encontrado (D1, ver R3):** no desktop o cartão sticky solta cedo demais — a coluna-mãe termina junto com perguntas+refinamento, então ao rolar até o fim das perguntas o topo do cartão (preço) sai da tela: a 1440×900 com scrollY=1400 o preço está em y=−112 (invisível; só o imposto aparece); a 1280×800 o preço fica cortado (y=−12). A 1024×768 o preço segue visível até scrollY=1400. Não corrigido (fora do escopo desta tarefa); decisão de Joaquim/Bulma/Gohan.

---

## Cenários

### R1 — Desktop largo (≥1440px): duas colunas dentro do container
- **Viewport:** 1440×900.
- **Passos:** abrir a calculadora; observar topo, perguntas e resultado sem rolar.
- **Resultado esperado:** container centralizado de 1180px; 5 perguntas à esquerda; cartão de resultado à direita com preço e imposto IBS/CBS em destaque; aviso honesto de simulador educacional visível; sem rolagem horizontal.
- **Fonte:** imposto em destaque e saídas do resultado — spec §6.2 (p. 6) e §6.4 (p. 7). Duas colunas/container 1180px — **abstenção quanto à spec** (não consta); fonte complementar: decisão de layout de 2026-12-22.
- **Validação executada:** ✅ passou. Container x=123, largura 1180px; fluxo x=139/698px, coluna do resultado x=857/430px, mesmo y=349; preço R$ 354,25, imposto "R$ 24,25 (7,35% sobre o valor do serviço)"; overflow horizontal: não. Screenshot: `desktop-1440-topo.png`.

### R2 — Notebook (~1024–1280px): duas colunas se mantêm sem espremer
- **Viewport:** 1280×800 e 1024×768.
- **Passos:** abrir nas duas larguras; conferir colunas, preço/imposto e ausência de rolagem horizontal.
- **Resultado esperado:** mesmo arranjo de duas colunas do desktop largo, coluna de perguntas encolhendo antes da do resultado; barra mobile oculta.
- **Fonte:** **abstenção quanto à spec** quanto a breakpoints/colunas; decisão de layout de 2026-12-22 (≥960px = duas colunas). Imposto explícito: spec §6.2 (p. 6).
- **Validação executada:** ✅ passou. 1280: container 1180px, fluxo 698px + resultado 430px. 1024: container 1009px, fluxo 527px + resultado 430px. Barra `display:none` nas duas; overflow: não. Screenshots: `notebook-1280-topo.png`, `notebook-1024-topo.png`.

### R3 — Desktop: cartão sticky acompanha a rolagem enquanto responde
- **Viewport:** 1440×900, 1280×800, 1024×768.
- **Passos:** rolar a página em etapas (scrollY 400 → 800 → 1200 → 1400 → 1700) conferindo se preço e imposto seguem visíveis no cartão à direita.
- **Resultado esperado:** cartão fixa no topo (sticky) e preço/imposto permanecem visíveis durante toda a rolagem das perguntas; só sai de cena quando a comparação em largura total assume a tela.
- **Fonte:** **abstenção quanto à spec** (sticky não consta); decisão de layout de 2026-12-22.
- **Validação executada:** ⚠️ **passou parcialmente — defeito D1.** Sticky funciona no trecho inicial: cartão em y=16px de scrollY≈390 até ≈1000–1200 nas três viewports, preço visível. Mas a coluna-mãe (`.coluna-resultado`, altura 1716px a 1440/1280) termina junto com perguntas+refinamento e empurra o cartão para cima antes do fim das perguntas:
  - 1440×900: scrollY=1200 cartão y=−2 (preço ainda visível, y=88); **scrollY=1400 cartão y=−202, preço y=−112 — preço fora da tela** (screenshot `desktop-1440-rolado.png` mostra só "Lucro estimado" e o bloco do imposto); scrollY=1696 cartão y=−498.
  - 1280×800: scrollY=1400 cartão y=−102, **preço cortado (y=−12, base em 29)**; scrollY=1696 preço fora (y=−308).
  - 1024×768: preço visível até scrollY=1400 (y=106); fora em scrollY=1696 (y=−190).
  - Evidência: medições de trajetória sticky + `desktop-1440-rolado.png`, `notebook-1280-rolado.png`, `notebook-1024-rolado.png`. **Não corrigido** — reportado para decisão (ex.: estender a coluna até o fim da comparação ou reduzir a altura interna do cartão).

### R4 — "O que fazer agora" junto ao resultado (desktop e celular)
- **Viewport:** 1440×900 e 390×844.
- **Passos:** abrir; localizar o checklist em relação a preço/imposto; no desktop, rolar por dentro do cartão até o fim e conferir checklist e botões de ação.
- **Resultado esperado:** checklist é parte principal do resultado, logo abaixo de preço/imposto (não rodapé distante), com premissas visíveis e "confirme na prefeitura/com contador"; ações de WhatsApp/compartilhar/PDF após o resultado.
- **Fonte:** spec §7 (p. 7 — checklist como parte principal do resultado), §6.4 item 5 (p. 7), §7.2 (p. 7 — guardrails), §10 (p. 9 — três ações). Posição dentro do cartão sticky/rolagem interna — **abstenção quanto à spec**; decisão de 2026-12-22.
- **Validação executada:** ✅ passou, com observação. Desktop: checklist dentro do mesmo cartão, abaixo do imposto; conteúdo interno 2867px para área visível de 868px (1440×900) — checklist e botões alcançáveis pela rolagem interna do cartão (scrollTop máx. 1999px; botões "Guardar ou enviar" visíveis ao fim, screenshot `desktop-1440-checklist-rolagem-interna.png`). Observação de usabilidade: são ~2000px de rolagem interna até as ações; a barra de rolagem fina é a única pista. Celular: checklist na coluna única logo após o bloco do resultado (y=3671 a 390px), botões empilhados em largura total (48px). Screenshots: `desktop-1440-checklist-rolagem-interna.png`, `celular-390-comparacao.png` (trecho final do checklist + botões).

### R5 — Comparação de cenários/regimes em cartões sem quebra
- **Viewport:** 1440×900, 1024×768, 390×844, 360×800.
- **Passos:** rolar até "Comparação de cenários e regimes"; conferir grade de cartões, valores e textos sem corte/sobreposição.
- **Resultado esperado:** desktop/notebook: comparação em largura total, cenários e regimes em 3 colunas; celular: cartões empilhados em 1 coluna, legíveis, sem rolagem horizontal; comparação PF vs. PJ com custo completo, nunca só a alíquota do DAS.
- **Fonte:** spec §6.3 (p. 6 — comparação e custo completo) e §6.4 item 4 (p. 7). Grade de cartões/largura total — **abstenção quanto à spec**; decisão de 2026-12-22.
- **Validação executada:** ✅ passou. 1440: comparação 1148px de largura, cenários 3×~361px, regimes 3×352px, alturas iguais por linha (311px). 1024: 3×~304px / 3×295px. 390: 1 coluna de 324px (cenários) e 290px (regimes), empilhados. 360: 294px/260px. Nenhum overflow; textos e valores íntegros nos screenshots `desktop-1440-comparacao.png`, `notebook-1024-comparacao.png`, `celular-390-comparacao.png`, `celular-360-comparacao.png`.

### R6 — Celular ~390px: coluna única com barra fixa de preço/imposto
- **Viewport:** 390×844 (mobile).
- **Passos:** abrir; responder/rolar pelas perguntas; conferir a barra do rodapé em vários pontos da rolagem.
- **Resultado esperado:** coluna única (perguntas → resultado → comparação); barra fixa no rodapé sempre visível com preço sugerido, imposto IBS/CBS e link "Ver resultado"; fluxo curto funciona sem login e o resultado aparece antes de qualquer pedido de contato.
- **Fonte:** spec §13 (p. 10 — critério "Fluxo curto de 5 perguntas funcionando no celular, sem login") e §8.1 (p. 7). Barra fixa/coluna única — **abstenção quanto à spec**; decisão de 2026-12-22.
- **Validação executada:** ✅ passou. Fluxo e resultado empilhados (358px, resultado y=2600); barra fixa 390×79px em y=765 (base em 844) no topo e após rolar 1400px, exibindo "R$ 354,25" e "IBS/CBS R$ 24,25 (7,35%)"; overflow: não. Screenshots: `celular-390-topo.png`, `celular-390-rolado.png`.

### R7 — Celular ~360px: idem, sem quebra na largura menor
- **Viewport:** 360×800 (mobile).
- **Passos:** repetir R6 na largura menor, incluindo comparação e fim da página.
- **Resultado esperado:** mesmo comportamento de R6; textos e valores sem corte; barra fixa não cobre o conteúdo final.
- **Fonte:** spec §13 (p. 10) e §8.1 (p. 7); barra/coluna — **abstenção quanto à spec**, decisão de 2026-12-22.
- **Validação executada:** ✅ passou. Coluna de 328px; barra 360×79px em y=721 exibindo preço/imposto; overflow: não; comparação empilhada (294px/260px). Screenshots: `celular-360-topo.png`, `celular-360-rolado.png`, `celular-360-comparacao.png`.

### R8 — Sem rolagem horizontal em nenhuma viewport e nas fronteiras de breakpoint
- **Viewport:** 1440, 1280, 1024, 960, 959, 768, 640, 639, 390, 360px.
- **Passos:** abrir em cada largura (incl. fronteiras 639/640 e 959/960); comparar `scrollWidth` do documento com a largura da viewport.
- **Resultado esperado:** nunca há rolagem horizontal; a troca de arranjo acontece nas fronteiras declaradas (<640 / ≥640 / ≥960).
- **Fonte:** **abstenção quanto à spec** (breakpoints/overflow não constam); decisão de layout de 2026-12-22. Regra permanente de responsividade de Joaquim (2026-12-22) como fonte complementar de processo.
- **Validação executada:** ✅ passou em todas. `overflowX=false` nas 10 larguras. Fronteiras conferidas: 959px = coluna única + barra visível; 960px = duas colunas (fluxo 463px + resultado 430px) + barra oculta. 639px = comparação 1 coluna; 640px = comparação 2 colunas (279+279px), ainda coluna única no fluxo com barra visível.

### R9 — Botões e alvos de toque acessíveis (≥44px)
- **Viewport:** 1440×900, 390×844, 360×800.
- **Passos:** medir a altura de todos os botões, links de ação e `summary` recolhíveis renderizados.
- **Resultado esperado:** todo alvo interativo com pelo menos 44px de altura.
- **Fonte:** **abstenção quanto à spec** (tamanho de alvo não consta); decisão de layout de 2026-12-22 + regra permanente de responsividade (alvos de toque adequados).
- **Validação executada:** ✅ passou. Desktop: mínimo 44px (recolhível "Tenho outras fontes de renda"); demais 48–60px ("Ver quanto cobrar" 48px; WhatsApp/compartilhar 60px; PDF 48px). Celular 390/360: mínimo 48px em todos, incluindo "Ver resultado" da barra (48px) e os três botões de ação em largura total.

### R10 — Inputs sem zoom automático no celular (fonte ≥16px)
- **Viewport:** 390×844 e 360×800 (conferido também no desktop).
- **Passos:** medir `font-size` e altura de todos os inputs/selects renderizados (perguntas + refinamento).
- **Resultado esperado:** fonte de pelo menos 16px em todo campo (sem zoom automático ao focar no celular) e altura confortável de toque.
- **Fonte:** **abstenção quanto à spec**; decisão de layout de 2026-12-22 + regra permanente de responsividade (texto legível sem zoom).
- **Validação executada:** ✅ passou. 22 campos medidos (perfil, tipo de serviço, regime, receita, fontes, lucro, data, cliente e 11 de refinamento): todos `font-size:16px` e 48px de altura, em todas as viewports.

### R11 — Exemplo pré-preenchido ao abrir, com valores esperados
- **Viewport:** todas (1440/1280/1024/390/360).
- **Passos:** abrir a página sem tocar em nada; conferir aviso de exemplo, campos preenchidos e resultado exibido.
- **Resultado esperado:** exemplo editável de personal trainer, R$ 60.000/ano, lucro desejado R$ 330, cliente PF, data 2027-03-01, resultado já na tela: preço R$ 354,25 e imposto R$ 24,25 (7,35%), com aviso de que é exemplo e atualiza ao digitar.
- **Fonte:** **abstenção quanto à spec** (exemplo pré-preenchido não consta); decisão de layout de 2026-12-22. Valores de cálculo conferem com o caso esperado registrado na decisão; imposto explícito em R$ e %: spec §6.2 (p. 6).
- **Validação executada:** ✅ passou em todas as viewports. Campos: receita=60000, lucro=330, data=2027-03-01; aviso "Exemplo preenchido — troque pelos seus números. O resultado atualiza ao digitar."; preço R$ 354,25; imposto R$ 24,25 (7,35%); barra mobile com os mesmos valores.

### R12 — Live update ao digitar, sem precisar clicar em calcular
- **Viewport:** todas (1440/1280/1024/390/360).
- **Passos:** alterar o lucro desejado de 330 para 400 digitando no campo; observar preço, imposto e barra mobile sem clicar em "Ver quanto cobrar".
- **Resultado esperado:** resultado recalcula ao digitar; preço, imposto e barra acompanham imediatamente.
- **Fonte:** **abstenção quanto à spec** (live update não consta); decisão de layout de 2026-12-22.
- **Validação executada:** ✅ passou em todas. Preço R$ 354,25 → R$ 429,40; imposto R$ 24,25 → R$ 29,40 (7,35%); barra mobile R$ 429,40. Screenshots: `celular-390-live-update.png`, `celular-360-live-update.png`.

### R13 — Tablet/faixa intermediária (640–959px): coluna única, comparação em 2 colunas
- **Viewport:** 768×900 (e fronteiras 640/959 do R8).
- **Passos:** abrir; conferir arranjo do fluxo, barra fixa e grade da comparação.
- **Resultado esperado:** fluxo em coluna única com barra fixa visível (como celular), comparação em 2 colunas; sem rolagem horizontal nem faixa "quebrada" entre celular e desktop.
- **Fonte:** **abstenção quanto à spec**; decisão de layout de 2026-12-22 (breakpoints <640 / ≥640 / ≥960).
- **Validação executada:** ✅ passou. 768px: fluxo/coluna 736px empilhados, barra visível com R$ 354,25 / IBS/CBS R$ 24,25 (7,35%), comparação 2×343px, overflow: não. Screenshot: `tablet-768-topo.png`.

### R14 — Barra fixa não esconde o fim da página; desktop não mostra a barra
- **Viewport:** 390×844, 360×800 e 1440×900.
- **Passos:** no celular, rolar até o fim e conferir se rodapé/último conteúdo fica acima da barra; no desktop, conferir ausência da barra.
- **Resultado esperado:** espaçamento inferior compensa a barra; nada fica permanentemente coberto; no desktop a barra não aparece (o cartão sticky cumpre o papel).
- **Fonte:** **abstenção quanto à spec**; decisão de layout de 2026-12-22.
- **Validação executada:** ✅ passou. 390: fim da página com rodapé terminando em y=760, barra em y=765 — rodapé totalmente acima da barra. 360: rodapé até y=716, barra em y=721. Desktop: barra `display:none`. Screenshot: `celular-390-fim-pagina.png`.

---

## Defeitos e observações

- **D1 (R3) — cartão sticky solta antes do fim das perguntas no desktop/notebook largo.** Preço sai da tela a 1440×900 (scrollY=1400) e fica cortado a 1280×800, ainda na área das perguntas/refinamento. Causa medida: a coluna-mãe do sticky tem a altura de perguntas+refinamento (1716px) e o cartão tem 768–868px; perto do fim da coluna, o sticky é empurrado para cima. Evidência: trajetória medida + `desktop-1440-rolado.png`. Severidade sugerida: média (o imposto continua visível por mais um trecho e a comparação em seguida mostra os valores, mas o preço — elemento central da decisão de layout — some justamente ao responder as últimas perguntas). Sem correção nesta tarefa; aguarda decisão de Joaquim/Bulma e correção do Gohan, com reteste por este cenário.
- **Observação (R4):** rolagem interna longa do cartão no desktop (~2000px até checklist completo e botões de ação), sinalizada só pela barra fina. Não é defeito contra a decisão registrada; registrar para a revisão humana decidir se aceita.
- **Limitações da validação:** Chromium headless emulado (sem aparelho físico, sem Safari/iOS — zoom de input e `safe-area` não testados em iOS real); alturas de viewport escolhidas (900/800/768/844) representam, não esgotam, os aparelhos; interação por eventos sintéticos de `input`/`change` no live update (digitação real equivalente para o listener, mas sem teclado virtual).

## Evidências

Screenshots em `~/workspace/goals/mvp-calculadora-reforma-tributaria/hidden_files/responsividade-2026-12-22/` (19 arquivos): topo/rolado/comparação de 1440, 1280, 1024, 390 e 360; `desktop-1440-checklist-rolagem-interna.png`; `tablet-768-topo.png`; `celular-390-fim-pagina.png`; `celular-390-live-update.png`; `celular-360-live-update.png`.
Testes automatizados: `node --test` em `/tmp/calc` — **33/33 passando** em 2026-12-22.

---

## Revalidação da identidade visual — 2026-12-22 (Goten)

**Escopo:** reexecutar R1–R14 sobre a versão com a identidade visual do site de Joaquim (commit local `da746f6` sobre `fc2742c`): Manrope, off-white/grafite, dourado `#c9973f` em detalhes e imagem clara escolhida (nota fiscal + balança + percentual, `img/fundo-reforma-tributaria.webp`, SHA-256 `487bc97adfcb2d9f3f23aa178dfd745f824e3b8e43a4352b60fc544dedc45c1f`, conferido na cópia testada). Motor/regras/valores/`[FALTA]`/config não foram tocados nesta rodada.

**Fundamentação:** a identidade visual (fonte, paleta, imagem, eyebrow) é decisão de Joaquim de 2026-12-22, posterior à spec — **abstenção quanto à spec** nesses pontos, sem citação literal inventada; fonte complementar: decisão de 2026-12-22 (cores/fonte do site dele e imagem clara escolhida). Os comportamentos de R1–R14 mantêm as fontes já registradas acima.

**Método:** skill `webapp_testing`; Playwright (pacote) não instalado — Chromium em cache (`~/.cache/ms-playwright/chromium-1259`) dirigido via CDP com script Node, sem instalar nada. Cópia fiel do repo do Windows servida localmente; viewports 1920×1080, 1440×900, 1280×800, 1024×768, 768×900, 390×844, 360×800 (mobile emulado em 768/390/360) + fronteiras 639/640/959/960. Medições por `getComputedStyle`/`getBoundingClientRect`/`document.fonts` + inspeção visual das capturas. Servido no Windows conferido à parte: `http://127.0.0.1:43180/` respondeu **200 nas duas checagens repetidas** (5.358 bytes, marcadores Manrope/preload da imagem/eyebrow presentes), imagem 200 `image/webp`, CSS com `#c9973f`. `node --test` **no Windows, dentro do repo: 33/33 passando, 0 falhas**.

### Resultado por viewport

| Viewport | Arranjo | Overflow horiz. | Preço/imposto do exemplo | Barra fixa | Botão mín. | Campo mín. |
|---|---|---|---|---|---|---|
| 1920×1080 | 2 colunas (698 + 430px) | não | R$ 354,25 / R$ 24,25 (7,35%) | oculta | 44px | 16px / 48px |
| 1440×900 | 2 colunas (698 + 430px) | não | R$ 354,25 / R$ 24,25 (7,35%) | oculta | 44px | 16px / 48px |
| 1280×800 | 2 colunas (698 + 430px) | não | R$ 354,25 / R$ 24,25 (7,35%) | oculta | 44px | 16px / 48px |
| 1024×768 | 2 colunas (542 + 430px) | não | R$ 354,25 / R$ 24,25 (7,35%) | oculta | 44px | 16px / 48px |
| 768×900 | 1 coluna (736px), comparação 2 col. | não | R$ 354,25 / R$ 24,25 (7,35%) | visível, 768×78px | 44px | 16px / 48px |
| 390×844 | 1 coluna (358px) | não | R$ 354,25 / R$ 24,25 (7,35%) | fixa, 390×78px | 48px | 16px / 48px |
| 360×800 | 1 coluna (328px) | não | R$ 354,25 / R$ 24,25 (7,35%) | fixa, 360×78px | 48px | 16px / 48px |

Fronteiras (R8): 959px = coluna única + barra visível; 960px = duas colunas (478 + 430px) + barra oculta; 639/640px sem overflow, barra visível. Live update (R12) em todas as viewports: lucro 330 → 400 ⇒ preço R$ 354,25 → **R$ 429,40**, imposto R$ 24,25 → **R$ 29,40 (7,35%)**, barra acompanhando, sem clique em "Ver quanto cobrar".

### R1–R14 reexecutados

- **R1/R2 (desktop/notebook, duas colunas):** ✅ passaram em 1920/1440/1280/1024; preço e imposto em destaque no cartão, aviso honesto visível sobre a imagem, sem rolagem horizontal.
- **R3 (sticky):** ✅ **passou — defeito D1 corrigido** (detalhes recolhíveis na coluna esquerda alongam a coluna-mãe, em `fc2742c`). Trajetória a 1440×900: cartão fixa em y=16px e preço em y=99px de scrollY=800 até 1700 (antes o preço saía da tela em scrollY=1400); só solta em scrollY≈2200, quando a comparação em largura total assume. Em scrollY=1400 o preço segue visível também em 1920/1280/1024 (y=99px nas quatro).
- **R4 (checklist junto ao resultado):** ✅ passou; checklist dentro do cartão, abaixo do imposto (desktop) e na coluna única após o resultado (celular). Observação anterior da rolagem interna longa do cartão permanece válida.
- **R5 (comparação em cartões):** ✅ passou em 1920/1440/1280/1024/768/390/360, sem corte nem overflow; barra fixa visível sobre a comparação no celular/tablet.
- **R6/R7 (celular 390/360):** ✅ passaram; coluna única, barra fixa com preço/imposto/"Ver resultado" (48px) no topo, rolando e no fim da página.
- **R8 (sem rolagem horizontal + fronteiras):** ✅ passou nas 7 viewports e nas fronteiras 639/640/959/960.
- **R9 (alvos ≥44px):** ✅ passou; mínimo 44px no desktop/tablet (recolhível "Tenho outras fontes de renda"), 48px no celular.
- **R10 (inputs ≥16px):** ✅ passou; 22 campos medidos, todos 16px e ≥48px de altura.
- **R11 (exemplo pré-preenchido):** ✅ passou em todas; receita 60000, lucro 330, aviso de exemplo, preço R$ 354,25 e imposto R$ 24,25 (7,35%).
- **R12 (live update):** ✅ passou em todas (valores acima).
- **R13 (tablet 768):** ✅ passou quanto a arranjo/barra/comparação; ver observação D2 sobre a imagem nesta faixa.
- **R14 (barra não esconde o fim):** ✅ passou; 390: rodapé termina em y=760, barra em y=766; 360: rodapé até y=716, barra em y=722; 768: rodapé até y=816, barra em y=822; desktop sem barra.

### Identidade visual conferida

- **Fonte:** ✅ Manrope computada em título, textos, botões e campos em todas as viewports (`font-family: Manrope, system-ui, …`); `document.fonts.check` verdadeiro para Manrope 300/400/600 (fonte realmente carregada, não só declarada). H1 em peso 300: 54,4px no desktop/notebook, 46,1px no tablet, 33,6px no celular. Eyebrow "REFORMA TRIBUTÁRIA · PRECIFICAÇÃO" presente.
- **Cores:** ✅ computadas conforme o padrão — fundo off-white `rgb(247,245,241)` (#f7f5f1), texto grafite `rgb(22,22,22)` (#161616), botão principal preto `rgb(13,13,13)` (#0d0d0d) com texto branco, dourado puro `#c9973f` (`rgb(201,151,63)`) só em detalhes (borda esquerda do aviso honesto, filetes), dourado escuro de texto `#8a5f00` no eyebrow e dourado de borda `#96690f` no bloco do imposto (fundo `#fff8ec`).
- **Contraste (WCAG, calculado das cores computadas):** grafite/off-white **16,62:1**; texto suave/off-white **6,17:1**; eyebrow `#8a5f00`/off-white **5,19:1**; branco/preto do botão **19,44:1**; grafite/fundo do imposto **17,14:1** — texto acima do AA (4,5:1). Dourado puro/off-white é 2,42:1, mas não carrega texto (só detalhe/borda), como previsto no padrão. Nas capturas, o véu off-white mantém o texto do hero legível sobre a imagem em todas as viewports (luminância mediana da zona de texto ≈245/255 nas amostras de pixel).
- **Imagem:** ✅ conjunto nota fiscal + balança + percentual inteiro e sem corte em 1920/1440/1280/1024 (ancorado à direita, texto no respiro à esquerda) e visível como faixa no topo em 390/360 (menor, mas reconhecível, sem cobrir o texto). Sem overflow em nenhuma viewport.

### Defeitos e observações desta rodada

- **D1 (R3): corrigido e retestado** — ver R3 acima. Não é mais defeito aberto.
- **D2 (observação menor, tablet 640–959px):** a 768×900 o conjunto da imagem fica atrás do texto: a nota aparece desvanecida sob o véu, a balança é parcialmente coberta pelos selos de perfil e a base do percentual fica atrás do cartão do aviso honesto (captura `tablet-768-topo.png`). Texto continua legível e não há overflow; é questão de apresentação da imagem nesta faixa, não de função. Sem correção nesta tarefa (Q.A. não corrige frontend) — decisão de Joaquim/Bulma/Gohan se vale ajustar a faixa do tablet (ex.: faixa de imagem no topo como no celular, ou reposicionar a âncora).
- **Observação (celular):** o hero em 390/360 tem ~960px de altura (faixa de imagem + textos + aviso), então as perguntas começam abaixo da primeira tela; a barra fixa mantém preço/imposto visíveis desde a abertura. Registrado para a revisão humana, sem reprovar R6/R7.
- **Limitações:** Chromium headless emulado (sem aparelho físico, sem Safari/iOS — zoom de input e `safe-area` não testados em iOS real); Manrope depende de rede (Google Fonts) com queda para fonte do sistema sem rede, conforme o próprio `index.html`; live update por eventos sintéticos de `input`/`change`, sem teclado virtual.

### Evidências desta rodada

Capturas (27 PNG) e medições em `~/workspace/goals/mvp-calculadora-reforma-tributaria/hidden_files/responsividade-identidade-2026-12-22/`: topo/rolado/comparação de 1920, 1440, 1280, 1024, 768, 390 e 360; fim de página e live update de 768/390/360; `medicoes.json` com as medições por viewport, fronteiras e trajetória sticky. Testes: `node --test` no Windows — **33/33**. URL servida no Windows: `http://127.0.0.1:43180/` — **200 em checagem repetida**, com Manrope e imagem.
