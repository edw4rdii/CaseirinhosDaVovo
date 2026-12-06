# Caseirinhos da Vovó — Documentação do Projeto

> **Status:** documento inicial (v0.1 — 23/11/2025). Tudo que estiver marcado como **[A decidir]** é uma decisão em aberto que o grupo precisa fechar antes (ou durante) a implementação do módulo correspondente.

---

## 1. Visão geral

Aplicação WEB de caráter extensionista (disciplina de Programação WEB) para auxiliar a MEI dona da confeitaria **Caseirinhos da Vovó** na gestão do negócio.

A aplicação tem **dois lados**:

| Lado | Quem usa | O que faz |
|---|---|---|
| **Loja** (vitrine) | Clientes da confeitaria | Ver o catálogo, montar um pedido e enviá-lo via WhatsApp |
| **Painel** (gestão) | A dona do negócio (e o grupo, para testes) | CRUD de pedidos, fluxo de caixa, controle de produção (Kanban), calendário de entregas |

### 1.1 Requisitos funcionais e prioridades

| Prioridade | Módulo | Descrição resumida |
|---|---|---|
| **Alta** | Pedidos (CRUD) | Registrar, listar, editar e cancelar pedidos no painel; cliente monta pedido na loja |
| **Alta** | Financeiro (CRUD) | Lançamentos de entrada/saída (fluxo de caixa), com categorias e resumos |
| **Alta** | Controle de produção | Kanban com as etapas de produção de cada pedido + painel de visão geral |
| **Média** | Calendário | Visualização dos pedidos por data de entrega |
| **Baixa** | Login | Autenticação para proteger o painel |
| **Baixa** | Integração WhatsApp | Envio do pedido montado pelo cliente via link `wa.me` |

> **[A decidir]** O requisito de **controle de estoque** foi citado na concepção do projeto, mas não aparece na lista de prioridades nem no esqueleto do backend. O grupo precisa decidir se ele: (a) sai do escopo, (b) vira um módulo próprio (`estoque`), ou (c) vira apenas um campo simples no produto (ex.: `disponivel: true/false`).

---

## 2. Tecnologias

Somente tecnologias vistas em sala, com possíveis extensões pontuais:

| Camada | Tecnologia | Observação |
|---|---|---|
| Frontend | HTML, CSS e JS **puros** | Sem framework. Componentes/partials carregados via JS (`assets/js/core/partials.js`) |
| Frontend (estilo) | CSS próprio com tokens | Bootstrap é permitido, mas o projeto hoje usa CSS próprio (`assets/css/base/tokens.css`). **[A decidir]** adotar Bootstrap em telas novas ou manter 100% CSS próprio |
| Backend | Node.js (>= 18) + Express 4 | ES Modules (`"type": "module"`) |
| Upload | Multer (`memoryStorage`) | Imagens guardadas no MongoDB, collection `arquivos` (seção 8). `express-form-data` foi removido |
| Banco | MongoDB (driver nativo `mongodb`) | Cluster no **MongoDB Atlas**. Sem Mongoose — acesso direto às collections |
| Deploy | Vercel (frontend e backend separados) | Cada pasta tem seu `vercel.json` |

---

## 3. Arquitetura geral

```
[ Navegador ]
     │  fetch() JSON
     ▼
[ frontend/ ]  HTML + CSS + JS puro (site estático na Vercel)
     │  HTTP (REST, JSON)
     ▼
[ backend/ ]   API Express (função serverless na Vercel)
     │  driver mongodb
     ▼
[ MongoDB Atlas ]
```

Pontos importantes:

- Frontend e backend são **projetos separados** (duas pastas, dois deploys). O frontend fala com o backend **somente via API REST/JSON** usando `fetch`.
- A URL base da API fica centralizada no frontend em `assets/js/core/config.js` — nunca escrever URL da API "solta" nas páginas.
- Na Vercel, o backend roda como **função serverless**: quem é exportado é o `src/app.js`; o `src/server.js` (`app.listen`) só é usado localmente.

### 3.1 Camadas do backend

O esqueleto do backend já define uma arquitetura em camadas. **Toda feature nova deve seguir esse fluxo**, criando um arquivo em cada camada:

```
routes → controllers → services → repositories → MongoDB
            │              │
       validators      constants
       middlewares
```

