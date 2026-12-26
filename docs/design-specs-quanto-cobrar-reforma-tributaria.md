# Quanto Cobrar na Reforma Tributária — Documento de Design e Specs do MVP

- **Autora:** Bulma (P.O.), software house de Joaquim Cartaxo
- **Data:** 2026-12-22
- **Status:** aguardando aprovação de Joaquim. Nenhum código autorizado antes dessa aprovação.
- **Origem:** entrevista de brainstorming Superpowers encerrada em 2026-12-22, com 15 decisões aprovadas (várias via card Aprovar/Negar no painel Dev/QA).
- **Fontes deste documento:**
  1. Checkpoint da entrevista com as 15 decisões aprovadas (`hidden_files/checkpoint-entrevista-2026-12-22.md`).
  2. Pesquisa tributária e plano de 2026-12-21 (`calculadora-reforma-tributaria-autonomos-pesquisa-e-plano.md`) — documento de trabalho, não parecer contábil nem jurídico.
  3. Brief de atualização STF de 2026-12-22 (`brief-retomada-10h.md`).
- **Regra de leitura:** onde este documento cita "Decisão N", o item vem de decisão aprovada por Joaquim. Onde cita a pesquisa, é premissa tributária a confirmar. Lacunas estão marcadas como **[FALTA]** — abstenção declarada, nunca dado inventado.

---

## 1. Objetivo, público e posicionamento

### 1.1 Objetivo
Ajudar autônomos e profissionais liberais a responder, sem complicação: **quanto cobrar pelo serviço na Reforma Tributária para manter ou aumentar o lucro**, enxergando o imposto de forma explícita e sabendo **o que fazer agora** para se formalizar (Decisões 3, 8 e 10).

### 1.2 Nome e subtítulo (Decisão 12)
- **Nome:** Quanto Cobrar na Reforma Tributária
- **Subtítulo:** Calculadora gratuita para autônomos e profissionais liberais precificarem sem perder lucro.
- Nome prático, de entendimento imediato. **Não é para virar produto/marca depois** (Decisão 12).

### 1.3 Público do MVP (Decisão 1)
Quatro perfis iniciais de regras, num motor único:
1. Personal trainer / profissional de educação física
2. Nutricionista
3. Social media / marketing digital
4. Tecnologia — software, Q.A., IA e automação (inclui a precificação dos serviços freelance e soluções do próprio Joaquim)

Preocupação registrada na entrevista (Decisão 4): quem ganha cerca de **R$ 5–7 mil/mês** e casos "high level" com várias fontes de receita (ex.: Ivano Paulo).

### 1.4 Posicionamento
- **Simulador educacional de precificação na Reforma Tributária** (pesquisa, seção 10). Não é "calculadora oficial", não promete "zero surpresa" com a Receita e **não é aconselhamento jurídico nem contábil**.
- **Isca qualificada** para o diagnóstico e os serviços de Joaquim (Decisão 2): gratuita e pública, sem login, **resultado entregue antes de pedir qualquer contato**.
- Promessa honesta (pesquisa, seção 10): "descubra quanto cobrar, o que muda no seu regime e quais pontos confirmar com seu contador antes de fechar preço".
- A camada de valor é a tradução que falta nos repositórios oficiais: regime + profissão + serviço + cliente + lucro desejado → preço compreensível, com premissas visíveis e alertas de enquadramento (pesquisa, seção 1).

### 1.5 Relação com os repositórios da Receita Federal (pesquisa, seção 2)
- A Receita publicou em novembro de 2026 três repositórios públicos (Portaria Cotec nº 342/2026, licença MIT): `calculadora-rtc-regime-regular`, `calculadora-rtc-simples-nacional` e `calculadora-rtc-gerador-danfse`.
- São motor técnico de cálculo de CBS/IBS/Imposto Seletivo para integração a sistemas de faturamento — **não** calculadora pronta para o autônomo precificar.
- Limites que a spec respeita: publicação não garante suporte, manutenção nem efeito normativo do código; a ferramenta oficial não decide enquadramento (CST, cClassTrib, NBS/CNAE, regime e natureza real do serviço entram como dados); classificação errada produz conta precisa sobre premissa errada; não emite nota nem faz sozinha a apuração do período.
- **Uso no MVP:** referência/oráculo de validação dos casos de regime regular e Simples. Numa fase posterior, avaliar backend para conferir CST/cClassTrib. **Nunca prometer "cálculo oficial garantido pela Receita".**

---

## 2. Escopo do MVP e fora de escopo

### 2.1 Dentro do escopo
- Motor único de cálculo com quatro perfis de regras (Decisão 1).
- Seis regimes comparáveis (Decisão 4): MEI, nanoempreendedor, pessoa física contribuinte (CNPJ técnico), Simples dentro do DAS, Simples híbrido, Lucro Presumido/regime regular — com trava de elegibilidade.
- Módulo de várias fontes de renda (Decisão 4) com aviso de múltiplas inscrições (Decisão 10b).
- Dois modos de cálculo (Decisão 3), imposto explícito em R$ e % com composição (Decisões 3 e 8).
- Resultado "o que fazer agora" com checklist de formalização por ocupação (Decisão 10a).
- Comparação PF vs. PJ/regimes com custo completo (Decisão 10c).
- Fluxo curto de 5 perguntas + refinamento opcional (Decisão 7).
- Compartilhamento/exportação: WhatsApp, compartilhar, PDF (Decisões 6 e 13).
- Métricas anônimas de uso (Decisão 14).
- Site estático, motor no navegador, pacotes de regras versionados (Decisão 5), publicação em GitHub Pages (Decisão 9).

