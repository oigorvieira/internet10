// Funções de apoio para falar com a Meta (Facebook/Instagram). Roda só no servidor da Vercel.
const VERSAO = process.env.META_API_VERSION || "v21.0";
const BASE = "https://graph.facebook.com/" + VERSAO;
const TOKEN = () => process.env.META_ACCESS_TOKEN;
const CONTA = () => String(process.env.AD_ACCOUNT_ID || "641015237137969").replace(/^act_/, "");
const num = (x) => { const n = parseFloat(x); return isFinite(n) ? n : 0; };

async function graph(caminho, params) {
  if (!TOKEN()) { const e = new Error("META_ACCESS_TOKEN não configurado na Vercel"); e.codigo = "sem_token"; throw e; }
  const q = new URLSearchParams(Object.assign({}, params, { access_token: TOKEN() }));
  const r = await fetch(BASE + caminho + "?" + q.toString());
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) { const e = new Error((j.error && j.error.message) || "Erro " + r.status); e.codigo = "meta"; e.detalhe = j.error; throw e; }
  return j;
}
async function todasPaginas(caminho, params) {
  let j = await graph(caminho, params), out = (j.data || []).slice(), n = 0;
  while (j.paging && j.paging.next && n++ < 40) {
    const r = await fetch(j.paging.next); j = await r.json();
    if (j.error) break; out = out.concat(j.data || []);
  }
  return out;
}

// soma tipos de ação; devolve {conversas, visitas, seguidores}
function acoes(lista) {
  const r = { conversas: 0, visitas_perfil: 0, seguidores_anuncio: 0, engajamentos: 0 };
  (lista || []).forEach((a) => {
    const t = a.action_type || "", v = num(a.value);
    if (t === "onsite_conversion.messaging_conversation_started_7d") r.conversas += v;
    else if (/profile_visit/i.test(t)) r.visitas_perfil += v;
    else if (/follow/i.test(t) && !/unfollow/i.test(t)) r.seguidores_anuncio += v;
    else if (t === "post_engagement") r.engajamentos += v;
  });
  return r;
}
const linha = (r) => {
  const a = acoes(r.actions);
  return { gasto: num(r.spend), impressoes: num(r.impressions), alcance: num(r.reach), cliques_link: num(r.inline_link_clicks),
    conversas: a.conversas, visitas_perfil: a.visitas_perfil, seguidores_anuncio: a.seguidores_anuncio, engajamentos: a.engajamentos };
};
function tipoDe(c) {
  const n = (c.name || "") + " " + (c.objective || "");
  if (/\[TRF\]|\[IG\]|seguidor|OUTCOME_TRAFFIC/i.test(n)) return "seguidores";
  if (/\[ENG\]|\[WPP\]|whatsapp|OUTCOME_ENGAGEMENT|OUTCOME_LEADS/i.test(n)) return "conversas";
  return "outro";
}
const FIELDS = "spend,impressions,reach,inline_link_clicks,actions";

async function dadosPeriodo(since, until) {
  const act = "/act_" + CONTA();
  const tr = JSON.stringify({ since, until });
  const [camps, diario, total, ads, pub, pos] = await Promise.all([
    todasPaginas(act + "/campaigns", { fields: "id,name,status,effective_status,objective", limit: 200 }),
    todasPaginas(act + "/insights", { level: "campaign", time_increment: 1, time_range: tr, fields: "campaign_id," + FIELDS, limit: 500 }),
    graph(act + "/insights", { level: "account", time_range: tr, fields: FIELDS }),
    todasPaginas(act + "/insights", { level: "ad", time_range: tr, fields: "ad_id,ad_name,campaign_id," + FIELDS, limit: 200 }),
    todasPaginas(act + "/insights", { level: "account", time_range: tr, breakdowns: "age,gender", fields: FIELDS, limit: 200 }),
    todasPaginas(act + "/insights", { level: "account", time_range: tr, breakdowns: "publisher_platform,platform_position", fields: FIELDS, limit: 200 })
  ]);
  const tot = (total.data && total.data[0]) || {};
  return {
    gerado_em: new Date().toISOString(), fonte: "api", inicio: since, fim: until,
    campanhas: camps.map((c) => ({ id: c.id, nome: c.name, tipo: tipoDe(c), status: c.effective_status || c.status, objetivo: c.objective })),
    diario: diario.map((r) => Object.assign({ data: r.date_start, campanha_id: r.campaign_id }, linha(r))).filter((r) => r.gasto > 0 || r.impressoes > 0),
    totais: { alcance: num(tot.reach) },
    anuncios: { periodo: { inicio: since, fim: until }, itens: ads.filter((r) => num(r.impressions) > 0).map((r) => Object.assign({ id: r.ad_id, nome: r.ad_name, campanha_id: r.campaign_id }, linha(r))) },
    publico: { periodo: { inicio: since, fim: until }, itens: pub.map((r) => Object.assign({ idade: r.age, genero: r.gender }, linha(r))) },
    posicionamentos: { periodo: { inicio: since, fim: until }, itens: pos.map((r) => Object.assign({ plataforma: r.publisher_platform, posicao: r.platform_position }, linha(r))) }
  };
}

async function igId() {
  if (process.env.IG_USER_ID) return process.env.IG_USER_ID;
  const j = await graph("/act_" + CONTA() + "/instagram_accounts", { fields: "id,username" });
  if (!j.data || !j.data.length) throw new Error("Nenhuma conta do Instagram ligada à conta de anúncios");
  return j.data[0].id;
}

module.exports = { graph, todasPaginas, dadosPeriodo, igId, CONTA, num, acoes };
