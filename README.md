# Projeto de Banco de Dados — API REST

API REST desenvolvida em Node.js com Express, Knex, MySQL (`mysql2`) / SQLite (`better-sqlite3`), autenticação JWT, criptografia de senhas com `bcrypt` e validação de entrada com `zod`.

## Stack e Dependências

- **Express** — Roteamento e middlewares HTTP
- **Knex** + **mysql2** / **better-sqlite3** — Query builder, migrations, seeds e suporte a MySQL ou SQLite
- **bcrypt** — Hash seguro de senhas
- **jsonwebtoken** — Autenticação stateless via JWT (com invalidação por `token_version`)
- **zod** — Validação de `body`, `query` e `params`
- **helmet**, **cors**, **express-rate-limit** — Segurança HTTP e controle de taxa
- **dotenv** — Carregamento de variáveis de ambiente

## Estrutura do Projeto

```text
├── README.md
└── backend/
    ├── src/
    │   ├── config/          # Configuração de ambiente e conexão Knex
    │   ├── database/        # Migrations e seeds
    │   ├── middlewares/     # Auth, RBAC, validação Zod e tratamento de erros
    │   ├── modules/         # auth, users, musicians, instruments, songs, repertoires, links, attachments
    │   ├── utils/           # AppError, paginação, helpers de resposta e data
    │   ├── app.js           # Configuração do Express
    │   └── server.js        # Inicialização do servidor e migrations automáticas
    ├── tests/               # Testes automatizados de integração (node:test)
    ├── .env
    ├── .env.example
    ├── .gitignore
    ├── knexfile.js
    └── package.json
```

## Pré-requisitos

- **Node.js** 18+ (recomendado Node 20+ ou 22+)
- **npm**

## Instalação e Execução

1. Acesse a pasta `backend`:

```bash
cd backend
```

2. Instale as dependências:

```bash
npm install
```

3. Verifique o arquivo `.env` (ajuste `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` para seu MySQL, ou use `DB_CLIENT=better-sqlite3` para SQLite local, e altere `JWT_SECRET` em produção):

```bash
cp .env.example .env
```

> **Nota (MySQL):** Crie o schema no MySQL antes de rodar as migrations (ex.: `CREATE DATABASE IF NOT EXISTS projeto_logico CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`).

4. Execute as migrations (e opcionalmente o seed de instrumentos iniciais):

```bash
npm run migrate
npm run seed
```

5. Inicie o servidor:

```bash
npm start
```

Para desenvolvimento com reload automático (Node 18.11+):

```bash
npm run dev
```

A API estará disponível em `http://localhost:3000` (health check em `GET /health` e rotas sob `/api/v1`).

## Executando os Testes

Os testes utilizam o runner nativo `node --test` com SQLite em memória (`:memory:`):

```bash
cd backend
npm test
```

## Primeiro Acesso (Setup Inicial)

O sistema não cria administradores padrão no seed. O primeiro usuário deve ser criado via `POST /api/v1/auth/initial-setup`, que atribui automaticamente o perfil `ADMIN` em transação atômica (retornando `409 Conflict` caso o sistema já esteja inicializado).

1. Verificar status de inicialização:

```bash
curl http://localhost:3000/api/v1/auth/setup-status
```

2. Criar o primeiro administrador:

```bash
curl -X POST http://localhost:3000/api/v1/auth/initial-setup \
  -H "Content-Type: application/json" \
  -d '{"nome":"Administrador","email":"admin@email.com","senha":"senha-forte-123"}'
```

3. Autenticar (`POST /api/v1/auth/login`) e enviar o header `Authorization: Bearer <token>` nas requisições protegidas.

## Principais Endpoints (`/api/v1`)

### Autenticação (`/auth`)
- `GET /auth/setup-status` — Público
- `POST /auth/initial-setup` — Público (apenas uma vez)
- `POST /auth/login` — Público
- `POST /auth/logout` — Autenticado (invalida tokens anteriores)
- `GET /auth/me` — Autenticado
- `PATCH /auth/change-password` — Autenticado (invalida tokens anteriores)