### 2.2 Fora de escopo (explicitamente)
- **Pedreiro e pintor de parede:** ficam para depois, se Joaquim quiser (Decisão 1). Ver observação sobre casos de teste na seção 12.3.
- **Guia jurídico:** o checklist orienta e manda confirmar; não vira orientação jurídica (Decisão 10).
- **Novos perfis de profissão** além dos quatro (Decisão 10).
- **Login e backend** no MVP (Decisões 2 e 5). Sem formulário, sem armazenar dados do visitante no site (Decisão 6).
- **Virar produto/marca** (Decisão 12) e domínio próprio antes de validar uso real (Decisão 9).
- **Simulação de 2029–2033 como se fosse regra fechada:** alíquotas futuras não definidas; se um dia entrar, rotulada como cenário hipotético (pesquisa, seção 3). O ano útil do MVP é **2027**.
- Emissão de nota fiscal, apuração do período e decisão de enquadramento pela ferramenta (pesquisa, seção 2).

---

## 3. Premissas tributárias de 2027 (da pesquisa — a confirmar)

> Tudo nesta seção vem da pesquisa de 2026-12-21 e deve ser relido contra a legislação consolidada antes da implementação (pesquisa, seção 12). Não é parecer contábil/jurídico.

### 3.1 Linha do tempo relevante
- **2026:** ano de teste/calibragem — CBS 0,9% e IBS 0,1% nos documentos, com regras de compensação/dispensa conforme obrigações acessórias.
- **2027:** CBS entra de verdade e substitui PIS/Cofins; Imposto Seletivo entra; IPI vai a zero, exceto Zona Franca de Manaus; IBS fica em 0,1% (0,05% estadual + 0,05% municipal) em 2027 e 2028; ISS e ICMS continuam.
- **2029–2032:** transição ICMS/ISS → IBS (10%, 20%, 30%, 40%), com redução correspondente de ICMS/ISS.
- **2033:** ICMS, ISS e IPI extintos; novo modelo integral.

### 3.2 Data de vigência da cobrança — atualização STF (brief de 2026-12-22)
- Em **2026-12-21**, o ministro Dias Toffoli homologou acordo nas **ADIs 8.053 e 8.071** adiando o início da cobrança da CBS, das novas alíquotas do IBS e do Imposto Seletivo de **2027-01-01 para 2027-03-01**, com efeito imediato.
- **Janeiro e fevereiro de 2027:** permanece o regime vigente em 2026-12-31 (PIS/Cofins etc. seguem; CBS/IBS em teste). **Não é suspensão de imposto.**
- O ministro Flávio Dino pediu destaque na noite de 2026-12-21 e interrompeu o julgamento virtual de referendo; a análise será reiniciada no **plenário físico, sem data definida**. A decisão monocrática de Toffoli **continua valendo** até decisão contrária.
- **Decisão 11:** não esperar o referendo. A premissa de trabalho é **2027-03-01**, protegida pela arquitetura da seção 9 (data como dado versionado).

### 3.3 Alíquotas de 2027 usadas na simulação
- Resolução do Senado Federal nº 61/2026: alíquota de referência da CBS de 2027 = **10,5%**. Pela LC 214/2025, em 2027–2028 a CBS é reduzida em 0,1 ponto → CBS padrão cobrada de **10,4%**. Somando o IBS de **0,1%**, o total padrão é **10,5% por fora**.
- CBS/IBS são calculados **por fora**: não entram na própria base. Até 2032, ICMS, ISS, PIS e Cofins também ficam fora da base de IBS/CBS. Há controvérsia sobre IBS/CBS entrarem na base do ISS/ICMS na transição — a calculadora deixa o ISS como campo próprio e sinaliza a premissa.

| Tratamento do serviço | Redução | CBS 2027 | IBS 2027 | Total por fora |
|---|---:|---:|---:|---:|
| Padrão, sem redução | 0% | 10,40% | 0,10% | **10,50%** |
| Profissões do art. 127 | 30% | 7,28% | 0,07% | **7,35%** |
| Construção civil do regime específico, quando aplicável | 50% | 5,20% | 0,05% | **5,25%** |
| Saúde/educação desportiva e outros com redução de 60%, quando aplicável | 60% | 4,16% | 0,04% | **4,20%** |

Exemplo — serviço de **R$ 1.000,00 antes de IBS/CBS**:

| Tratamento | IBS+CBS | Total ao cliente |
|---|---:|---:|
| Padrão (10,50%) | R$ 105,00 | R$ 1.105,00 |
| Redução de 30% (7,35%) | R$ 73,50 | R$ 1.073,50 |
| Redução de 50% (5,25%) | R$ 52,50 | R$ 1.052,50 |
| Redução de 60% (4,20%) | R$ 42,00 | R$ 1.042,00 |

Se o preço final estiver travado em R$ 1.000,00, a base do serviço cai para **R$ 904,98** (padrão), **R$ 931,53** (30%), **R$ 950,12** (50%) e **R$ 959,69** (60%). Essa erosão da base é a "surpresa" que o resultado precisa mostrar.

### 3.4 Fórmulas-base (pesquisa, seção 9)
- `total_ao_cliente = valor_do_servico × (1 + aliquota_ibs_cbs_efetiva)`
- `valor_do_servico = preco_final / (1 + aliquota_ibs_cbs_efetiva)`
- `resultado_antes_ir_inss = valor_do_servico − custos_diretos − iss − taxas_pagamento − outros_custos`
- Créditos de IBS/CBS de compras entram como **redução do imposto a recolher** no regime regular, não como receita. O resultado mostra separadamente: imposto destacado, crédito estimado e imposto líquido estimado.
- **Lucro-alvo por simulação iterativa**, nunca gross-up simplista somando IR/INSS: IR é progressivo e depende de deduções; INSS tem teto e depende de quem paga; Simples depende de receita acumulada, anexo e Fator R. O motor testa preço, aplica as regras do regime, compara o lucro líquido estimado e ajusta até atingir o alvo, sempre exibindo as premissas.