| Camada | Pasta | Responsabilidade | O que NÃO fazer aqui |
|---|---|---|---|
| **Routes** | `src/routes/` | Declarar as URLs e métodos HTTP, ligar aos controllers e middlewares | Lógica de negócio |
| **Controllers** | `src/controllers/` | Ler `req` (params, body, query), chamar o service, montar a resposta (`res.status().json()`) | Acessar o banco diretamente |
| **Services** | `src/services/` | Regras de negócio (ex.: "pedido cancelado não pode mudar de etapa") | Mexer em `req`/`res` |
| **Repositories** | `src/repositories/` | Único lugar que fala com o MongoDB (find, insert, update, delete) | Regras de negócio |
| **Validators** | `src/validators/` | Validar o body/params antes do controller (campos obrigatórios, tipos) | — |
| **Middlewares** | `src/middlewares/` | Autenticação, autorização, tratamento de erros, 404, upload | — |
| **Constants** | `src/constants/` | Valores fixos compartilhados (status de pedido, etapas, perfis…) | — |
| **Utils** | `src/utils/` | Helpers genéricos (datas, moeda, asyncHandler, ErroHttp) | — |

### 3.2 Estrutura de pastas (estado atual)

```
backend/
├── database/
│   ├── migrations/        # (vazio) scripts de criação de índices [A decidir se será usado]
│   └── seeds/             # (vazio) scripts para popular dados de teste
├── src/
│   ├── app.js             # ✅ cria o app Express, middlewares globais, registra rotas
│   ├── server.js          # ✅ app.listen — só para rodar local
│   ├── config/            # ✅ database.js (conexão Atlas com cache) | env, cors, upload (vazios)
│   ├── constants/         # (vazios) status-pedido, etapas-producao, categorias-fluxo-caixa, perfis, tipos-pedido
│   ├── controllers/       # (vazios) auth, usuario, produto, categoria, pedido, producao, fluxo-caixa, upload
│   ├── middlewares/       # (vazios) autenticacao, autorizacao, erros, nao-encontrado, upload, validacao
│   ├── models/            # (vazio) catalogoModels.js — reservado para implementação futura
│   ├── repositories/      # (vazios) categoria, fluxo-caixa, pedido, producao, produto, usuario
│   ├── routes/            # ✅ index.js (prefixo /api), fluxo-caixa, pedido | demais vazios (incl. catalogo.routes.js)
│   ├── services/          # (vazios)
│   ├── utils/             # (vazios) async-handler, datas, erro-http, moeda
│   └── validators/        # (vazios)
└── uploads/               # sem uso: as imagens ficam no MongoDB (ver seção 8)

frontend/
├── index.html             # home / vitrine
├── pages/
│   ├── auth/              # login.html, cadastro.html ✅
│   ├── loja/              # encomenda.html, pedido-enviado.html
│   └── painel/            # pedidos.html, fluxo-caixa.html, controle-producao.html, calendario.html
├── partials/              # headers, footers, menus reutilizados (injetados via JS)
├── assets/
│   ├── css/               # base/ (tokens, reset…), components/, pages/
│   └── js/
│       ├── core/          # config.js (URL da API), dom.js, eventos.js, partials.js
│       ├── components/    # JS de componentes (carrossel, card-produto…)
│       ├── pages/         # 1 arquivo JS por página
│       ├── services/      # funções que chamam a API (fetch) — ex.: produto-service.js
│       └── utils/         # formatadores, máscaras, validadores
└── data/mocks/            # dados falsos usados enquanto a API não existe
```

> Convenção de nomes do backend: arquivos em **kebab-case** com sufixo da camada: `pedido.controller.js`, `pedido.service.js`, `pedido.repository.js`, `pedido.routes.js`, `pedido.validator.js`.

---

## 4. Banco de dados (MongoDB)

- Conexão via `src/config/database.js` (já implementado, com cache de conexão para a Vercel).
- Banco definido na string de conexão ou em `DB_NAME` (ver seção 10).
- Sem Mongoose: os repositories usam o driver nativo (`db.collection('pedidos').find(...)`).

### 4.1 Collections propostas

| Collection | Conteúdo | Módulo |
|---|---|---|
| `usuarios` | Contas de acesso ao painel (e clientes, se houver cadastro) | Login |
| `categorias` | Categorias de produto (bolos, cucas, doces…) | Catálogo |
| `produtos` | Itens do catálogo da loja | Catálogo |
| `pedidos` | Pedidos com itens, cliente, entrega, status e etapa de produção | Pedidos / Produção / Calendário |
| `lancamentos` | Entradas e saídas do fluxo de caixa | Financeiro |

