
import { useState } from "react";

export default function ImportManual() {
  const [rowsText, setRowsText] = useState("symbol,qty | value\nNVDA,10\nAAPL,5\nETH, value=15000");
  const [initial, setInitial] = useState(200000);
  const [parsed, setParsed] = useState(null);
  const [error, setError] = useState("");

  async function handleParse() {
    try {
      setError("");
      const lines = rowsText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const items = [];
      for (let line of lines) {
        if (line.toLowerCase().startsWith("symbol")) continue;
        const m1 = line.match(/^([A-Za-z0-9\.\-\:_]+)\s*,\s*([0-9]+(\.[0-9]+)?)$/);
        const m2 = line.match(/^([A-Za-z0-9\.\-\:_]+).*value\s*=\s*([0-9]+(\.[0-9]+)?)$/i);
        const m3 = line.match(/^([A-Za-z0-9\.\-\:_]+).*qty\s*=\s*([0-9]+(\.[0-9]+)?)$/i);
        if (m1) {
          items.push({ symbol: m1[1].toUpperCase(), qty: Number(m1[2]) });
        } else if (m2) {
          items.push({ symbol: m2[1].toUpperCase(), value: Number(m2[2]) });
        } else if (m3) {
          items.push({ symbol: m3[1].toUpperCase(), qty: Number(m3[2]) });
        } else {
          throw new Error(`Linha inválida: ${line}`);
        }
      }

      const detailed = [];
      let sum = 0;
      for (const it of items) {
        if (it.value != null) {
          detailed.push({ ...it, last: null, market_value: it.value });
          sum += it.value;
        } else if (it.qty != null) {
          const r = await fetch(`/api/finnhub/quote?symbol=${encodeURIComponent(it.symbol)}`);
          const j = await r.json();
          const last = Number(j.c || 0);
          const mv = last * it.qty;
          detailed.push({ ...it, last: last || null, market_value: mv });
          sum += mv;
        }
      }

      const current_value = sum;
      const pnl_abs = current_value - Number(initial || 0);
      const pnl_pct = (pnl_abs / Number(initial || 0)) * 100;

      setParsed({ items: detailed, current_value, pnl_abs, pnl_pct });
    } catch (e) {
      setError(String(e.message || e));
    }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto text-slate-100">
      <h1 className="text-2xl font-semibold mb-4">Importar Portfólio (Manual)</h1>

      <div className="bg-slate-800/50 rounded-xl p-4 space-y-3">
        <div className="text-sm opacity-80">
          Formatos aceites por linha:
          <pre className="bg-black/30 p-2 rounded mt-2 text-xs">{`NVDA,10
AAPL, qty=5
ETH, value=15000`}</pre>
          <div className="opacity-70 mt-2">Se usar <b>value=</b>, o valor é considerado diretamente (útil para crypto). Com <b>qty</b>, obtemos o último preço (Finnhub) para calcular.</div>
        </div>

        <label className="text-sm opacity-80">Capital Inicial</label>
        <input className="w-40 rounded bg-slate-700 px-3 py-2" type="number" value={initial} onChange={e => setInitial(e.target.value)} />

        <label className="text-sm opacity-80">Linhas</label>
        <textarea className="w-full h-40 rounded bg-slate-700 p-3" value={rowsText} onChange={e => setRowsText(e.target.value)} />

        <button onClick={handleParse} className="rounded bg-emerald-600 hover:bg-emerald-500 px-4 py-2">Calcular</button>

        {error && <div className="bg-red-900/40 p-3 rounded">{error}</div>}
      </div>

      {parsed && (
        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Card label="Capital Inicial" value={fmtUSD(initial)} />
            <Card label="Valor Atual" value={fmtUSD(parsed.current_value)} />
            <Card label="% Total" value={`${parsed.pnl_pct.toFixed(2)}%`} highlight={parsed.pnl_pct} />
          </div>

          <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="text-sm opacity-70 mb-2">Detalhe</div>
            <table className="w-full text-sm">
              <thead className="opacity-70 text-left">
                <tr>
                  <th className="py-2">Symbol</th>
                  <th className="py-2">Qty</th>
                  <th className="py-2">Último</th>
                  <th className="py-2">Market Value</th>
                </tr>
              </thead>
              <tbody>
                {parsed.items.map((p, i) => (
                  <tr key={i} className="border-t border-slate-700/50">
                    <td className="py-2">{p.symbol}</td>
                    <td className="py-2">{p.qty ?? "-"}</td>
                    <td className="py-2">{p.last ? fmtUSD(p.last) : "-"}</td>
                    <td className="py-2">{fmtUSD(p.market_value || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Card({ label, value, highlight }) {
  let cls = "text-xl font-semibold";
  if (typeof highlight === "number") {
    if (highlight > 0) cls += " text-green-400";
    if (highlight < 0) cls += " text-red-400";
  }
  return (
    <div className="bg-slate-800/50 rounded-xl p-4">
      <div className="text-sm opacity-70">{label}</div>
      <div className={cls}>{value}</div>
    </div>
  );
}

function fmtUSD(v) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(Number(v || 0));
  } catch {
    return `$${Number(v || 0).toFixed(2)}`;
  }
}