### 3.5 O que não some (pesquisa, seção 8)
A reforma do consumo não apaga os outros tributos do autônomo:
- **IRPF/carnê-leão:** continua para PF, tabela progressiva, deduções/livro-caixa. Fontes de dezembro/2026 citam isenção até R$ 5 mil/mês e redução parcial até R$ 7.350 (Lei 15.270/2025) — **confirmar a tabela vigente na implementação [FALTA]**.
- **INSS:** PF contribuinte individual em regra recolhe 20% sobre a remuneração até o teto quando atende PF; empresa contratante retém 11% em situações próprias. No Simples, pró-labore e folha mudam a conta e o Fator R.
- **ISS:** continua em 2027–2028, cai na transição 2029–2032, some em 2033. Para PF pode ser valor fixo municipal; para empresa, percentual conforme município e regime.
- **Custos de conformidade:** nota fiscal, cadastro, contador, sistema, tempo administrativo, capital de giro.
- **Split payment:** segregação de IBS/CBS na liquidação financeira prevista em lei, com implantação gradual/facultativa antes da obrigatoriedade segundo as fontes de dezembro/2026 (fase B2B indicada para o 2º semestre de 2027, obrigatoriedade indicada para 2028, dependente de ato conjunto). Alerta de fluxo de caixa no resultado: **imposto destacado não é dinheiro livre do prestador**.

---

## 4. Perfis de regras (Decisão 1)

Regra geral aprovada: **classificação ambígua não espera contador** — cenário principal **conservador** + cenário **alternativo**, com premissas visíveis. Validação posterior do contador atualiza os pacotes de regras versionados sem reescrever o motor (Decisão 1). A entrada fala a língua de cada profissão, para a pessoa se reconhecer em segundos (Decisão 10).

### 4.1 Personal trainer / educação física
- **MEI/nano:** não aparece como ocupação MEI; pela leitura atual da pesquisa, **não é nano só por faturar pouco**. A trava de elegibilidade não deve oferecer MEI/nano a este perfil sem correspondência real com ocupação permitida.
- **Redução provável:** **30%** (art. 127, X) quando o serviço estiver vinculado à habilitação e fiscalização do conselho → total de **7,35%** em 2027 no regime regular/PF contribuinte. **Cenário conservador = 30%.**
- **Cenário alternativo com alerta:** **60%** (4,20%) somente se o serviço for educação desportiva classificada na NBS 1.2205.12.00 (ex.: instrução em natação, artes marciais, ioga). Acompanhamento de treino, aula de modalidade e plano/acesso de academia **não são automaticamente equivalentes**; musculação/acesso à academia pode cair no padrão conforme o serviço.
- **Pergunta de classificação no fluxo:** tipo de serviço — acompanhamento/orientação de treino, aula de modalidade esportiva, acesso/plano de academia, consultoria online. Nunca assumir 60% automaticamente.

### 4.2 Nutricionista
- **MEI/nano:** não é MEI; pela leitura atual, não é nano. Profissão regulamentada fora do MEI não recebe a dispensa de receita abaixo de R$ 55 mil, qualquer que seja o faturamento (confirmado na análise do Reel de CNPJ técnico registrada no checkpoint).
- **Redução:** **60%** — serviços de nutrição no Anexo III da LC 214/2025, item 22, NBS 1.2301.99.00 → total de **4,20%** em 2027 no regime regular/PF contribuinte.
- **No Simples dentro do DAS:** a redução de 60% não muda a tabela; o **Fator R** continua decisivo.

### 4.3 Social media / marketing digital
- **MEI/nano:** não há ocupação MEI com esse nome; **não assumir MEI nem nano** sem corresponder de fato a uma ocupação permitida.
- **Redução:** em regra, **sem redução específica** → padrão de **10,50%** no regime regular em 2027, salvo serviço específico com outro tratamento.
- **CNAEs citados na pesquisa:** 7319-0/99, 7319-0/02 e 7311-4/00. No Simples, pode depender de Fator R: Anexo III com folha/pró-labore ≥ 28% da receita, ou Anexo V abaixo disso, conforme o CNAE.
- **Cliente importa:** empresa do regime regular valoriza o crédito de IBS/CBS destacado; cliente pessoa física não recupera imposto. A comparação de regimes deve refletir isso.
- **Classificação a confirmar [FALTA]:** fronteira entre gestão de redes, publicidade, produção de conteúdo e consultoria, e o CNAE real de cada caso.

### 4.4 Tecnologia — software, Q.A., IA e automação
- Perfil criado para a precificação dos serviços freelance e soluções do próprio Joaquim, além de profissionais de tecnologia em geral (Decisão 1).
- A pesquisa de 2026-12-21 **não cobre** a classificação tributária deste perfil. Portanto:
  - **[FALTA]** Redução aplicável (se houver), CNAEs típicos, enquadramento no Simples (anexo/Fator R) e elegibilidade a MEI/nano por ocupação correspondente — nada disso consta das fontes e **não será inventado nesta spec**.
  - **Premissa provisória de trabalho, a validar com contador antes de divulgar:** cenário conservador = **padrão sem redução (10,50% em 2027)** no regime regular/PF contribuinte, com premissa visível no resultado indicando que a classificação deste perfil está em confirmação. Se a validação apontar redução ou tratamento diverso, corrige-se o pacote de regras, não o motor.

### 4.5 Perfis adiados (fora do MVP, registrados para não se perderem)
- **Pedreiro** (CNAE 4399-1/03) e **pintor de parede** (CNAE 4330-4/04): ocupações MEI, possível nano se todos os requisitos forem cumpridos. Redução de 50% (5,25%) somente para construção civil enquadrada no regime específico de bens imóveis (arts. 252 e 261) e no regime regular — nunca automaticamente para reparo/manutenção. Material com nota pode gerar crédito no regime regular; mão de obra pura tem pouco crédito. Entram depois, se Joaquim quiser (Decisão 1).

---

## 5. Regimes, elegibilidade e várias fontes de renda (Decisão 4)

