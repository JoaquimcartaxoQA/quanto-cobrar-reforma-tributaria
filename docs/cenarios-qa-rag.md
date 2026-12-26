# CenÃ¡rios de Teste â€” Quanto Cobrar na Reforma TributÃ¡ria (Goten, via RAG-QA)

- **Gerados em:** 2026-12-22, pelo fluxo obrigatÃ³rio indexar â†’ buscar â†’ gerar â†’ validar citaÃ§Ãµes (skill `rag_cenarios_documentacao`).
- **Documento indexado:** `design-specs-quanto-cobrar-reforma-tributaria.pdf` (12 pÃ¡ginas, 30 trechos)
- **Assinatura do documento indexado:** `4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae`
- **Commit da spec:** registrado no README do repositÃ³rio do projeto (spec-fonte versionada junto do cÃ³digo).
- **Status:** aguardando revisÃ£o humana de Joaquim antes de qualquer uso externo.
- **Nota de processo:** duas primeiras tentativas de geraÃ§Ã£o (fronteira de data isolada; checklist isolado) foram rejeitadas pela validaÃ§Ã£o automÃ¡tica de citaÃ§Ã£o literal e uma retornou HTTP 503 do Gemini; as Ã¡reas foram regeneradas com pedidos reformulados e validadas. Nenhum cenÃ¡rio foi completado com suposiÃ§Ã£o.

## Motor de cÃ¡lculo por perfil e modos (T1â€“T4, fronteira de data)

Status da geraÃ§Ã£o: **fundamentado** Â· Assinatura: `4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae`

Lacunas declaradas: O perfil de Tecnologia nÃ£o possui reduÃ§Ã£o ou CNAEs definidos nas fontes, sendo necessÃ¡rio aguardar a definiÃ§Ã£o da classificaÃ§Ã£o tributÃ¡ria para completar os casos de teste deste perfil.

### CT-01 â€” CÃ¡lculo para Nutricionista (PF contribuinte) com lucro desejado

**precondicoes:** Perfil: Nutricionista; Regime: PF contribuinte; Data: a partir de 2027-03-01; Valor base: R$ 1.000,00

**esperado:** AlÃ­quota de 4,20%; Total ao cliente de R$ 1.042,00

> "T1 Nutricionista PF contribuinte, R$ 1.000,00 ReduÃ§Ã£o de 60% -> 4,20%; total ao cliente R$ 1.042,00" â€” pÃ¡gina 9, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Selecionar modo 'quanto cobrar para sobrar o lucro desejado' com reduÃ§Ã£o de 60%

**tipo:** positivo

### CT-02 â€” CÃ¡lculo para Personal Trainer com lucro desejado

**precondicoes:** Perfil: Personal trainer; Regime: PF contribuinte; Data: a partir de 2027-03-01; Valor base: R$ 1.000,00

**esperado:** AlÃ­quota de 7,35%; Total ao cliente de R$ 1.073,50

> "T2 Personal com reduÃ§Ã£o de 30%, R$ 1.000,00 7,35%; total R$ 1.073,50." â€” pÃ¡gina 9, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Selecionar modo 'quanto cobrar para sobrar o lucro desejado' com reduÃ§Ã£o de 30%

**tipo:** positivo

### CT-03 â€” CÃ¡lculo para Social Media no regime regular

**precondicoes:** Perfil: Social media; Regime: Regular; Data: a partir de 2027-03-01; Valor base: R$ 1.000,00

**esperado:** AlÃ­quota de 10,50%; Total ao cliente de R$ 1.105,00

> "T3 Social media no regime regular, R$ 1.000,00 Sem reduÃ§Ã£o -> 10,50%; total R$ 1.105,00" â€” pÃ¡gina 9, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Selecionar modo 'quanto cobrar para sobrar o lucro desejado' sem reduÃ§Ã£o

**tipo:** positivo

### CT-04 â€” CÃ¡lculo mantendo preÃ§o atual (trava de preÃ§o)

