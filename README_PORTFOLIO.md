# Portfolio GENYON

Rotas:
- `GET /api/portfolio/summary` → Usa Alpaca (cash + positions) + Finnhub (últimos preços) para calcular valor atual e PnL vs `INITIAL_CAPITAL`.
- Página `/portfolio` → KPIs e tabela live via Alpaca.
- Página `/portfolio/import` → Calculadora client-side para colar símbolos/quantidades ou valores (sem guardar no servidor).

ENV (Vercel → Settings → Environment Variables):
- `INITIAL_CAPITAL=200000`
- `ALPACA_API_KEY=...`
- `ALPACA_SECRET_KEY=...`
- `FINNHUB_API_KEY=...`
- `POLYGON_API_KEY=...` (para outras rotas do terminal)

Notas:
- Se não houver chaves Alpaca, `/api/portfolio/summary` devolve nota e valores N/D.
- `/portfolio/import` permite calcular % total rapidamente a partir de uma lista manual.