### 5.1 Regimes do MVP
1. **MEI** — valor fixo mensal do DAS-MEI, que passa a incluir parcelas fixas de IBS/CBS a partir de 2027. Não pode optar pelo regime regular de IBS/CBS. Crédito do cliente limitado à lógica do Simples/MEI. **Nunca aplicar redução percentual (30/50/60%) sobre o DAS.**
2. **Nanoempreendedor** — não é contribuinte de IBS/CBS; dispensado de CNPJ e de documento fiscal de IBS/CBS até 2028-12-31, salvo se optar pelo regime regular. Não isenta IRPF nem INSS. Não gera crédito para cliente empresa.
3. **Pessoa física contribuinte** — paga IBS/CBS por fora conforme a redução do serviço, mais IR (carnê-leão/retido), INSS de contribuinte individual e ISS municipal quando aplicável. Precisa de **CNPJ técnico** e documento fiscal, sem virar empresa (seção 5.3). Pode aproveitar créditos de compras ligadas à atividade no regime regular, conforme regras e documentos. É o caso em que a CBS é custo novo, porque PF não pagava PIS/Cofins.
4. **Simples Nacional dentro do DAS** — IBS/CBS entram na guia única. Em 2027, para muitas atividades, muda a repartição interna sem necessariamente subir a alíquota nominal nas primeiras faixas; tabela/anexo e Fator R continuam mandando. Não apropria créditos de IBS/CBS; cliente do regime regular credita só o montante recolhido pelo Simples.
5. **Simples Nacional híbrido** — continua no Simples para os demais tributos, mas apura IBS/CBS por fora, no regime regular, com débitos e créditos. Pode ser melhor vendendo para empresas que aproveitam crédito cheio e para quem tem compras creditáveis; pode ser pior vendendo para pessoa física, porque a alíquota por fora aparece no preço final. Opção semestral com janelas próprias; para o 1º semestre de 2027, a janela citada nas fontes encerrou em 2026-10-30, com cancelamento até 2026-12-20 e nova janela prevista para março/2027 — **confirmar janelas vigentes na implementação [FALTA]**.
6. **Lucro Presumido / regime regular** — CBS substitui PIS/Cofins em 2027; IBS/CBS destacados por fora, com créditos; ISS continua até a transição. Para serviços sem redução, o salto de PIS/Cofins embutidos para CBS de 10,4% por fora exige repricing e conversa com o cliente, especialmente B2C.

### 5.2 Trava de elegibilidade (obrigatória)
O motor **não oferece** regime para o qual o perfil não é elegível; quando a elegibilidade depende de dado não informado, mostra "confirmar" em vez de assumir.

- **Nanoempreendedor — quatro requisitos cumulativos** (pesquisa, seção 5):
  1. não ser MEI;
  2. receita bruta anual inferior a 50% do limite do MEI;
  3. não ter impedimentos do MEI;
  4. exercer ocupação permitida ao MEI (Anexo XI da Resolução CGSN nº 140/2018).
  - Em 2026: metade do teto de R$ 81 mil = menos de **R$ 40.500/ano**. Para 2027, a LC 238/2026 prevê teto do MEI de **R$ 110 mil** e nano abaixo de **R$ 55 mil/ano**, mas a ampliação é **condicionada à previsão orçamentária** — tratar R$ 55 mil como **premissa de 2027 a confirmar**, nunca promessa absoluta. Os limites vivem no pacote de regras versionado, com fonte e data.
  - **Armadilha central:** ganhar pouco não basta. Ocupação fora da lista do MEI = fora da exceção do nano, mesmo faturando pouco. Profissão regulamentada fora do MEI não recebe a dispensa dos R$ 55 mil em nenhum faturamento.
- **MEI:** só para ocupação permitida correspondente ao serviço real; personal, nutricionista e social media não são assumidos MEI/nano pelos nomes dos perfis (seção 4).
- **Simples (DAS ou híbrido):** depende de receita acumulada de 12 meses, anexo e Fator R — dados do refinamento opcional (seção 8). Sem esses dados, o resultado declara a premissa usada.
- **[FALTA]** Tabelas do Simples de 2027, repartição interna do DAS e valores do DAS-MEI de 2027 não constam das fontes; entram no pacote de regras quando confirmadas nas fontes oficiais. Enquanto não confirmados, o motor não inventa valor: exibe a estrutura e marca o número como premissa a confirmar.

### 5.3 Pessoa física contribuinte e CNPJ técnico
- A LC 214/2025 considera contribuinte quem fornece bens ou serviços de forma habitual ou profissional, mesmo sem empresa aberta.
- A pessoa física contribuinte precisa de inscrição no CNPJ como pessoa física com atividade econômica — o **CNPJ técnico** (natureza jurídica 413-8, conforme a análise registrada no checkpoint) — e de documento fiscal. Isso **não cria empresa**: CPF, carnê-leão/IR e INSS continuam nas regras da pessoa física.
- A inscrição é **por ocupação e por endereço**; a mesma pessoa pode ter mais de uma (ver seção 5.4).
- Cliente no regime regular pode tomar crédito do IBS/CBS destacado, condicionado ao pagamento; cliente pessoa física não.
- **Conflito de datas entre fontes (declarado):** a pesquisa de 2026-12-21 diz "a partir de 01/01/2027" para a exigência de CNPJ técnico/documento fiscal da PF contribuinte; o brief STF de 2026-12-22 adia a **cobrança** de CBS/novas alíquotas do IBS/Imposto Seletivo para 2027-03-01, sem afirmar o que acontece com a obrigação cadastral/documental em jan–fev/2027. **[FALTA]** Confirmar se a inscrição no CNPJ técnico e a emissão de documento com destaque valem desde janeiro/2027 ou acompanham o adiamento para março. Até confirmar, o checklist (seção 7) apresenta a providência sem cravar a data de janeiro como obrigação de cobrança.

### 5.4 Módulo de várias fontes de renda (Decisão 4) + aviso de múltiplas inscrições (Decisão 10b)
- Fontes contempladas: serviço principal, palestras, aulas, cursos e livros.
- A receita anual total **soma todas as fontes** para as travas de elegibilidade (nano/MEI/Simples) — é a pergunta 3 do fluxo curto (seção 8).
- **Aviso obrigatório no resultado:** quando houver mais de uma ocupação/endereço, alertar que pode ser necessária **mais de uma inscrição** (CNPJ técnico por ocupação e por endereço), com premissas visíveis e orientação de confirmar na prefeitura/com contador.
- **[FALTA]** Tratamento tributário específico de cada fonte (ex.: livro, curso gravado, palestra) não consta das fontes; no MVP, cada fonte entra com o perfil/regime declarado pelo usuário e premissa visível, sem alíquota inventada por tipo de fonte.

