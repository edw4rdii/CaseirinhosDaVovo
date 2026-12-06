import { lerArmazenado, gravarArmazenado, removerArmazenado } from './armazenamento.js';

// Formato da sessão: { token, usuario: { id, nome, email, perfil, telefone } }
export const CHAVE_SESSAO = 'caseirinhos:sessao';

// Com "Lembrar-me" a sessão fica no localStorage (continua depois de fechar o navegador).
// Sem ele, fica no sessionStorage (some ao fechar a aba).
export function salvarSessao(sessao, { lembrar = false } = {}) {
  removerArmazenado(CHAVE_SESSAO);
  removerArmazenado(CHAVE_SESSAO, { temporario: true });
  gravarArmazenado(CHAVE_SESSAO, sessao, { temporario: !lembrar });
}

export function obterSessao() {
  const sessao = lerArmazenado(CHAVE_SESSAO) ?? lerArmazenado(CHAVE_SESSAO, { temporario: true });
  return sessao?.usuario?.nome ? sessao : null;
}

export function estaAutenticado() {
  return Boolean(obterSessao());
}

// Para onde cada perfil vai depois do login. Caminhos relativos a pages/auth/.
export function destinoPorPerfil(perfil) {
  return perfil === 'admin' ? '../painel/pedidos.html' : '../../index.html';
}