**precondicoes:** PreÃ§o final travado em R$ 1.000,00

**esperado:** Base do serviÃ§o de R$ 904,98 (padrÃ£o), R$ 931,53 (30% reduÃ§Ã£o), R$ 950,12 (50% reduÃ§Ã£o), R$ 959,69 (60% reduÃ§Ã£o)

> "T4 PreÃ§o final travado em R$ 1.000,00 Base do serviÃ§o: R$ 904,98 (padrÃ£o), R$ 931,53 (30%), R$ 950,12 (50%), R$ 959,69 (60%)" â€” pÃ¡gina 9, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Selecionar modo 'manter o preÃ§o atual e ver quanto sobra'

**tipo:** positivo

### CT-05 â€” ValidaÃ§Ã£o de fronteira de data

**precondicoes:** Mesmo caso de serviÃ§o simulado

**esperado:** Troca de regime conferida na mudanÃ§a de data

> "T6 Fronteira de data (DecisÃ£o 11) Mesmo caso em 2027-02-28 (regime vigente em 2026-12-31) vs. 2027-03-01 (IBS/CBS)" â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Comparar cÃ¡lculo em 2027-02-28 vs 2027-03-01

**tipo:** borda

## Trava de elegibilidade, mÃºltiplas fontes e inscriÃ§Ãµes (T7â€“T8)

Status da geraÃ§Ã£o: **fundamentado** Â· Assinatura: `4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae`

### CT-06 â€” Trava de elegibilidade para MEI/Nano em ocupaÃ§Ãµes nÃ£o permitidas

**precondicoes:** UsuÃ¡rio seleciona perfil de nutricionista, personal trainer ou social media.

**esperado:** O motor nÃ£o deve oferecer o regime MEI ou nanoempreendedor, pois estas ocupaÃ§Ãµes nÃ£o sÃ£o assumidas como tais pelos nomes dos perfis.

> "Personal/nutricionista/social media nÃ£o recebem MEI/nano pelo nome do perfil" â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)
> "MEI: sÃ³ para ocupaÃ§Ã£o permitida correspondente ao serviÃ§o real; personal, nutricionista e social media nÃ£o sÃ£o assumidos MEI/nano pelos nomes dos perfis" â€” pÃ¡gina 5, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Solicitar enquadramento como MEI ou nanoempreendedor.

**tipo:** negativo

### CT-07 â€” ValidaÃ§Ã£o de requisitos cumulativos para Nanoempreendedor

**precondicoes:** UsuÃ¡rio busca enquadramento como nanoempreendedor.

**esperado:** O sistema deve validar: 1. nÃ£o ser MEI; 2. receita bruta anual inferior a 50% do limite do MEI; 3. nÃ£o ter impedimentos do MEI; 4. exercer ocupaÃ§Ã£o permitida ao MEI.

> "nano sÃ³ com os quatro requisitos cumulativos (seÃ§Ã£o 5.2)" â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)
> "Nanoempreendedor â€” quatro requisitos cumulativos (pesquisa, seÃ§Ã£o 5): 1. nÃ£o ser MEI; 2. receita bruta anual inferior a 50% do limite do MEI; 3. nÃ£o ter impedimentos do MEI; 4. exercer ocupaÃ§Ã£o permitida ao MEI" â€” pÃ¡gina 5, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Verificar elegibilidade com base nos quatro requisitos cumulativos.

**tipo:** positivo

### CT-08 â€” CÃ¡lculo de elegibilidade com mÃºltiplas fontes de renda (T8)

**precondicoes:** UsuÃ¡rio possui mÃºltiplas fontes de renda (ex: serviÃ§o principal, palestras, aulas).

**esperado:** O motor deve somar todas as fontes para aplicar as travas de elegibilidade (nano/MEI/Simples).

> "Receita somando todas as fontes para as travas" â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)
> "A receita anual total soma todas as fontes para as travas de elegibilidade (nano/MEI/Simples)" â€” pÃ¡gina 6, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Informar receita bruta anual total somando todas as fontes.