> **[A decidir]** Se a produção (Kanban) será um campo dentro de `pedidos` (proposta abaixo — mais simples) ou uma collection separada `producao`. A proposta deste documento é **campo dentro do pedido**, já que cada card do Kanban é um pedido.

### 4.2 Esquema dos documentos (proposta)

Como MongoDB não impõe esquema, **este documento é o contrato**: todos devem gravar os campos com estes nomes/tipos. Valores monetários da API e do banco são armazenados em centavos (inteiro), evitando erro de ponto flutuante; a interface exibe reais e deve converter na fronteira do serviço. Datas: sempre `Date` do Mongo (ISO), nunca string `dd/mm`.

```js
// usuarios
{
  _id: ObjectId,
  nome: "Maria da Silva",
  email: "maria@email.com",        // único (criar índice)
  senhaHash: "...",                 // NUNCA a senha pura — ver seção 7
  perfil: "admin" | "cliente",      // valores em constants/perfis.js
  telefone: "(45) 99999-9999",      // opcional
  criadoEm: Date
}

// categorias
{ _id: ObjectId, nome: "Cucas", slug: "cucas", ordem: 1, ativa: true }

// produtos
{
  _id: ObjectId,
  nome: "Cuca de goiabada",
  descricao: "...",
  preco: 2500,                      // centavos (R$ 25,00)
  categoriaId: ObjectId,            // ref. a categorias
  imagemUrl: "/uploads/cuca.jpg",   // ver seção 8
  disponivel: true,
  criadoEm: Date
}

// pedidos
{
  _id: ObjectId,
  numero: 1044,                     // exibido como "#1044"; gerado por contador atômico (collection "contadores")
  cliente: {                        // embutido — cliente pode não ter cadastro
    nome: "João",
    telefone: "(45) 98888-8888"
  },
  // O pedido tem OU itens do catálogo OU uma encomenda (nunca os dois):
  itens: [
    { produtoId: ObjectId, nome: "Cuca de goiabada", precoUnitario: 2500, quantidade: 2 }
    // nome/preço copiados do catálogo no momento do pedido (se o produto mudar depois, o pedido não muda)
    // item avulso (produtoId: null, com preço) só pode ser criado pelo painel
  ],
  encomenda: {                      // bolo sob encomenda (encomenda.html); null quando o pedido é de itens
    tamanho: "2 kg", sabor: "Chocolate", recheio: "Brigadeiro com morango",
    tema: "Unicórnio", mensagem: "Parabéns, Ana!", descricao: "...", restricoes: "Sem amendoim",
    fotoUrl: "https://.../api/uploads/<id>"   // opcional: URL devolvida por POST /api/uploads (seção 8)
  },
  total: 13000 | null,              // itens: calculado no servidor; encomenda: null ("a confirmar") até o orçamento
  orcamento: { valor: 13000, mensagem: "...", enviadoEm: Date } | null,              // ao ir para aguardando_cliente
  recusa: { motivo: "...", mensagem: "...", novaDataProposta: Date | null, recusadoEm: Date } | null,
  observacoes: "Sem cobertura",
  tipo: "entrega" | "retirada",     // constants/tipos-pedido.js
  dataEntrega: Date,                // data e horário; usada pelo calendário e pelo painel
  endereco: { rua, numero, bairro, complemento } | null,  // só se tipo === "entrega"
  status: "pendente",               // ver 4.3
  etapaProducao: "fila" | null,     // ver 4.3 — só tem valor depois de entrar em produção
  origem: "loja" | "painel",        // definida pela rota usada (POST /api/pedidos ou /api/pedidos/painel), nunca pelo corpo
  concluidoEm: Date,                // só quando concluído
  criadoEm: Date,
  atualizadoEm: Date
}

// lancamentos (fluxo de caixa)
{
  _id: ObjectId,
  tipo: "entrada" | "saida",
  valor: 5000,                      // sempre positivo; o tipo diz o sinal
  categoria: "venda",               // constants/categorias-fluxo-caixa.js
  descricao: "Pedido #1044",
  pedidoId: ObjectId | null,        // preenchido quando o lançamento vem de um pedido (não pode ser editado nem removido à mão)
  data: Date,
  criadoEm: Date
}
```

### 4.3 Constantes de domínio