---

## 6. Modos de cálculo e apresentação do resultado (Decisões 3, 8 e 10c)

### 6.1 Modos
1. **Principal — "quanto cobrar para sobrar o lucro desejado":** o usuário informa o lucro que quer que sobre; o motor calcula por simulação iterativa (seção 3.4) o preço a cobrar.
2. **Secundário — "manter o preço atual e ver quanto sobra":** o usuário informa o preço atual; o resultado mostra a erosão da base e o lucro estimado, incluindo o efeito de absorver o imposto sem reajustar.

### 6.2 Imposto sempre explícito
- IBS/CBS e o regime escolhido estão no centro do cálculo (Decisão 8). A finalidade é tornar o imposto visível quando o documento fiscal o expõe, para o profissional precificar mantendo ou aumentando o lucro.
- O resultado mostra, **em destaque**: imposto em **reais e percentual**, com **composição** (CBS e IBS separados, redução aplicada e por quê).
- Quando houver créditos estimados: imposto destacado, crédito estimado e imposto líquido estimado, separados (seção 3.4).
- **IR, INSS e ISS:** estimativas **separadas, opcionais e ajustáveis**, com premissas visíveis (Decisão 8). Nunca somados ao IBS/CBS como se fossem um imposto só.
- **Alerta de formalização/documento fiscal** faz parte do resultado (Decisões 8 e 10a), junto do alerta de fluxo de caixa do split payment quando aplicável (seção 3.5).

### 6.3 Comparação de cenários e de regimes
- Cenários mínimos (pesquisa, seção 10): manter preço atual, repassar o imposto, absorver o imposto, trocar de regime.
- **Comparação PF vs. PJ/regimes com custo completo** (Decisão 10c): patronal, pró-labore e contabilidade entram na conta; **nunca apenas a alíquota do DAS**. Exemplo registrado na análise do Reel: advocacia no Anexo IV com patronal de 20% sobre pró-labore por fora e 11% do sócio — citado como ilustração do princípio, não como regra dos quatro perfis do MVP.
- A comparação considera o **tipo de cliente** (PF não recupera imposto; empresa do regime regular valoriza crédito; empresa do Simples credita só o recolhido) — decisivo entre Simples dentro do DAS e híbrido.
- **[FALTA]** Percentuais e valores padrão de patronal, pró-labore e contabilidade por perfil/regime não constam das fontes; entram como campos ajustáveis do refinamento, com premissa declarada, sem padrão inventado apresentado como regra.

### 6.4 Saídas mínimas do resultado
1. Enquadramento provável e alertas: nano sim/não/confirmar, MEI possível ou não, CNPJ técnico, nota fiscal.
2. Alíquota IBS/CBS de 2027 usada e por que foi escolhida (redução, cenário conservador/alternativo).
3. Preço sugerido ao cliente, imposto destacado, valor que fica para o serviço e lucro estimado antes/depois de IR/INSS quando houver dados.
4. Comparação de cenários/regimes (seção 6.3).
5. Checklist "o que fazer agora" (seção 7) e perguntas para o contador.
6. Memória de cálculo exportável/compartilhável, com data, **versão do pacote de regras** e fontes/premissas.
7. **Premissa de data visível** (seção 9.3) e resultado separado por período quando a simulação cruzar a vigência.

---

## 7. Resultado "o que fazer agora" — checklist de formalização (Decisão 10a)

O resultado responde duas perguntas: **quanto cobrar** e **o que fazer agora**. O checklist é parte principal do resultado, não rodapé.

### 7.1 Conteúdo do checklist (por ocupação/perfil)
Para o perfil/regime simulado, listar as providências aplicáveis, por exemplo para PF contribuinte:
1. Inscrição no **CNPJ técnico** na Receita Federal (cadastro da pessoa física com atividade econômica; não cria empresa).
2. **Inscrição municipal** na prefeitura.
3. Emissão de **NFS-e com destaque de IBS/CBS**.
4. **Guardar protocolos e comprovantes** de cada etapa.
5. Quando houver várias ocupações/endereços/fontes: aviso de **múltiplas inscrições** (seção 5.4).

Para MEI/nano/Simples, o checklist mostra as providências e alertas próprios do regime (limite anual, DAS, documento fiscal, janelas de opção quando aplicável), sempre derivados das fontes — sem passo inventado.

### 7.2 Guardrails do checklist
- **Premissas visíveis** em cada item e orientação expressa: **"confirme na prefeitura/com contador"**.
- **Não é aconselhamento jurídico** nem guia jurídico (Decisão 10); é orientação prática de próximos passos com abstenção declarada onde a fonte não cobre.
- Data de vigência exibida conforme a premissa vigente do pacote de regras (seções 3.2 e 9.3), incluindo a lacuna declarada sobre jan–fev/2027 (seção 5.3).

---

## 8. Fluxo de uso (Decisão 7)

### 8.1 Entrada
- A entrada fala a **língua de cada profissão** (Decisão 10): a pessoa se reconhece em segundos pelo perfil e pelo tipo de serviço que vende, não por jargão tributário.
- Sem login, sem pedir contato antes do resultado (Decisão 2). Fluxo curto funcionando no **celular** (Decisão 15).

### 8.2 Cinco perguntas essenciais (antes do resultado)
1. **Perfil e tipo de serviço** (inclui a pergunta de classificação do perfil, ex.: tipo de serviço do personal — seção 4.1).
2. **Regime atual ou "não sei"** — "não sei" é resposta válida; o motor trabalha com enquadramento provável e premissas visíveis.
3. **Receita anual total**, somando todas as fontes (seção 5.4).
4. **Lucro desejado ou preço atual**, conforme o modo escolhido (seção 6.1).
5. **Cliente pessoa física ou empresa** (e, sendo empresa, o regime dela quando souber — afeta crédito e comparação).

