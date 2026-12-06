# Caseirinhos da Vovó

Loja online e painel de gestão da Caseirinhos da Vovó.

- Site: https://caseirosdavovo.vercel.app
- API: https://caseirosdavovo-backend.vercel.app/api

## Como rodar

Precisa do **Node.js 18+** e da string de conexão do MongoDB.

### Backend

```bash
cd backend
npm install
cp .env.example .env
```

Preencha o `backend/.env` com a `STRING_CONEXAO` e um `SEGREDO_JWT` (qualquer texto longo). Depois:

```bash
npm run dev
```

A API sobe em http://localhost:3001.

### Frontend

Em outro terminal:

```bash
cd frontend
npx serve .
```

Abra http://localhost:3000.

> Não use o Live Server do VS Code: ele quebra as páginas.

Mais detalhes na [DOCUMENTACAO.md](DOCUMENTACAO.md).