Valores atuais do contrato. A interface pode usar rótulos e identificadores de apresentação diferentes; a conversão deve ocorrer no serviço, sem alterar os valores persistidos:

```js
// status-pedido.js — ciclo de vida do pedido (visão do negócio)
export const STATUS_PEDIDO = ["pendente", "aguardando_cliente", "em_producao", "concluido", "recusado"];

// etapas-producao.js — colunas do Kanban (visão da cozinha)
export const ETAPAS_PRODUCAO = ["fila", "massa_feita", "recheado", "decorado", "toques_finais"];

// categorias-fluxo-caixa.js
export const CATEGORIAS_FLUXO_CAIXA = {
  entrada: ["venda", "outros"],
  saida: ["ingredientes", "embalagens", "transporte", "equipamentos", "outros"]
};

// perfis.js
export const PERFIS = ["admin", "cliente"];

// tipos-pedido.js
export const TIPOS_PEDIDO = ["entrega", "retirada"];
```

Transições de status permitidas (`TRANSICOES_STATUS` em `status-pedido.js`; qualquer outra responde 400):

```
pendente ──(orçamento enviado)──► aguardando_cliente ──(cliente confirmou)──► em_producao ──► concluido
   └──────────────────────────► recusado ◄──────────────┘ (cliente desistiu)
```

`status` e `etapaProducao` são campos separados. Mapeamento dos identificadores apresentados na tela para o contrato:

| Interface | API/banco |
|---|---|
| `pendente` | `pendente` |
| `aguardando-cliente` | `aguardando_cliente` |
| `producao` | `em_producao` |
| `concluido` | `concluido` |
| `recusado` | `recusado` |
| `massa-feita` | `massa_feita` |
| `foi-recheado` | `recheado` |
| `decoracao-feita` | `decorado` |
| `toques-finais` | `toques_finais` |

---

## 5. API REST — contrato

### 5.1 Convenções gerais

- Prefixo: **todas** as rotas de negócio sob `/api` (ex.: `GET /api/pedidos`). Registrar tudo no `src/routes/index.js` e ele no `app.js`.
- JSON em tudo (`Content-Type: application/json`), exceto upload (multipart).
- Nomes de recurso no **plural, em português, kebab-case**: `/api/pedidos`, `/api/fluxo-caixa`.
- Códigos HTTP: `200` OK, `201` criado, `204` deletado sem corpo, `400` dados inválidos, `401` não autenticado, `403` sem permissão, `404` não encontrado, `409` conflito (o registro foi alterado por outra requisição — recarregar e tentar de novo), `500` erro interno.
- **Filtros por query string**: só os campos documentados e só texto simples. Qualquer outro campo, ou formatos como `?status[$ne]=x`, responde `400` (impede que a URL injete operadores do MongoDB na consulta — `utils/query.js`).
- **Formato de erro padronizado** (produzido pelo `erros.middleware.js` + classe `ErroHttp` de `utils/erro-http.js`):

```json
{ "erro": { "mensagem": "Pedido não encontrado", "codigo": 404 } }
```

- Formato de lista **[A decidir]**: array puro (`[...]`) ou envelope com paginação (`{ "dados": [...], "total": 42 }`). Para o tamanho deste projeto, array puro + filtros por query string deve bastar.

### 5.2 Endpoints por módulo

#### Pedidos — prioridade ALTA (`pedido.routes.js`)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/pedidos` | Lista pedidos. Filtros via query: `?status=`, `?dataInicio=&dataFim=` (AAAA-MM-DD; calendário usa isso) |
| `GET` | `/api/pedidos/:id` | Detalhe de um pedido |
| `POST` | `/api/pedidos` | Cria pedido **pela loja** (`origem: "loja"`): só itens do catálogo **ou** encomenda |
| `POST` | `/api/pedidos/painel` | Cria pedido **pelo painel** (`origem: "painel"`): aceita também item avulso com preço. Proteger com login (seção 7) |
| `PUT` | `/api/pedidos/:id` | Edita dados do pedido (painel). Depois do orçamento, o total não é recalculado |
| `PATCH` | `/api/pedidos/:id/status` | Muda o status seguindo as transições da seção 4.3. Ver corpos abaixo |
| `PATCH` | `/api/pedidos/:id/etapa` | Move o card no Kanban (body: `{ "etapa": "recheado" }`). Só para pedidos `em_producao` |

Não existe `DELETE` de pedido: pedido não é apagado (mantém o histórico). Recusar é uma mudança de status com motivo.

