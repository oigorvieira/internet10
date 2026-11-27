// Abra /api/diagnostico no navegador para ver se a conexão com a Meta está certa.
const { graph, CONTA, igId } = require("../lib/meta");
module.exports = async (req, res) => {
  res.setHeader("X-Robots-Tag", "noindex"); res.setHeader("Cache-Control", "no-store");
  const r = { token_configurado: !!process.env.META_ACCESS_TOKEN, conta_anuncios: CONTA(), etapas: {} };
  const passo = async (nome, fn) => { try { r.etapas[nome] = { ok: true, info: await fn() }; } catch (e) { r.etapas[nome] = { ok: false, erro: e.message }; } };
  await passo("conta_de_anuncios", async () => { const j = await graph("/act_" + CONTA(), { fields: "name,currency,account_status" }); return j; });
  await passo("instagram", async () => { const id = await igId(); const j = await graph("/" + id, { fields: "username,followers_count" }); return j; });
  await passo("insights_30_dias", async () => {
    const fim = new Date(Date.now() - 864e5).toISOString().slice(0, 10), ini = new Date(Date.now() - 8 * 864e5).toISOString().slice(0, 10);
    const j = await graph("/act_" + CONTA() + "/insights", { level: "account", time_range: JSON.stringify({ since: ini, until: fim }), fields: "spend,actions" });
    const tipos = ((j.data && j.data[0] && j.data[0].actions) || []).map((a) => a.action_type);
    return { gasto_7_dias: j.data && j.data[0] ? j.data[0].spend : null, tipos_de_acao_vistos: tipos };
  });
  res.status(200).json(r);
};
