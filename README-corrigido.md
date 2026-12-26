# Quanto Cobrar na Reforma Tributária

Calculadora gratuita para autônomos e profissionais liberais precificarem sem perder lucro.

**Simulador educacional de precificação.** Não é calculadora oficial, não promete "cálculo oficial garantido pela Receita" e não é aconselhamento jurídico nem contábil. Premissas são visíveis em todo resultado; confirme seu enquadramento com seu contador.

## Como rodar

Site estático, sem build e sem dependências. Para verificar localmente:

```bash
node servidor-local.mjs   # http://127.0.0.1:43180/
node --test               # testes do motor (T1–T8, fronteira de data)
```

## Estrutura

- `js/regras/pacote-2027.js` — pacote de regras versionado (alíquotas, reduções, tetos, vigência como dado)
- `js/motor/` — cálculo, elegibilidade, cenários/comparação, checklist (funções puras, testadas)
- `js/ui/` — fluxo de 5 perguntas, resultado, compartilhar, métricas (desligadas)
- `js/config.js` — configuração marcada ([FALTA] WhatsApp/textos)
- `docs/` — spec-fonte aprovada (MD + PDF único), plano de implementação, cenários de QA via RAG
- `tests/` — testes automatizados do motor (`node --test`)

## Rastreabilidade (spec §9.5)

- **Spec-fonte:** `docs/design-specs-quanto-cobrar-reforma-tributaria.md` (+ PDF), aprovada por Joaquim em 2026-12-22 e versionada neste repositório junto do código.
- **Commit da spec:** `ad87ab7`
- **Assinatura do documento indexado no RAG-DEV/RAG-QA:** `4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae` (PDF de 12 páginas, 30 trechos; primeira indexação aprovada por Joaquim no painel em 2026-12-22).
- RAG-DEV/RAG-QA são índices derivados e reconstruíveis a partir da spec-fonte, nunca a fonte de verdade. Mudança de requisito atualiza primeiro a spec-fonte; nova versão gera nova assinatura e é reindexada sem misturar versões.

## Lacunas declaradas [FALTA] (spec §14.2)

Nenhum valor abaixo foi inventado; cada um entra como dado/premissa versionada quando confirmado:

1. Classificação tributária do perfil tecnologia (premissa provisória conservadora: padrão 10,50% em 2027, declarada no resultado).
2. Obrigação de CNPJ técnico/documento fiscal em jan–fev/2027.
3. Regras detalhadas do período jan–fev/2027 por regime (resultado exibe o período com premissa, sem conta inventada).
4. Tabelas do Simples 2027, repartição do DAS, valores do DAS-MEI 2027, janelas do híbrido (imposto do DAS exibido como a confirmar).
5. Tabela de IRPF 2027 e IBS/CBS na base do IR (IR/INSS/ISS são estimativas ajustáveis pelo usuário).
6. Tratamento específico de cada fonte de renda (palestra, aula, curso, livro).
7. Padrões de patronal, pró-labore, contabilidade e refinamento (campos vazios, sem padrão silencioso).
8. Número de WhatsApp e textos exatos de lead/compartilhamento (`js/config.js`, placeholder marcado).
9. Ferramenta de métricas anônimas (`js/ui/metricas.js` desligado e documentado; nenhum dado coletado).
10. Nome do repositório GitHub Pages e URL final — publicação aguarda aprovação de Joaquim com destino exato.

## Critérios de aceite (spec §13)

O MVP só é considerado pronto para divulgar com todos os itens da spec §13 verificados, incluindo os 3 casos reais validados e a revisão de contador. Esta rodada entrega desenvolvimento + testes + cenários para revisão humana; publicação não foi feita.