Corpo do `POST` (loja):

```json
{
  "cliente": { "nome": "Maria da Silva", "telefone": "(45) 99999-8888" },
  "tipo": "retirada",
  "dataEntrega": "2026-12-14T14:00",
  "itens": [{ "produtoId": "<id>", "quantidade": 2 }]
}
```

ou, para bolo sob encomenda, `encomenda` no lugar de `itens` (o total fica `null` até o orçamento):

```json
"encomenda": { "tamanho": "2 kg", "sabor": "Chocolate", "recheio": "Brigadeiro com morango",
               "tema": "Unicórnio", "mensagem": "Parabéns!", "descricao": "...", "restricoes": "Sem amendoim",
               "fotoUrl": "https://.../api/uploads/<id>" }   // fotoUrl opcional: enviar a imagem antes em POST /api/uploads
```

Corpos do `PATCH /status`:

| Novo status | Corpo | Efeito |
|---|---|---|
| `aguardando_cliente` | `{ "status": "aguardando_cliente", "orcamento": { "valor": 13000, "mensagem": "..." } }` | Grava o orçamento; `total` passa a ser `orcamento.valor` |
| `em_producao` | `{ "status": "em_producao" }` | Card entra na primeira coluna do Kanban (`fila`) |
| `concluido` | `{ "status": "concluido" }` | Cria **uma** entrada no fluxo de caixa (`categoria: "venda"`, `pedidoId`). Se o lançamento falhar, a conclusão é desfeita |
| `recusado` | `{ "status": "recusado", "recusa": { "motivo": "...", "mensagem": "...", "novaDataProposta": "2026-12-20T10:00" } }` | Grava o motivo (obrigatório) e a nova data sugerida (opcional) |

#### Financeiro — prioridade ALTA (`fluxo-caixa.routes.js`)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/fluxo-caixa` | Lista lançamentos. Filtros: `?tipo=`, `?dataInicio=&dataFim=`, `?categoria=` |
| `GET` | `/api/fluxo-caixa/resumo` | Totais do período: entradas, saídas, saldo (para os cards do painel) |
| `POST` | `/api/fluxo-caixa` | Cria lançamento manual |
| `PUT` | `/api/fluxo-caixa/:id` | Edita lançamento |
| `DELETE` | `/api/fluxo-caixa/:id` | Remove lançamento manual |

> **Decidido:** ao concluir um pedido, o `pedido.service` chama `fluxoCaixaService.registrarEntradaDePedido` (service chama service, não a rota HTTP). A entrada não é duplicada (uma por `pedidoId`). Lançamentos com `pedidoId` não podem ser editados nem removidos manualmente (`400`). Como `concluido` é status final, o pedido não pode ser recusado depois.

#### Produção / Kanban — prioridade ALTA (`producao.routes.js`)

Se a produção ficar dentro do pedido (proposta da seção 4.1), este módulo quase não precisa de rotas próprias:

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/producao/kanban` | Pedidos `em_producao` agrupados por etapa: `{ "fila": [...], "massa_feita": [...], ... }` |
| `GET` | `/api/producao/painel` | Contadores calculados no banco: `{ "porStatus": {...}, "porEtapa": {...}, "entregas": { "hoje", "amanha", "proximos7Dias" } }` (entregas não contam pedidos recusados; 7 dias = hoje + 6) |

(A movimentação de cards usa `PATCH /api/pedidos/:id/etapa`.)

#### Catálogo — produtos e categorias (suporte à loja)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/produtos` | Lista produtos (`?categoria=slug`, `?disponivel=true`) — usado pela vitrine |
| `GET` | `/api/produtos/:id` | Detalhe |
| `POST` | `/api/produtos` | Cria produto (painel) |
| `PUT` | `/api/produtos/:id` | Edita |
| `DELETE` | `/api/produtos/:id` | Remove (ou `disponivel: false`) |
| `GET` | `/api/categorias` | Lista categorias |
| `POST/PUT/DELETE` | `/api/categorias...` | CRUD de categorias (painel) |

