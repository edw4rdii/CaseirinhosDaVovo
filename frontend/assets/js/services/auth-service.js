import { requisitar } from './api.js';
import { salvarSessao, encerrarSessao } from '../core/acesso.js';

const CABECALHOS_JSON = { 'Content-Type': 'application/json' };

// POST /api/auth/cadastro. O perfil nunca é enviado: o backend cria sempre como "cliente".
export function cadastrar({ nome, email, telefone, senha }) {
  return requisitar('/auth/cadastro', {
    metodo: 'POST',
    cabecalhos: CABECALHOS_JSON,
    corpo: JSON.stringify({ nome, email, telefone, senha }),
  });
}

// POST /api/auth/login. Se as credenciais estiverem certas, guarda a sessão e devolve o usuário.
export async function entrar({ email, senha, lembrar = false }) {
  const { token, usuario } = await requisitar('/auth/login', {
    metodo: 'POST',
    cabecalhos: CABECALHOS_JSON,
    corpo: JSON.stringify({ email, senha }),
  });
  salvarSessao({ token, usuario }, { lembrar });
  return usuario;
}

// Logout: o token é stateless (JWT), então basta apagar a sessão do navegador.
export function sair() {
  encerrarSessao();
}
