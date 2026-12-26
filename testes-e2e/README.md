# Testes E2E Playwright — Quanto Cobrar na Reforma Tributária

Suíte data-driven criada pelo Goten (Q.A.) na auditoria de cobertura de
2026-12-22, a pedido de Joaquim: dirigir a aplicação real na tela para
todas as profissões e opções, com valores válidos, que não se encaixam
(inelegíveis/inválidos — esperado é trava/mensagem) e de fronteira.
Lacuna `[FALTA]` da spec vira assert da premissa visível/abstenção,
nunca de valor inventado. Matriz completa em
`docs/matriz-cobertura-testes.md`.

## Como rodar

```bash
cd testes-e2e
npm install   # só dependência de desenvolvimento de teste (playwright)
npm test      # sobe servidor estático local equivalente ao repo
```

Contra a aplicação já servida (ex.: Windows em `http://127.0.0.1:43180/`):

```bash
BASE_URL=http://127.0.0.1:43180/ npm test
```

Se já houver Chromium em cache do Playwright
(`~/.cache/ms-playwright/chromium-*/`), a suíte o usa via
`executablePath` e a instalação pode pular o download do navegador:
`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --ignore-scripts`.
Para forçar um executável: `PLAYWRIGHT_CHROMIUM_PATH=/caminho/chrome`.

## Saída

- Console: total, aprovados/falhados e quebra por grupo; código de
  saída diferente de zero se algum caso falhar.
- `resultados/resultados.json`: relatório completo caso a caso.
- `resultados/*.png`: capturas representativas e de cada falha.
- `resultados/` e `node_modules/` são ignorados pelo Git.

## Grupos de casos

`matriz` (4 perfis × 7 regimes × 2 modos × cliente PF/PJ), `servicos`,
`fronteira-data`, `receita-fronteira`, `fontes`, `invalidos`,
`refinamento`, `credito-cliente`, `checklist`, `acoes`,
`nova-simulacao` (zerar de verdade, cenário personal→nutricionista,
reload mantendo zerado, bfcache, teclado, celular 390px) e
`responsividade-spot` (viewports, overflow, barra fixa, alvos ≥44px).