### 8.3 Refinamento opcional (depois do primeiro resultado)
Custos e ajustes finos entram só depois que a pessoa já viu um resultado:
- custos mensais/diretos, material com nota (crédito potencial), aluguel, ferramentas;
- taxas de cartão/Pix/boleto;
- município/ISS estimado;
- folha/pró-labore para Fator R e receita acumulada de 12 meses (Simples);
- patronal, pró-labore e contabilidade para a comparação PF vs. PJ (seção 6.3);
- estimativas ajustáveis de IR/INSS/ISS (seção 6.2).
- **[FALTA]** Valores padrão de refinamento (ex.: ISS típico, custo de contabilidade) não constam das fontes; campos nascem vazios ou com premissa declarada e editável, nunca com padrão silencioso.

---

## 9. Arquitetura (Decisões 5 e 11; brief STF)

### 9.1 Abordagem aprovada
- **Site estático**, **motor de cálculo no navegador**, **regras em pacotes versionados**, **sem login e sem backend no MVP** (Decisão 5).
- Motor de regras próprio, versionado por ano e por perfil/serviço, com testes automatizados; tabelas de alíquotas, reduções, limites e datas como **dados versionados**, não espalhados pelo código (pesquisa, seção 10).
- Repositórios da Receita como oráculo de validação (seção 1.5); backend com a API oficial é avaliação de fase posterior, fora do MVP.
- Cada resultado carrega: premissas, fonte, versão do pacote de regras, nível de confiança e itens "confirmar com contador".
- Sem coletar dado sensível; contato só depois do resultado e por iniciativa do visitante (WhatsApp, seção 10).

### 9.2 Data de vigência como dado, nunca hard-coded
- A data de início da cobrança é **dado do pacote de regras versionado** (ex.: `vigencia_cobranca: 2027-03-01`, com fonte e data da decisão), trocável **sem tocar no motor** se o referendo do STF mudar o quadro (brief STF; Decisão 11).
- O mesmo vale para alíquotas, reduções, tetos MEI/nano e tabelas: mudam no pacote, com nova versão, sem reescrever lógica.

### 9.3 Resultado separado por período e premissa visível
- Simulação para serviço em **janeiro–fevereiro/2027** usa o regime vigente em 2026-12-31; **a partir de março/2027**, IBS/CBS conforme as alíquotas da seção 3.3. Sem isso, o profissional precifica janeiro com imposto que ainda não cobra — ou março sem ele.
- **Premissa de data visível no resultado**, no espírito do texto do brief: "Cobrança IBS/CBS a partir de 1º/3/2027 (acordo homologado em 21/12/2026; referendo no plenário físico pendente, sem data)".
- **[FALTA]** Regras detalhadas do período jan–fev/2027 para cada regime (ex.: destaque em documento, PIS/Cofins de quem já recolhia) não estão detalhadas nas fontes além de "permanece o regime vigente em 31/12/2026"; o motor não inventa a conta desse período — apresenta o período com a premissa declarada até a regra ser confirmada.

### 9.4 Publicação (Decisão 9)
- **Repositório próprio no GitHub Pages**, com link limpo para compartilhar.
- **Domínio próprio somente depois de validar uso real.**
- **[FALTA]** Nome do repositório e URL final ainda não definidos; definir na etapa de plano, sem bloquear esta spec.

### 9.5 Spec-fonte e RAG (fluxo da software house)
- Esta spec, após aprovação de Joaquim, é a **spec-fonte** e fica **versionada no repositório do projeto, junto do código**.
- **RAG-DEV e RAG-QA são índices derivados e reconstruíveis** a partir da spec-fonte (PDF único com todas as specs), **nunca a fonte de verdade**.
- A **primeira indexação** do PDF no RAG-DEV/RAG-QA exige **aprovação do Sr. Cartaxo no painel** antes de enviar o documento ao Gemini para embeddings; sem o Aprovar dele, não indexa.
- Implementações e cenários de teste registram a **assinatura do documento indexado** e, quando houver, o **commit da spec**. Mudança de requisito atualiza primeiro a spec-fonte; código e testes impactados acompanham o mesmo histórico; a nova versão gera nova assinatura e é reindexada sem misturar versões.
- Sem consulta ao RAG, sem código e sem cenários; lacuna na spec volta para a Bulma completar — nunca suposição.

---

## 10. Compartilhamento, exportação e lead (Decisões 6 e 13)

Após o resultado, três ações:
1. **Enviar resumo ao WhatsApp de Joaquim** (captura de lead aprovada): botão com mensagem **pré-preenchida e editável** contendo resumo curto da simulação. Sem formulário, sem armazenar dados no site. O envio é iniciativa do visitante.
2. **Compartilhar a calculadora com outra pessoa**, com texto pronto e link.
3. **Baixar/imprimir o resumo da simulação em PDF**, para guardar ou mostrar ao contador — incluindo premissas, versão do pacote de regras e data (seção 6.4).

- **[FALTA]** Número de WhatsApp de destino, texto exato da mensagem pré-preenchida e texto de compartilhamento ainda não definidos/aprovados; definir e aprovar o texto exato antes de publicar. Nada é enviado automaticamente pela calculadora.

## 11. Métricas (Decisão 14)

- **Somente uso anônimo:** simulações concluídas, por perfil, cliques no WhatsApp e compartilhamentos.
- **Nada de** nome, faturamento, preço, lucro ou resultado individual. Métrica não identifica a pessoa e **não envia análise ao WhatsApp** (esclarecido a Joaquim no fechamento da Decisão 14; o envio ao WhatsApp é a captura de lead da seção 10).
- **[FALTA]** Ferramenta de medição ainda não escolhida; a escolha deve respeitar: site estático sem backend, nenhum dado pessoal ou financeiro, e coerência com a promessa de não armazenar dados do visitante.

