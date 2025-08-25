import { useEffect, useState } from "react";
import Link from "next/link";

export default function Portfolio() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/portfolio/summary");
        const j = await r.json();
        setData(j);
      } catch (e) {
        setErr(String(e));
      }
    })();
  }, []);

  return (
    <div className="p-6 max-w-5xl mx-auto text-slate-100">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold mb-4">Desempenho da Carteira</h1>
        <Link href="/portfolio/import"><span className="cursor-pointer rounded-lg bg-slate-700 px-3 py-2 hover:bg-slate-600">Importar Manual</span></Link>
      </div>
      {err && <div className="bg-red-900/40 p-3 rounded">Erro: {err}</div>}
      {!data && <div className="opacity-70">A carregar…</div>}

      {data && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Card label="Capital Inicial" value={fmtUSD(data.initial_capital)} />
            <Card label="Valor Atual" value={data.current_value != null ? fmtUSD(data.current_value) : "N/D"} />
            <Card label="PnL (USD)" value={data.pnl_abs != null ? fmtUSD(data.pnl_abs) : "N/D"} highlight={data.pnl_abs} />
            <Card label="% Total" value={data.pnl_pct != null ? `${data.pnl_pct.toFixed(2)}%` : "N/D"} highlight={data.pnl_pct} />
          </div>

          {data.note && <div className="bg-yellow-900/30 rounded p-3 text-sm">{data.note}</div>}

          <div className="bg-slate-800/50 rounded-xl p-4">
            <div className="text-sm opacity-70 mb-2">Posições</div>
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
                {data.positions?.map((p, i) => (
                  <tr key={i} className="border-t border-slate-700/50">
                    <td className="py-2">{p.symbol}</td>
                    <td className="py-2">{p.qty}</td>
                    <td className="py-2">{p.last ? fmtUSD(p.last) : "N/D"}</td>
                    <td className="py-2">{fmtUSD(p.market_value || 0)}</td>
                  </tr>
                ))}
                <tr className="border-t border-slate-700/50">
                  <td className="py-2 font-medium">Cash</td>
                  <td className="py-2">—</td>
                  <td className="py-2">—</td>
                  <td className="py-2">{fmtUSD(data.cash || 0)}</td>
                </tr>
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
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(v || 0);
  } catch {
    return `$${Number(v || 0).toFixed(2)}`;
  }
}