**tipo:** positivo

### CT-09 â€” Aviso de mÃºltiplas inscriÃ§Ãµes (T8)

**precondicoes:** UsuÃ¡rio possui mais de uma ocupaÃ§Ã£o ou endereÃ§o.

**esperado:** O sistema deve exibir um aviso obrigatÃ³rio de que pode ser necessÃ¡ria mais de uma inscriÃ§Ã£o (CNPJ tÃ©cnico por ocupaÃ§Ã£o e por endereÃ§o).

> "aviso de mÃºltiplas inscriÃ§Ãµes por ocupaÃ§Ã£o/endereÃ§o no resultado" â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)
> "Aviso obrigatÃ³rio no resultado: quando houver mais de uma ocupaÃ§Ã£o/endereÃ§o, alertar que pode ser necessÃ¡ria mais de uma inscriÃ§Ã£o" â€” pÃ¡gina 6, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Simular o resultado do cÃ¡lculo.

**tipo:** positivo

### CT-10 â€” Trava de reduÃ§Ã£o percentual no DAS

**precondicoes:** UsuÃ¡rio seleciona regime MEI ou Simples Nacional.

**esperado:** O sistema deve impedir a aplicaÃ§Ã£o de reduÃ§Ã£o percentual sobre o DAS, mantendo o valor fixo ou a regra do Simples.

> "reduÃ§Ã£o percentual nunca aplicada ao DAS" â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)
> "Nunca aplicar reduÃ§Ã£o percentual (30/50/60%) sobre o DAS." â€” pÃ¡gina 5, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Tentar aplicar reduÃ§Ã£o percentual (30/50/60%) sobre o valor do DAS.

**tipo:** negativo

## Fluxo, resultado, checklist, compartilhamento e mÃ©tricas

Status da geraÃ§Ã£o: **fundamentado** Â· Assinatura: `4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae`

Lacunas declaradas: O nÃºmero de WhatsApp de destino, o texto exato da mensagem prÃ©-preenchida e o texto de compartilhamento ainda nÃ£o foram definidos/aprovados.

### CT-11 â€” Fluxo curto de 5 perguntas sem login

**precondicoes:** UsuÃ¡rio acessa o simulador via dispositivo mÃ³vel.

**esperado:** O sistema exibe o resultado da simulaÃ§Ã£o sem solicitar login ou dados de contato.

> "Sem login, sem pedir contato antes do resultado (DecisÃ£o 2). Fluxo curto funcionando no celular (DecisÃ£o 15)." â€” pÃ¡gina 7, seÃ§Ã£o (sem seÃ§Ã£o no trecho)
> "Fluxo curto de 5 perguntas funcionando no celular, sem login, resultado antes de pedir contato" â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Responder Ã s 5 perguntas essenciais: 1. Perfil/tipo de serviÃ§o, 2. Regime atual, 3. Receita anual, 4. Lucro desejado/preÃ§o atual, 5. Cliente PF ou PJ.

**tipo:** positivo

### CT-12 â€” ExibiÃ§Ã£o de imposto explÃ­cito no resultado

**precondicoes:** SimulaÃ§Ã£o concluÃ­da com sucesso.

**esperado:** Imposto exibido em R$ e %, com composiÃ§Ã£o detalhada (CBS/IBS separados, reduÃ§Ã£o e motivo), e estimativas separadas para IR/INSS/ISS.

> "Resultado com imposto explÃ­cito em R$ e %, com composiÃ§Ã£o (CBS/IBS separados, reduÃ§Ã£o e motivo), IR/INSS/ISS como estimativas separadas ajustÃ¡veis." â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Visualizar a seÃ§Ã£o de impostos no resultado.

**tipo:** positivo

### CT-13 â€” Checklist de formalizaÃ§Ã£o no resultado

**precondicoes:** SimulaÃ§Ã£o concluÃ­da.