#### Autenticação — prioridade BAIXA (`auth.routes.js`, `usuario.routes.js`)

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/api/auth/cadastro` | Cria usuário (tela `cadastro.html`) |
| `POST` | `/api/auth/login` | Valida credenciais e devolve token/sessão (ver seção 7) |
| `GET` | `/api/usuarios/eu` | Dados do usuário logado |

#### Upload — (`upload.routes.js`)

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/api/uploads` | Recebe **uma** imagem (multipart, campo `arquivo`, JPG/PNG, até 4 MB) e devolve `201 { "id", "url", "tipo", "tamanho" }` |
| `GET` | `/api/uploads/:id` | Devolve a imagem (pode ser usada direto em `<img src>`) |

### 5.3 Exemplo de fluxo completo (criar pedido pela loja)

```
1. Cliente monta o pedido em pages/loja/encomenda.html
2. encomenda.js chama criarEncomenda(dados) (services/pedido-service.js):
     - se tem foto: enviarImagem() (services/upload-service.js) → POST /api/uploads → url
     - depois                                                    → POST /api/pedidos (JSON, com "encomenda")
3. validarPedidoLoja confere o body (400 se inválido; item avulso não é aceito pela loja)
4. pedido.controller → pedido.service.criar(dados, "loja"):
     - itens: preço vem do catálogo e o total é calculado no SERVIDOR
     - encomenda: total null até o orçamento
     - gera numero (contador atômico), status "pendente", etapaProducao null
5. pedido.repository insere na collection pedidos
6. Resposta 201 com o pedido criado
7. Front redireciona p/ pedido-enviado.html e monta o link do WhatsApp (seção 9)
```

---

## 6. Frontend — integração com a API

- **Toda chamada à API** fica em `assets/js/services/` (um arquivo por recurso: `pedido-service.js`, `produto-service.js`, `fluxo-caixa-service.js`…). As páginas (`assets/js/pages/`) chamam os services, nunca `fetch` direto.
- A URL base vem de `assets/js/core/config.js` (`http://localhost:3001/api` em localhost e a URL da Vercel em produção, num lugar só).
- Enquanto a API de um módulo não existe, usar `data/mocks/` (como já é feito em `mocks/home.js`) — e **remover o mock** quando o endpoint real ficar pronto.
- Padrão sugerido de service:

```js
// assets/js/services/pedido-service.js
import { API_URL } from "../core/config.js";

export async function criarPedido(dados) {
  const resposta = await fetch(`${API_URL}/api/pedidos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error((await resposta.json()).erro.mensagem);
  return resposta.json();
}
```

- Kanban (controle-producao.html): **[A decidir]** drag-and-drop nativo (API HTML5 `draggable`) ou botões "mover para →" (bem mais simples e funciona no celular — recomendado para a 1ª versão).
- Calendário (calendario.html): **[A decidir]** montar a grade do mês com JS puro (tabela 7 colunas) ou usar uma lib (ex.: FullCalendar — fugiria um pouco das tecnologias de aula). Recomendado: grade própria em JS puro consumindo `GET /api/pedidos?dataInicio=&dataFim=`.

---

## 7. Autenticação e segurança (prioridade baixa, mas ler antes de fazer)

Decisões em aberto — escolher quando o módulo for implementado:

- **[A decidir] Mecanismo de sessão:** JWT no `localStorage` (mais comum em aula, simples com API separada) vs. cookie de sessão. Com front e back em domínios diferentes na Vercel, **JWT tende a ser mais simples**.
- **[A decidir] Biblioteca de hash de senha:** `bcryptjs` (JS puro, instala fácil no Windows) é a extensão recomendada. **Nunca** salvar senha em texto puro.
- **Proteção de rotas:** `autenticacao.middleware.js` (está logado?) + `autorizacao.middleware.js` (é admin?). Regra geral:
  - Loja: `GET /api/produtos`, `GET /api/categorias`, `POST /api/pedidos` → **públicas**
  - `POST /api/pedidos/painel` (item avulso com preço livre) é a primeira rota a proteger: hoje a separação loja × painel está na rota, mas só o login impede alguém de chamá-la diretamente
  - Painel: todo o resto → **protegidas** (quando o login existir; até lá, deixar aberto e avisar na apresentação)
- **CORS:** `app.js` libera `https://caseirosdavovo.vercel.app`, qualquer `http://localhost:PORTA` / `127.0.0.1:PORTA` (desenvolvimento) e o que estiver em `CORS_ORIGINS`. Qualquer outra origem é bloqueada.
- Validar **sempre no backend** (validators), mesmo que o front já valide — o front é só conveniência.

---

## 8. Upload de imagens

