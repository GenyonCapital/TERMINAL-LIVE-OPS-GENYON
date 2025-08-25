export default async function handler(req, res) {
  try {
    const INITIAL_CAPITAL = Number(process.env.INITIAL_CAPITAL || 200000);
    const ALPACA_KEY = process.env.ALPACA_API_KEY || "";
    const ALPACA_SECRET = process.env.ALPACA_SECRET_KEY || "";
    const FINN = process.env.FINNHUB_API_KEY || "";

    if (!ALPACA_KEY || !ALPACA_SECRET) {
      return res.status(200).json({
        initial_capital: INITIAL_CAPITAL,
        current_value: null,
        pnl_abs: null,
        pnl_pct: null,
        positions: [],
        cash: null,
        note: "ALPACA_API_KEY/SECRET_KEY em falta. Define-as para cálculo live ou usa /portfolio/import para carregar manualmente."
      });
    }

    const acctResp = await fetch("https://paper-api.alpaca.markets/v2/account", {
      headers: {
        "APCA-API-KEY-ID": ALPACA_KEY,
        "APCA-API-SECRET-KEY": ALPACA_SECRET,
        "accept": "application/json"
      },
      cache: "no-store"
    });
    if (!acctResp.ok) {
      const t = await acctResp.text();
      return res.status(502).json({ error: "Alpaca account fetch failed", detail: t });
    }
    const account = await acctResp.json();
    const cash = Number(account.cash || 0);

    const posResp = await fetch("https://paper-api.alpaca.markets/v2/positions", {
      headers: {
        "APCA-API-KEY-ID": ALPACA_KEY,
        "APCA-API-SECRET-KEY": ALPACA_SECRET,
        "accept": "application/json"
      },
      cache: "no-store"
    });
    if (!posResp.ok) {
      const t = await posResp.text();
      return res.status(502).json({ error: "Alpaca positions fetch failed", detail: t });
    }
    const positions = await posResp.json();

    async function fetchQuote(symbol) {
      try {
        const url = new URL("https://finnhub.io/api/v1/quote");
        url.searchParams.set("symbol", symbol);
        const r = await fetch(url.toString(), { headers: { "X-Finnhub-Token": FINN }, cache: "no-store" });
        if (!r.ok) return null;
        const j = await r.json();
        const price = Number(j.c || 0);
        return price > 0 ? price : null;
      } catch (e) {
        return null;
      }
    }

    let equityValue = 0;
    const detailed = [];
    for (const p of positions) {
      const symbol = p.symbol;
      const qty = Number(p.qty);
      const last = await fetchQuote(symbol);
      const mv = last ? last * qty : Number(p.market_value || 0);
      equityValue += mv;
      detailed.push({ symbol, qty, last, market_value: mv });
    }

    const current_value = cash + equityValue;
    const pnl_abs = current_value - INITIAL_CAPITAL;
    const pnl_pct = INITIAL_CAPITAL ? (pnl_abs / INITIAL_CAPITAL) * 100 : null;

    return res.status(200).json({
      initial_capital: INITIAL_CAPITAL,
      current_value,
      pnl_abs,
      pnl_pct,
      cash,
      positions: detailed
    });
  } catch (err) {
    console.error("portfolio summary error", err);
    return res.status(500).json({ error: "server_error", detail: String(err) });
  }
}