**esperado:** ExibiÃ§Ã£o do checklist de formalizaÃ§Ã£o por ocupaÃ§Ã£o, com premissas visÃ­veis e aviso de 'confirme na prefeitura/com contador'.

> "Checklist de formalizaÃ§Ã£o "o que fazer agora" por ocupaÃ§Ã£o, com premissas visÃ­veis e "confirme na prefeitura/com contador"" â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Verificar a seÃ§Ã£o de prÃ³ximos passos.

**tipo:** positivo

### CT-14 â€” Funcionalidade dos botÃµes de compartilhamento e PDF

**precondicoes:** Resultado da simulaÃ§Ã£o exibido na tela.

**esperado:** WhatsApp abre com mensagem prÃ©-preenchida editÃ¡vel; compartilhar exibe texto pronto com link; PDF gera resumo com premissas, versÃ£o do pacote de regras e data.

> "TrÃªs botÃµes funcionando de verdade: WhatsApp (mensagem prÃ©-preenchida editÃ¡vel), compartilhar (texto pronto + link) e PDF do resumo." â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)
> "Baixar/imprimir o resumo da simulaÃ§Ã£o em PDF, para guardar ou mostrar ao contador â€” incluindo premissas, versÃ£o do pacote de regras e data" â€” pÃ¡gina 9, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Clicar nos botÃµes de WhatsApp, compartilhar e PDF.

**tipo:** positivo

### CT-15 â€” Coleta de mÃ©tricas anÃ´nimas

**precondicoes:** UsuÃ¡rio interage com o simulador.

**esperado:** O sistema registra mÃ©tricas de uso (simulaÃ§Ãµes, cliques, compartilhamentos) sem capturar dados pessoais ou financeiros.

> "MÃ©tricas somente anÃ´nimas de uso (simulaÃ§Ãµes por perfil, cliques no WhatsApp, compartilhamentos), sem dado pessoal ou financeiro." â€” pÃ¡gina 10, seÃ§Ã£o (sem seÃ§Ã£o no trecho)

**acao:** Realizar simulaÃ§Ãµes e interagir com botÃµes.

**tipo:** positivo

---
Total: 15 cenÃ¡rios fundamentados, todos com citaÃ§Ã£o literal validada pelo cÃ³digo do RAG-QA.

---

## Nota de cobertura complementar — 2026-12-22 (Goten)

Os 15 cenários acima, gerados via RAG-QA com citações literais e a
assinatura registrada no topo, permanecem inalterados. Na auditoria de
cobertura de 2026-12-22 (pedido de Joaquim: executar com Playwright
todas as profissões/opções e valores válidos, inválidos e de fronteira),
eles foram complementados — sem substituir a fundamentação RAG — por:

- **145 testes automatizados do motor/contratos** (`node --test`; eram
  33), incluindo a matriz 4 perfis × regimes ofertáveis × 2 modos ×
  cliente PF/PJ em `tests/cobertura-matriz.test.js`;
- **200 casos E2E Playwright** dirigindo a UI (`testes-e2e/`, grupo
  `matriz` com 4 perfis × 7 regimes × 2 modos × cliente PF/PJ, mais
  serviços, fronteiras, fontes, inválidos, refinamento, crédito do
  cliente, checklist, ações, Nova simulação e responsividade-spot);
- a **matriz de cobertura** em `docs/matriz-cobertura-testes.md`, com o
  que continua descoberto e por quê (lacunas `[FALTA]` da spec §14.2
  viram abstenção declarada; nenhum valor esperado foi inventado).

Fontes complementares declaradas: decisões de Joaquim de 2026-12-22
posteriores à spec (layout duas colunas, exemplo pré-preenchido, live
update, identidade visual e botão Nova simulação — que desde a
correção de 2026-12-22 zera tudo de verdade, sem restaurar o exemplo)
e os cenários de
responsividade R1–R14 em `docs/cenarios-responsividade-layout.md`.
Nesses pontos há abstenção quanto à spec, sem citação literal inventada.
