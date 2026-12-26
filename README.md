# Quanto Cobrar na Reforma TributÃ¡ria

Calculadora gratuita para autÃ´nomos e profissionais liberais precificarem sem perder lucro.

**Simulador educacional de precificaÃ§Ã£o.** NÃ£o Ã© calculadora oficial, nÃ£o promete "cÃ¡lculo oficial garantido pela Receita" e nÃ£o Ã© aconselhamento jurÃ­dico nem contÃ¡bil. Premissas sÃ£o visÃ­veis em todo resultado; confirme seu enquadramento com seu contador.

## Como rodar

Site estÃ¡tico, sem build e sem dependÃªncias. Para verificar localmente:

```bash
node servidor-local.mjs   # http://127.0.0.1:43180/
node --test               # testes do motor (T1â€“T8, fronteira de data)
```

## Estrutura

- `js/regras/pacote-2027.js` â€” pacote de regras versionado (alÃ­quotas, reduÃ§Ãµes, tetos, vigÃªncia como dado)
- `js/motor/` â€” cÃ¡lculo, elegibilidade, cenÃ¡rios/comparaÃ§Ã£o, checklist (funÃ§Ãµes puras, testadas)
- `js/ui/` â€” fluxo de 5 perguntas, resultado, compartilhar, mÃ©tricas (desligadas)
- `js/config.js` â€” configuraÃ§Ã£o marcada ([FALTA] WhatsApp/textos)
- `docs/` â€” spec-fonte aprovada (MD + PDF Ãºnico), plano de implementaÃ§Ã£o, cenÃ¡rios de QA via RAG
- `tests/` â€” testes automatizados do motor (`node --test`)

## Rastreabilidade (spec Â§9.5)

- **Spec-fonte:** `docs/design-specs-quanto-cobrar-reforma-tributaria.md` (+ PDF), aprovada por Joaquim em 2026-12-22 e versionada neste repositÃ³rio junto do cÃ³digo.
- **Commit da spec:** `ad87ab7`
- **Assinatura do documento indexado no RAG-DEV/RAG-QA:** `4a42bee7b6753e5108113be12bf6745b4e4c0167180ea53ef8dcd946bfb210ae` (PDF de 12 pÃ¡ginas, 30 trechos; primeira indexaÃ§Ã£o aprovada por Joaquim no painel em 2026-12-22).
- RAG-DEV/RAG-QA sÃ£o Ã­ndices derivados e reconstruÃ­veis a partir da spec-fonte, nunca a fonte de verdade. MudanÃ§a de requisito atualiza primeiro a spec-fonte; nova versÃ£o gera nova assinatura e Ã© reindexada sem misturar versÃµes.

## Lacunas declaradas [FALTA] (spec Â§14.2)

Nenhum valor abaixo foi inventado; cada um entra como dado/premissa versionada quando confirmado:

1. ClassificaÃ§Ã£o tributÃ¡ria do perfil tecnologia (premissa provisÃ³ria conservadora: padrÃ£o 10,50% em 2027, declarada no resultado).
2. ObrigaÃ§Ã£o de CNPJ tÃ©cnico/documento fiscal em janâ€“fev/2027.
3. Regras detalhadas do perÃ­odo janâ€“fev/2027 por regime (resultado exibe o perÃ­odo com premissa, sem conta inventada).
4. Tabelas do Simples 2027, repartiÃ§Ã£o do DAS, valores do DAS-MEI 2027, janelas do hÃ­brido (imposto do DAS exibido como a confirmar).
5. Tabela de IRPF 2027 e IBS/CBS na base do IR (IR/INSS/ISS sÃ£o estimativas ajustÃ¡veis pelo usuÃ¡rio).
6. Tratamento especÃ­fico de cada fonte de renda (palestra, aula, curso, livro).
7. PadrÃµes de patronal, prÃ³-labore, contabilidade e refinamento (campos vazios, sem padrÃ£o silencioso).
8. NÃºmero de WhatsApp e textos exatos de lead/compartilhamento (`js/config.js`, placeholder marcado).
9. Ferramenta de mÃ©tricas anÃ´nimas (`js/ui/metricas.js` desligado e documentado; nenhum dado coletado).
10. Nome do repositÃ³rio GitHub Pages e URL final â€” publicaÃ§Ã£o aguarda aprovaÃ§Ã£o de Joaquim com destino exato.

## CritÃ©rios de aceite (spec Â§13)

O MVP sÃ³ Ã© considerado pronto para divulgar com todos os itens da spec Â§13 verificados, incluindo os 3 casos reais validados e a revisÃ£o de contador. Esta rodada entrega desenvolvimento + testes + cenÃ¡rios para revisÃ£o humana; publicaÃ§Ã£o nÃ£o foi feita.

