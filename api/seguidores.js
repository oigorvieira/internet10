const { graph, igId } = require("../lib/meta");
const hoje = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const soma = (s, n) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
module.exports = async (req, res) => {
  res.setHeader("X-Robots-Tag", "noindex");
  try {
    const id = await igId();
    const perfil = await graph("/" + id, { fields: "followers_count,follows_count,media_count,username" });
    const fim = hoje(), ini = soma(fim, -29);
    const ins = await graph("/" + id + "/insights", { metric: "follower_count", period: "day",
      since: Math.floor(new Date(ini + "T03:00:00Z") / 1000), until: Math.floor(new Date(soma(fim, 1) + "T03:00:00Z") / 1000) });
    const valores = (((ins.data || [])[0] || {}).values || [])
      .map((v) => ({ data: soma(String(v.end_time).slice(0, 10), -1), ganhos: Number(v.value) || 0 }))
      .filter((v) => v.data <= fim).sort((a, b) => (a.data < b.data ? -1 : 1));
    // reconstrói o total de cada dia andando para trás a partir do total de hoje
    let total = perfil.followers_count; const hist = [];
    for (let i = valores.length - 1; i >= 0; i--) { hist.unshift({ data: valores[i].data, ganhos: valores[i].ganhos, total }); total -= valores[i].ganhos; }
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=7200");
    res.status(200).json({ gerado_em: new Date().toISOString(),
      atual: { total: perfil.followers_count, seguindo: perfil.follows_count, midias: perfil.media_count, usuario: perfil.username }, historico: hist });
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ erro: e.message || "falha ao consultar o Instagram" });
  }
};
