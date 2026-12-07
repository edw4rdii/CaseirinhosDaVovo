# Caseirinhos da Vovó

Aplicação web extensionista, desenvolvida na disciplina de Programação Web (Ciência da Computação, Univali), para apoiar a gestão da confeitaria **Caseirinhos da Vovó**, de uma microempreendedora individual (MEI).

A confeitaria vende bolos, cucas, tortas e doces por encomenda e controlava pedidos, produção e finanças de forma manual. O sistema resolve isso em dois lados:

| Lado | Quem usa | O que faz |
|---|---|---|
| **Loja** | Clientes | Ver o catálogo, montar o carrinho e enviar a encomenda pelo WhatsApp |
| **Painel** | Dona da confeitaria | Gerenciar pedidos, controle de produção (Kanban), calendário de entregas e fluxo de caixa |

## Endereços (produção)

| Parte | Endereço |
|---|---|
| Sistema (frontend) | https://caseirosdavovo.vercel.app |
| API (backend) | https://caseirosdavovo-backend.vercel.app/api |

O frontend e o backend são dois projetos separados na Vercel. O frontend descobre a API em `frontend/assets/js/core/config.js`: em `localhost` usa `http://localhost:3001/api`; em qualquer outro endereço usa a API de produção. O backend só aceita chamadas do domínio do frontend (CORS, em `backend/src/app.js`). Para liberar outro domínio, use a variável `CORS_ORIGINS`.

## Usuários de demonstração

Criados pelo script do banco (veja "Popular o banco"). Servem para avaliar o sistema:

| Perfil | E-mail | Senha | O que acessa |
|---|---|---|---|
| Administrador | `admin@caseirinhos.demo` | `Demo@Admin2026` | Painel da loja (`/pages/painel/pedidos.html`) |
| Cliente | `cliente@caseirinhos.demo` | `Demo@Cliente2026` | Loja pública |

Entre em `/pages/auth/login.html`. Qualquer pessoa também pode criar uma conta de cliente em `/pages/auth/cadastro.html`; o cadastro público nunca cria administradores.

## Funcionalidades

- Catálogo por categoria, carrinho e encomenda personalizada, com foto de referência.
- Envio do pedido para o WhatsApp da confeitaria.
- Painel de pedidos com aprovação, recusa e envio de orçamento.
- Controle de produção em Kanban, por etapa.
- Calendário de entregas.
- Fluxo de caixa com entradas, saídas, categorias e resumos.
- Cadastro e login, com perfis `cliente` e `admin`. O painel e as rotas administrativas da API são exclusivos do administrador.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Frontend | HTML, CSS e JavaScript puros (sem framework) |
| Backend | Node.js (>= 18), Express 4, ES Modules |
| Banco de dados | MongoDB Atlas, com o driver nativo `mongodb` (sem Mongoose) |
| Autenticação | JWT (`jsonwebtoken`) e hash de senha com `bcryptjs` |
| Upload de imagens | Multer; as imagens ficam guardadas no MongoDB |
| Hospedagem | Vercel (frontend e backend) |

O backend segue as camadas `routes → controllers → services → repositories → MongoDB`. No frontend, as páginas não chamam `fetch()` diretamente: tudo passa por `assets/js/services/`.

## Estrutura do repositório

```
CaseirinhosDaVovo/
├── backend/
│   ├── src/              # routes, controllers, services, repositories, validators, middlewares...
│   ├── database/seeds/   # script que prepara o banco (popular-banco.js) e os dados iniciais
│   ├── .env.example      # modelo das variáveis de ambiente
│   └── vercel.json
├── frontend/
│   ├── index.html        # página inicial da loja
│   ├── pages/            # auth/ (login, cadastro), loja/ (carrinho, encomenda), painel/
│   ├── partials/         # cabeçalhos, rodapé e modais reutilizáveis
│   └── assets/           # css/ e js/ (core, components, pages, services, utils)
├── DOCUMENTACAO.md       # documentação técnica
└── AUTENTICACAO.md       # decisões e funcionamento da autenticação
```

## Como rodar localmente

Pré-requisitos: **Node.js 18 ou superior** e uma conta gratuita no **MongoDB Atlas**.

### 1. Criar o banco no MongoDB Atlas

1. Em https://cloud.mongodb.com, crie um projeto e um cluster gratuito (M0).
2. Em **Database Access**, crie um usuário e uma senha para o banco.
3. Em **Network Access**, libere o seu IP. Para a Vercel funcionar, libere também `0.0.0.0/0`.
4. Em **Connect → Drivers**, copie a string de conexão e troque `<password>` pela senha do usuário. Coloque o nome do banco depois do `/`, por exemplo `.../caseirinhos?retryWrites=true&w=majority`.

