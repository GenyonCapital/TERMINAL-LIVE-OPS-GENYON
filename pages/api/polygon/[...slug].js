export default async function handler(req, res) {
  const { slug = [] } = req.query;
  const path = Array.isArray(slug) ? slug.join("/") : (slug || "");
  const baseUrl = "https://api.polygon.io";
  const url = new URL(`${baseUrl}/${path}`);
  for (const [k, v] of Object.entries(req.query)) {
    if (k !== "slug") url.searchParams.set(k, v);
  }
  const headers = new Headers();
  headers.set("Authorization", `Bearer ${process.env.POLYGON_API_KEY}`);
  const init = {
    method: req.method,
    headers,
    body: req.method !== "GET" && req.method !== "HEAD" ? JSON.stringify(req.body || {}) : undefined,
  };
  try {
    const r = await fetch(url.toString(), init);
    const contentType = r.headers.get("content-type") || "";
    const status = r.status;
    if (contentType.includes("application/json")) {
      const data = await r.json();
      res.status(status).json(data);
    } else {
      const buf = Buffer.from(await r.arrayBuffer());
      res.status(status).send(buf);
    }
  } catch (err) {
    console.error("Polygon proxy error:", err);
    res.status(502).json({ error: "Upstream error", detail: String(err) });
  }
}