---

## 12. Validação e casos de teste (Decisão 11; pesquisa, seção 10)

### 12.1 Validação aprovada
- **Três casos reais:** (1) Ivano Paulo, personal com várias fontes; (2) Joaquim, perfil tecnologia; (3) uma nutricionista ou social media.
- **Testes automatizados por perfil/regime** (ex.: personal a 7,35% e nutricionista a 4,20% em 2027).
- **Testes de fronteira de data:** mesmo caso calculado para **2027-02-28** e **2027-03-01**, conferindo a troca de regime; e **troca da data no pacote de regras sem tocar no motor**, provando que a vigência é dado, não código.
- **Revisão de contador depois**, sem travar o lançamento; o que ela corrigir entra como nova versão do pacote de regras.
- **Não esperar o referendo do STF** (plenário físico, sem data): fecha-se com a premissa de 2027-03-01 protegida pela arquitetura.

### 12.2 Casos de teste obrigatórios da pesquisa (valores esperados)
Todos para serviço a partir da vigência da cobrança, antes de IR/INSS/ISS salvo indicação contrária:

| # | Caso | Esperado |
|---|---|---|
| T1 | Nutricionista PF contribuinte, R$ 1.000,00 | Redução de 60% → **4,20%**; total ao cliente **R$ 1.042,00** |
| T2 | Personal com redução de 30%, R$ 1.000,00 | **7,35%**; total **R$ 1.073,50**. Cenário de 60% só com alerta de classificação (educação desportiva/NBS) |
| T3 | Social media no regime regular, R$ 1.000,00 | Sem redução → **10,50%**; total **R$ 1.105,00** |
| T4 | Preço final travado em R$ 1.000,00 | Base do serviço: **R$ 904,98** (padrão), **R$ 931,53** (30%), **R$ 950,12** (50%), **R$ 959,69** (60%) |
| T5 | Simples dentro do DAS vs. híbrido | Comparação vendendo para PF e para empresa do regime regular, refletindo crédito (só o recolhido no DAS; cheio no híbrido) e preço final por fora no híbrido |
| T6 | Fronteira de data (Decisão 11) | Mesmo caso em 2027-02-28 (regime vigente em 2026-12-31) vs. 2027-03-01 (IBS/CBS); troca da data no pacote sem tocar no motor |
| T7 | Trava de elegibilidade | Personal/nutricionista/social media não recebem MEI/nano pelo nome do perfil; nano só com os quatro requisitos cumulativos (seção 5.2) |
| T8 | Múltiplas fontes/inscrições | Receita somando todas as fontes para as travas; aviso de múltiplas inscrições por ocupação/endereço no resultado |

### 12.3 Casos da pesquisa fora dos perfis do MVP — conflito declarado
A pesquisa lista como obrigatórios também: pedreiro nano elegível (IBS/CBS zero, com alertas de IR/INSS e limite anual), pedreiro MEI (DAS fixo, sem redução de 50% no DAS) e construção civil enquadrada no regime regular (5,25%, com alerta de classificação e crédito de material). **Conflito com a Decisão 1:** pedreiro/pintor estão fora do MVP. **Resolução proposta nesta spec (a confirmar na aprovação):** esses casos ficam registrados como **testes do pacote de regras para quando o perfil entrar**, e como referência da trava "redução percentual nunca se aplica ao DAS"; **não** viram perfil, tela ou promessa no MVP. Se Joaquim preferir, podem rodar como testes internos do motor sem exposição ao público — decisão dele na aprovação desta spec.

---

## 13. Critérios de aceite (Decisão 15) — checklist verificável

O MVP só é considerado pronto para divulgar quando **todos** os itens abaixo estiverem verdadeiros e verificados:

- [ ] **Três casos reais validados** (Ivano multi-fontes; Joaquim tecnologia; nutricionista ou social media), com resultado conferido caso a caso.
- [ ] **Testes automatizados por perfil/regime passando**, incluindo os casos T1–T8 da seção 12.2 e a **fronteira de data 2027-02-28 vs. 2027-03-01** com troca de data no pacote sem tocar no motor.
- [ ] **Resultado com imposto explícito** em R$ e %, com composição (CBS/IBS separados, redução e motivo), IR/INSS/ISS como estimativas separadas ajustáveis.
- [ ] **Checklist de formalização** "o que fazer agora" por ocupação, com premissas visíveis e "confirme na prefeitura/com contador", incluindo aviso de múltiplas inscrições quando aplicável.
- [ ] **Premissas visíveis** em todo resultado: cenário conservador/alternativo quando ambíguo, versão do pacote de regras e premissa de data de vigência, com resultado separado por período (jan–fev/2027 vs. a partir de mar/2027).
- [ ] **Trava de elegibilidade funcionando:** nenhum regime inelegível oferecido; "confirmar" onde falta dado; redução percentual nunca aplicada ao DAS.
- [ ] **Fluxo curto de 5 perguntas funcionando no celular, sem login**, resultado antes de pedir contato; refinamento opcional depois do resultado.
- [ ] **Três botões funcionando de verdade:** WhatsApp (mensagem pré-preenchida editável), compartilhar (texto pronto + link) e PDF do resumo.
- [ ] **Comparação PF vs. PJ com custo completo** (patronal, pró-labore, contabilidade), nunca só alíquota do DAS.
- [ ] **Métricas somente anônimas de uso** (simulações por perfil, cliques no WhatsApp, compartilhamentos), sem dado pessoal ou financeiro.
- [ ] **Posicionamento honesto na página:** simulador educacional, não calculadora oficial, não aconselhamento jurídico/contábil; nenhuma promessa de "cálculo oficial garantido pela Receita".
- [ ] **Publicado em repositório próprio no GitHub Pages** com link limpo; domínio próprio só depois de validar uso real.

---

## 14. Riscos, premissas a confirmar e lacunas declaradas