> **Decidido:** imagens guardadas no **MongoDB**, recebidas pelo **multer em memória**. Rota **global** `/api/uploads`: serve para a foto de referência da encomenda e, no futuro, para a imagem do produto cadastrado pelo painel.

Por que assim: na Vercel o disco da função é temporário (um arquivo salvo em `uploads/` some), e o corpo da requisição tem limite de ~4,5 MB. Com `multer.memoryStorage()` o arquivo fica só na memória e é gravado no banco; com o limite de 4 MB, cada imagem cabe num documento comum (o MongoDB aceita até 16 MB), sem precisar de GridFS nem de serviço externo.

Fluxo (o upload não sabe "para que" é a imagem — quem usa guarda a URL):

```
1. front envia a imagem       → POST /api/uploads  (FormData, campo "arquivo")
2. API responde               ← 201 { "id": "...", "url": "https://.../api/uploads/<id>" }
3. front envia o pedido       → POST /api/pedidos  { ..., "encomenda": { ..., "fotoUrl": "<url>" } }
   (ou o produto)             → POST /api/produtos { ..., "imagemUrl": "<url>" }
4. tela mostra a imagem          <img src="<url>">  → GET /api/uploads/<id>
```

Exemplo no front:

```js
const corpo = new FormData();
corpo.append("arquivo", inputArquivo.files[0]);
const { url } = await requisitar("/uploads", { metodo: "POST", corpo }); // sem Content-Type: o navegador define
```

Camadas: `upload.middleware.js` (multer, limite e erros 400/413) → `upload.controller.js` → `upload.service.js` (confere o tipo **pelos primeiros bytes** do arquivo, não pelo nome) → `upload.repository.js` (collection `arquivos`). Regras em `config/upload.js`.

Limitações conhecidas:
- Plano gratuito do Atlas = 512 MB no total (algumas centenas de fotos). Se apertar, reduzir a imagem no front (canvas) antes de enviar.
- A rota é pública (o cliente da loja usa); quando o login existir, avaliar limite de envios por IP.
- Imagens enviadas e nunca usadas (cliente desistiu do pedido) ficam no banco; pode virar um script de limpeza em `database/`.
- As imagens dos produtos já existentes continuam em `frontend/assets/images/produtos/`.

---

## 9. Integração com WhatsApp (prioridade baixa)

**Não** usar a API oficial do WhatsApp Business (paga/burocrática). A integração é um **link `wa.me` montado no frontend**:

```js
const texto = encodeURIComponent(
  `Olá! Gostaria de fazer um pedido (#${pedido.numero}):\n` +
  pedido.itens.map(i => `• ${i.quantidade}x ${i.nome}`).join("\n") +
  `\nTotal: R$ ${formatarMoeda(pedido.total)}\nEntrega: ${dataFormatada}`
);
window.open(`https://wa.me/55XXXXXXXXXXX?text=${texto}`);
```

Fluxo: o pedido é **salvo primeiro na API** (`POST /api/pedidos`) e **depois** o cliente é levado ao WhatsApp com a mensagem pronta. Assim o painel registra o pedido mesmo que o cliente não envie a mensagem.

> **[A decidir]** Número da confeitaria: guardar no `config.js` do frontend.

---

## 10. Variáveis de ambiente

Backend — arquivo `backend/.env` (NÃO commitar; já deve estar no `.gitignore`). Na Vercel, cadastrar em *Settings → Environment Variables*.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `STRING_CONEXAO` | ✅ | String do MongoDB Atlas (`mongodb+srv://...`) |
| `DB_NAME` | opcional | Nome do banco, se não estiver na string de conexão |
| `PORT` | opcional | Porta local (padrão 3001) |
| `CORS_ORIGINS` | opcional | Origens **extras** permitidas, separadas por vírgula. O front da Vercel e o localhost já são liberados no código |
| `SEGREDO_JWT` | ✅ (login) | Segredo para assinar os tokens de login (`utils/token.js`). Sem ela, login e cadastro respondem erro |

Modelo pronto em `backend/.env.example` (`cp .env.example .env`). Exemplo de `.env`:

```
STRING_CONEXAO=mongodb+srv://usuario:senha@cluster.mongodb.net/caseirinhos
PORT=3001
CORS_ORIGINS=http://localhost:3000
```

---

## 11. Como rodar localmente

