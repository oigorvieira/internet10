const { dadosPeriodo } = require("../lib/meta");
const ok = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
module.exports = async (req, res) => {
  res.setHeader("X-Robots-Tag", "noindex");
  try {
    const { since, until } = req.query || {};
    if (!ok(since) || !ok(until) || since > until) return res.status(400).json({ erro: "período inválido" });
    const dias = (new Date(until) - new Date(since)) / 864e5;
    if (dias > 400) return res.status(400).json({ erro: "período grande demais" });
    const dados = await dadosPeriodo(since, until);
    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=3600");
    res.status(200).json(dados);
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ erro: e.message || "falha ao consultar a Meta" });
  }
};
