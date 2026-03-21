# TK Portal GitBook (Base)

## Visão Geral
Portal inicial do jogo TK com:
- Página principal interativa
- Login por Google/Steam (endpoints preparados)
- Pré-registro persistente
- Update box e Event box
- Menu principal completo
- Ranking de jogadores

## Endpoints
- `GET /api/status`
- `GET /api/updates`
- `GET /api/events`
- `GET /api/menu`
- `GET /api/ranking`
- `GET /api/auth/google`
- `GET /api/auth/steam`
- `POST /api/actions`
- `POST /api/preregister`

## Próximos passos
1. Integrar OAuth real (Google e Steam).
2. Adicionar autenticação com sessão/JWT.
3. Migrar persistência de JSON para banco relacional.
4. Separar painel admin para updates/eventos.
