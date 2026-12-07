# Autenticação — Caseirinhos da Vovó

Resumo das decisões e do funcionamento do sistema de autenticação, para complementar o `DOCUMENTACAO.md`.

## Decisões

| Tema | Escolha | Motivo |
|---|---|---|
| Sessão | JWT enviado em `Authorization: Bearer <token>` | Frontend e backend ficam em domínios separados na Vercel; cookie exigiria `SameSite=None` e proteção contra CSRF. |
| Biblioteca de JWT | `jsonwebtoken` (HS256) | Padrão do mercado e simples de explicar. |
| Hash de senha | `bcryptjs`, custo 10 | JavaScript puro, recomendado na documentação. |
| Validade do token | 1 dia | Equilíbrio entre conforto e risco. |
| Armazenamento no navegador | `localStorage` com "Lembrar-me"; `sessionStorage` sem ele | Já previsto na documentação; o checkbox do login passa a ter função. |
| Perfis | `admin` e `cliente` | Conforme o modelo de usuário da documentação. |
| E-mail duplicado | HTTP 400, "E-mail já cadastrado" | Segue o padrão das categorias; o 409 fica reservado a conflito de edição. |

## Endpoints

| Método e rota | Acesso | Resposta |
|---|---|---|
| `POST /api/auth/cadastro` | público | 201 com os dados públicos do usuário (perfil sempre `cliente`) |
| `POST /api/auth/login` | público | 200 com `{ token, usuario }` |
| `GET /api/usuarios/eu` | autenticado | 200 com os dados do usuário do token |

Erros seguem o formato `{ "erro": { "mensagem": "...", "codigo": 401 } }`.

## Proteção das rotas

- **Públicas:** `GET /produtos`, `GET /categorias`, `POST /pedidos` (loja), `/uploads`, `/auth/*`.
- **Só admin** (`autenticar` + `somenteAdmin`): o resto de `/pedidos`, todo o `/fluxo-caixa` e `/producao`, e a escrita em `/produtos` e `/categorias`.
- Sem token: 401. Cliente em rota administrativa: 403.
- No frontend, `exigirAdmin()` (`core/guarda.js`) protege as páginas do painel. É só conveniência de interface: quem garante a segurança é o backend.

## Camadas (backend)

`routes → controllers → services → repositories → MongoDB`

- `validators/auth.validator.js`: valida o body antes de chegar ao service.
- `services/auth.service.js`: cadastro, hash, verificação de credenciais e geração do token.
- `repositories/usuario.repository.js`: único ponto de acesso à collection `usuarios`.
- `middlewares/autenticacao.middleware.js`: valida o token e preenche `req.usuario`.
- `middlewares/autorizacao.middleware.js`: `exigirPerfil(...)` e `somenteAdmin`.
- `utils/token.js`: gera e verifica o JWT (o payload leva só `sub` e `perfil`).

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `STRING_CONEXAO` | conexão com o MongoDB Atlas |
| `DB_NAME` | nome do banco |
| `PORT` | porta local |
| `CORS_ORIGINS` | domínios extras liberados no CORS (opcional) |
| `SEGREDO_JWT` | segredo que assina os tokens. Texto longo e aleatório; nunca versionar. |

Para gerar o segredo:

```
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Na Vercel, cadastre `SEGREDO_JWT` em *Settings → Environment Variables* do projeto do backend. Trocar o segredo invalida todos os tokens emitidos.

## Como criar o primeiro administrador

1. Gere o hash da senha (na pasta `backend`):

   ```
   node -e "import('bcryptjs').then(b => console.log(b.default.hashSync('SUA_SENHA', 10)))"
   ```

2. Insira na collection `usuarios` (Atlas ou mongosh), com e-mail em minúsculas e `criadoEm` do tipo Date:

   ```js
   db.usuarios.insertOne({
     nome: "Nome do administrador",
     email: "admin@exemplo.com",
     senhaHash: "<hash gerado>",
     perfil: "admin",
     telefone: null,
     criadoEm: new Date()
   })
   ```

3. Crie o índice único do e-mail (uma vez):

   ```js
   db.usuarios.createIndex({ email: 1 }, { unique: true })
   ```

## Limitações conhecidas

- O logout apaga o token do navegador, mas o JWT não é invalidado no servidor: um token copiado continua válido até expirar (1 dia).
- O perfil vem do token e não é consultado de novo no banco a cada requisição. Rebaixar um admin só vale depois que o token dele expirar.
- Não há limite de tentativas de login (rate limit).
- O token fica no `localStorage`/`sessionStorage`: um ataque XSS poderia lê-lo. O frontend não usa `innerHTML` com dados de usuário.
- O cadastro revela se um e-mail já existe (necessário para a mensagem ao usuário). O login não revela.
- `/uploads` é público, pois a loja envia a foto de referência da encomenda.