Não é preciso criar as coleções à mão: o script da seção "Popular o banco" cria tudo.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Preencha o `backend/.env` (veja a tabela abaixo) e rode:

```bash
npm run dev
```

A API sobe em http://localhost:3001/api.

### 3. Popular o banco

Com o `.env` preenchido, ainda na pasta `backend`:

```bash
npm run db:popular
```

O script cria as coleções (`usuarios`, `categorias`, `produtos`, `pedidos`, `lancamentos`, `contadores`, `arquivos`) e os índices, e insere:

- 6 categorias e 30 produtos do catálogo;
- os 2 usuários de demonstração. Para não criá-los, use `npm run db:popular -- --sem-demo`.

Pode rodar mais de uma vez: o que já existe não é duplicado nem sobrescrito. Pedidos e lançamentos do caixa começam vazios e são criados pelo uso do sistema.

### 4. Frontend

O frontend é estático. Em outro terminal:

```bash
cd frontend
npx serve .
```

Abra http://localhost:3000.

> Não use a extensão Live Server do VS Code: ela injeta um script nos parciais e quebra o cabeçalho e os modais. Abrir os arquivos direto no navegador (`file://`) também não funciona.

## Variáveis de ambiente

Arquivo `backend/.env` (não vai para o Git). Na Vercel, cadastre as mesmas em *Settings → Environment Variables* do projeto do backend.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `STRING_CONEXAO` | sim | String de conexão do MongoDB Atlas |
| `DB_NAME` | sim | Nome do banco. Use o mesmo da string de conexão. |
| `SEGREDO_JWT` | sim | Segredo que assina os tokens de login. Texto longo e aleatório. |
| `PORT` | não | Porta local (padrão 3001) |
| `CORS_ORIGINS` | não | Outros domínios liberados no CORS, separados por vírgula |

Para gerar o `SEGREDO_JWT`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Deploy na Vercel

Cada pasta é um projeto separado na Vercel, ligado ao mesmo repositório:

| Projeto | Pasta raiz (Root Directory) | Observações |
|---|---|---|
| Backend | `backend` | Usa o `vercel.json` da pasta. Cadastre `STRING_CONEXAO`, `DB_NAME` e `SEGREDO_JWT`. |
| Frontend | `frontend` | Site estático, sem build. |

Depois do primeiro deploy do backend, rode `npm run db:popular` apontando a `STRING_CONEXAO` para o banco de produção. Depois da avaliação, troque as senhas das contas de demonstração ou apague-as, e crie o administrador real (próxima seção).

## Criar o administrador real

O cadastro público só cria clientes. Para criar um administrador, direto no MongoDB:

1. Na pasta `backend`, gere o hash da senha:

   ```bash
   node -e "import('bcryptjs').then(b => console.log(b.default.hashSync('SUA_SENHA', 10)))"
   ```

2. Insira na coleção `usuarios` (Atlas ou `mongosh`), com o e-mail em minúsculas:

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

## Autenticação em resumo

- `POST /api/auth/cadastro` cria um cliente; `POST /api/auth/login` devolve `{ token, usuario }`; `GET /api/usuarios/eu` devolve o usuário do token.
- O token (JWT, validade de 1 dia) vai no cabeçalho `Authorization: Bearer <token>`.
- Rotas públicas: catálogo (`GET /produtos` e `/categorias`), envio de pedido pela loja (`POST /pedidos`), `/uploads` e `/auth/*`.
- Rotas só do administrador: o restante de `/pedidos`, `/fluxo-caixa`, `/producao` e a escrita em `/produtos` e `/categorias`.

Detalhes e limitações em [`AUTENTICACAO.md`](AUTENTICACAO.md).

## Observações

- A vitrine da loja (home, menu de categorias e carrinho) ainda lê o catálogo de `frontend/data/mocks/home.js`. A API de produtos e categorias já existe e o banco é populado com os mesmos itens, mas a vitrine ainda não consome a API.

## Documentação

- [`DOCUMENTACAO.md`](DOCUMENTACAO.md): arquitetura, esquema do banco e contrato da API.
- [`AUTENTICACAO.md`](AUTENTICACAO.md): autenticação e proteção de rotas.

## Licença

AGPL-3.0, conforme o `package.json` do backend.