### Usuários (`/users`) — Somente `ADMIN`
- `GET /users` — Filtros: `nome`, `email`, `role`, `status`, `page`, `limit`
- `GET /users/:id`
- `POST /users`
- `PATCH /users/:id` — Atualiza `nome` e/ou `email`
- `PATCH /users/:id/role`
- `PATCH /users/:id/status`
- `DELETE /users/:id`

### Músicos (`/musicians`)
- `GET /musicians` — Autenticado (`ADMIN`/`USER`), filtros: `nome`, `instrumentoId`, `status`, `page`, `limit`, `sort`
- `GET /musicians/:id` — Autenticado
- `POST /musicians` — `ADMIN` (aceita `instrumentosIds`)
- `PUT /musicians/:id` — `ADMIN`
- `PATCH /musicians/:id/status` — `ADMIN`
- `DELETE /musicians/:id` — `ADMIN` (bloqueado com `409` se houver vínculo em repertórios)
- `GET /musicians/:id/instruments` — Autenticado
- `POST /musicians/:id/instruments` — `ADMIN`
- `DELETE /musicians/:id/instruments/:instrumentId` — `ADMIN`

### Instrumentos (`/instruments`)
- `GET /instruments` — Autenticado (`nome`, `status`, `page`, `limit`)
- `GET /instruments/:id` — Autenticado
- `POST /instruments` — `ADMIN`
- `PUT /instruments/:id` — `ADMIN`
- `PATCH /instruments/:id/status` — `ADMIN`
- `DELETE /instruments/:id` — `ADMIN` (bloqueado com `409` se em uso)

### Músicas, Links e Anexos (`/songs`)
- `GET /songs` — Autenticado (`titulo`, `grupoAutor`, `tom`, `status`, `page`, `limit`, `sort`)
- `GET /songs/:id` — Autenticado (retorna `links` e `anexos`)
- `POST /songs` — `ADMIN`
- `PUT /songs/:id` — `ADMIN`
- `PATCH /songs/:id/status` — `ADMIN`
- `DELETE /songs/:id` — `ADMIN` (bloqueado com `409` se vinculada a repertórios)
- `GET /songs/:id/links`, `POST /songs/:id/links`, `PUT /songs/:id/links/:linkId`, `DELETE /songs/:id/links/:linkId`
- `GET /songs/:id/attachments`, `GET /songs/:id/attachments/:attachmentId`, `POST /songs/:id/attachments`, `PUT /songs/:id/attachments/:attachmentId`, `DELETE /songs/:id/attachments/:attachmentId`

### Repertórios (`/repertoires`)
- `GET /repertoires` — Autenticado (`dataInicio`, `dataFim`, `descricao`, `status`, `page`, `limit`, `sort`)
- `GET /repertoires/:id` — Autenticado (retorna `musicas` ordenadas e `musicos` escalados)
- `POST /repertoires` — `ADMIN`
- `PUT /repertoires/:id` — `ADMIN`
- `PATCH /repertoires/:id/status` — `ADMIN`
- `DELETE /repertoires/:id` — `ADMIN`
- `GET /repertoires/:id/songs`, `POST /repertoires/:id/songs`, `PUT /repertoires/:id/songs/:songId`, `DELETE /repertoires/:id/songs/:songId`, `PATCH /repertoires/:id/songs/order`
- `GET /repertoires/:id/musicians`, `POST /repertoires/:id/musicians`, `PUT /repertoires/:id/musicians/:musicianId`, `DELETE /repertoires/:id/musicians/:musicianId`

## Formato Padrão de Respostas

- **Sucesso:** `{ "data": ... }`
- **Listagem paginada:** `{ "data": [...], "meta": { "page": 1, "limit": 10, "total": 0 } }`
- **Erro:** `{ "error": { "code": "...", "message": "...", "details": [] } }`
