# Relatório Internet10

Página de resultados dos anúncios da Internet10 (visão simples para o cliente + visão detalhada).

## Como funciona
- **Sem configurar nada:** a página mostra os dados salvos em `dados/snapshot.json` (até 26/11/2026).
- **Com a conexão com a Meta:** ela passa a buscar tudo ao vivo (anúncios + total de seguidores do Instagram), sozinha, sempre que alguém abre.

## Variáveis na Vercel (Settings → Environment Variables)
| Nome | Valor |
|---|---|
| `META_ACCESS_TOKEN` | token de acesso (usuário do sistema da BM da Internet10) com permissões ads_read, instagram_basic, instagram_manage_insights, pages_read_engagement |
| `AD_ACCOUNT_ID` | (opcional) 641015237137969 |
| `IG_USER_ID` | (opcional) id do Instagram; se vazio, é descoberto sozinho |

Depois de salvar, faça um novo deploy (Deployments → … → Redeploy) e abra `/api/diagnostico` para ver se está tudo certo.

## Observações
- Pode haver diferença de 1–2 conversas em relação ao Gerenciador de Anúncios nos dados salvos.
- A fonte Sica ainda não foi aplicada (arquivo recebido era demo, sem acentos). Os títulos usam a Cobe.
- O histórico de seguidores do Instagram cobre os últimos 30 dias.

## Histórico
Os dados salvos vão de 18/12/2024 a 26/11/2026 (conferidos com o total mensal da conta na Meta). Com a conexão ao vivo ligada, a página passa a consultar tudo sozinha.