```bash
# Backend
cd backend
npm install
# criar o arquivo .env (seção 10)
npm run dev          # sobe em http://localhost:3001
# teste rápido (usa o banco): GET http://localhost:3001/api/pedidos

# Frontend
# é estático (não tem package.json, não tem npm run dev). Em outro terminal:
cd frontend
npx serve .          # abre em http://localhost:3000  (ou: python3 -m http.server 5500)
# NÃO usar a extensão Live Server: ela injeta um <script> dentro dos parciais (cai no
# primeiro </svg>) e corta o fim do arquivo — somem partes do cabeçalho e dos modais
# e o JS das páginas quebra antes de chamar a API.
# (abrir o arquivo direto no navegador também quebra os fetch de partials por CORS de file://)
# em localhost, a API aponta para http://localhost:3001/api automaticamente.
# para sobrescrever, definir globalThis.CASEIRINHOS_CONFIG = { apiBase: "..." }
# antes de carregar os módulos da página.
```

---

## 12. Ordem de desenvolvimento sugerida (backend)

Cada passo entrega algo testável (usar Postman/Insomnia/extensão REST Client antes de ligar o front):

1. **Base comum** — `utils/erro-http.js`, `utils/async-handler.js`, `middlewares/erros.middleware.js`, `middlewares/nao-encontrado.middleware.js`, `routes/index.js` com prefixo `/api`, e preencher `src/constants/`. *(Desbloqueia todo o resto.)*
2. **Catálogo** — CRUD de `categorias` e `produtos` + ligar a vitrine (substitui os mocks da home). É o CRUD mais simples, bom para aprender o fluxo das camadas.
3. **Pedidos** — CRUD completo + criação pela loja (encomenda.html).
4. **Produção** — `PATCH /etapa`, `GET /kanban` + tela controle-producao.html.
5. **Financeiro** — CRUD de lançamentos + resumo + tela fluxo-caixa.html (+ decisão do lançamento automático).
6. **Calendário** — só consome `GET /api/pedidos?dataInicio=&dataFim=` (pouco backend novo).
7. **Login** — auth + middlewares + proteger rotas do painel.
8. **WhatsApp** — link `wa.me` no fluxo da loja.

Divisão: os módulos 3, 4 e 5 podem andar em paralelo depois do passo 1, pois cada um tem sua própria fatia de camadas (routes/controller/service/repository/validator).

---

## 13. Resumo das decisões em aberto ([A decidir])

| # | Decisão | Opções | Seção |
|---|---|---|---|
| 1 | Escopo do estoque | fora do escopo / módulo próprio / campo `disponivel` | 1.1 |
| 2 | Bootstrap nas telas novas | adotar / manter CSS próprio | 2 |
| 3 | Produção: embutida no pedido ou collection própria | recomendação: embutida | 4.1 |
| 4 | Valores monetários | Resolvido: centavos inteiros na API/banco; reais na apresentação | 4.2 |
| 5 | Valores finais de status/etapas | Resolvido provisoriamente conforme os valores atuais do painel; validar com a cliente antes do backend de pedidos | 4.3 |
| 6 | `status` e `etapaProducao` separados ou campo único | Resolvido: campos separados | 4.3 |
| 7 | Formato de listas da API | array puro (recomendado) / envelope paginado | 5.1 |
| 8 | ~~DELETE de pedido~~ | **Decidido:** não existe DELETE; recusar é `PATCH /status` com `recusa.motivo` | 5.2 |
| 9 | ~~Lançamento automático no caixa~~ | **Decidido:** ao `concluido`, uma entrada por pedido | 5.2 |
| 10 | Kanban: drag-and-drop ou botões | recomendação: botões na v1 | 6 |
| 11 | Calendário: JS puro ou lib | recomendação: JS puro | 6 |
| 12 | Sessão: JWT ou cookie | recomendação: JWT | 7 |
| 13 | Hash de senha | recomendação: bcryptjs | 7 |
| 14 | CORS restrito em produção | Configurável por `CORS_ORIGINS`; informar a origem do frontend no deploy | 7 |
| 15 | Imagens em produção | repo (recomendado) / Vercel Blob / Cloudinary | 8 |
| 16 | Pasta `models/` e arquivos `catalogo*` | código de teste removido (28/11/2026); arquivos mantidos vazios para implementação futura | 3.2 |
| 17 | Uso de `database/migrations` e `seeds` | seeds de teste são úteis; migrations talvez não | 3.2 |

---

*Documento vivo: atualizar este arquivo sempre que uma decisão for fechada (trocar o **[A decidir]** pela decisão tomada e a data).*