### 14.1 Riscos e pontos a validar com contador (pesquisa, seção 11)
- Personal trainer: fronteira entre 30%, 60% e padrão conforme serviço, NBS, cClassTrib e registro no conselho.
- Social media: CNAE real, Fator R, ocupação MEI/nano e fronteira gestão de redes × publicidade × produção de conteúdo × consultoria.
- Tecnologia: classificação inteira do perfil por confirmar (seção 4.4).
- Limite do MEI/nano em 2027 e a condição orçamentária da LC 238/2026 (teto de R$ 110 mil / nano abaixo de R$ 55 mil como premissa, não promessa).
- ISS municipal, base do ISS com IBS/CBS na transição e regras locais para PF.
- IRPF 2027, carnê-leão, livro-caixa e se IBS/CBS destacados afetam a base do IR.
- Tabelas do Simples de 2027, repartição do DAS, valores do DAS-MEI e janelas de opção pelo híbrido.
- Split payment: datas, meios de pagamento e efeito em Pix/boleto/cartão para PF e Simples.
- Alíquotas futuras (CBS anual; IBS de estados/municípios a partir de 2029) **não devem ser inventadas**.
- Referendo do STF no plenário físico pode mudar a data de vigência — mitigado pela data como dado versionado (seção 9.2).

### 14.2 Lacunas declaradas [FALTA] — abstenção, sem invenção
1. Classificação do perfil **tecnologia**: redução, CNAEs, anexo/Fator R no Simples, elegibilidade MEI/nano (seção 4.4).
2. Obrigação de **CNPJ técnico/documento fiscal em jan–fev/2027** diante do adiamento da cobrança para março (seção 5.3) — conflito de datas entre as fontes.
3. Regras detalhadas do **período jan–fev/2027** por regime, além de "permanece o regime vigente em 2026-12-31" (seção 9.3).
4. **Tabelas do Simples 2027**, repartição do DAS, **valores do DAS-MEI 2027** e **janelas do híbrido** vigentes (seções 5.1–5.2).
5. **Tabela de IRPF 2027** vigente e tratamento de IBS/CBS na base do IR (seção 3.5).
6. Tratamento específico de cada **fonte de renda** (palestra, aula, curso, livro) além do perfil/regime declarado (seção 5.4).
7. Padrões de **patronal, pró-labore, contabilidade** e demais valores de refinamento (seções 6.3 e 8.3).
8. **Número de WhatsApp**, texto exato da mensagem de lead e do compartilhamento (seção 10).
9. **Ferramenta de métricas** anônimas compatível com site estático sem backend (seção 11).
10. **Nome do repositório** GitHub Pages e URL final (seção 9.4).

Nenhuma lacuna acima bloqueia a aprovação desta spec; cada uma tem dono natural (contador, Joaquim ou etapa de plano) e entra, quando confirmada, como dado/premissa versionada — nunca como suposição silenciosa no código.

### 14.3 Conflitos entre fontes encontrados
1. **Data de início:** pesquisa (2026-12-21) trabalha com cobrança e CNPJ técnico a partir de 2027-01-01; brief STF (2026-12-22) adia a cobrança para 2027-03-01. Resolução: premissa vigente = 2027-03-01 para cobrança (Decisão 11); obrigação cadastral/documental em jan–fev declarada como [FALTA] (seção 5.3).
2. **Casos de teste de pedreiro/construção** obrigatórios na pesquisa × perfis fora do MVP na Decisão 1. Resolução proposta na seção 12.3, a confirmar na aprovação.
3. **Perfil tecnologia** aprovado na Decisão 1 sem cobertura tributária na pesquisa. Resolução: premissa provisória conservadora declarada + [FALTA] (seção 4.4).

---

## 15. Próximos passos (após aprovação desta spec por Joaquim)

1. Joaquim aprova ou pede ajustes nesta spec.
2. Só então, **writing_plans** (Superpowers) para o plano de implementação em etapas.
3. Bulma gera o **PDF único de specs** (todas as specs decididas) para alimentar **RAG-DEV e RAG-QA**; primeira indexação somente com **aprovação do Sr. Cartaxo no painel** antes do envio ao Gemini para embeddings.
4. Kakaroto (backend/arquitetura) e Gohan (frontend) implementam a partir das specs recuperadas do RAG-DEV, com rastreabilidade à página/seção; Goten (Q.A.) cria os cenários a partir do RAG-QA, com citação literal, página e seção.
5. Validação da seção 12 (3 casos reais + testes automatizados + fronteira de data) antes de divulgar; contador revisa depois, sem travar o lançamento.
6. Publicação no GitHub Pages (repositório próprio); domínio próprio só após validar uso real.

**Nenhum código antes da aprovação desta spec e do fluxo RAG aplicável.**

---

## Anexo A — Mapa decisão → seção desta spec

| Decisão | Tema | Seções |
|---|---|---|
| 1 | MVP geral, 4 perfis, conservador + alternativo | 1.3, 2, 4 |
| 2 | Gratuita, pública, isca qualificada, sem login | 1.4, 8.1 |
| 3 | Dois modos; imposto explícito R$/% com composição | 6.1, 6.2 |
| 4 | Regimes, elegibilidade, várias fontes | 5 |
| 5 | Site estático, motor no navegador, regras versionadas | 9.1 |
| 6 | Lead por WhatsApp, sem formulário/dado armazenado | 10 |
| 7 | Fluxo curto de 5 perguntas + refinamento | 8 |
| 8 | IBS/CBS no centro; IR/INSS/ISS separados ajustáveis | 6.2 |
| 9 | GitHub Pages, domínio depois | 9.4 |
| 10 | Checklist "o que fazer agora", múltiplas inscrições, custo completo | 5.4, 6.3, 7 |
| 11 | Validação: 3 casos, testes, fronteira de data, contador depois | 9.2, 9.3, 12 |
| 12 | Nome prático, sem virar produto/marca | 1.2 |
| 13 | Compartilhamento/exportação (WhatsApp, compartilhar, PDF) | 10 |
| 14 | Métricas anônimas de uso | 11 |
| 15 | Critérios de aceite | 13 |
