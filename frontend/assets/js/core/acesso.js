import { lerArmazenado, gravarArmazenado, removerArmazenado } from './armazenamento.js';

// Formato da sessão: { token, usuario: { id, nome, email, perfil, telefone } }
export const CHAVE_SESSAO = 'caseirinhos:sessao';

// Com "Lembrar-me" a sessão fica no localStorage (continua depois de fechar o navegador).
// Sem ele, fica no sessionStorage (some ao fechar a aba).
export function salvarSessao(sessao, { lembrar = false } = {}) {
  encerrarSessao();
  gravarArmazenado(CHAVE_SESSAO, sessao, { temporario: !lembrar });
}

export function encerrarSessao() {
  removerArmazenado(CHAVE_SESSAO);
  removerArmazenado(CHAVE_SESSAO, { temporario: true });
}

// Lê o "exp" (em segundos) do payload do JWT. Serve só para a interface saber
// que a sessão acabou; quem confere a assinatura de verdade é o backend.
function lerExpiracao(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).exp ?? null;
  } catch {
    return null;
  }
}

function sessaoExpirou(sessao) {
  const expiracao = lerExpiracao(sessao.token);
  return !expiracao || expiracao * 1000 <= Date.now();
}

// Devolve a sessão válida ou null. Sessão expirada é apagada aqui mesmo.
export function obterSessao() {
  const sessao = lerArmazenado(CHAVE_SESSAO) ?? lerArmazenado(CHAVE_SESSAO, { temporario: true });
  if (!sessao?.usuario?.nome || !sessao.token) return null;
  if (sessaoExpirou(sessao)) {
    encerrarSessao();
    return null;
  }
  return sessao;
}

export function estaAutenticado() {
  return Boolean(obterSessao());
}

// As páginas definem data-raiz no <body> (ex.: "../../"); a home não define.
export function caminhoDaRaiz(caminho) {
  return (document.body.dataset.raiz ?? '') + caminho;
}

export function ehAreaAdministrativa() {
  return window.location.pathname.includes('/pages/painel/');
}

// Manda para o login guardando a página atual em ?retorno=, para voltar depois.
export function irParaLogin() {
  const retorno = encodeURIComponent(window.location.pathname + window.location.search);
  window.location.assign(`${caminhoDaRaiz('pages/auth/login.html')}?retorno=${retorno}`);
}

// Para onde cada perfil vai depois do login. Caminhos relativos a pages/auth/.
export function destinoPorPerfil(perfil) {
  return perfil === 'admin' ? '../painel/pedidos.html' : '../../index.html';
}

// Só aceita retorno para páginas deste site (evita redirecionar para um endereço de fora)
// e nunca leva um cliente para o painel.
export function destinoAposLogin(perfil, retorno) {
  try {
    const url = new URL(retorno ?? '', window.location.origin);
    const valido = retorno
      && url.origin === window.location.origin
      && (url.pathname === '/' || url.pathname === '/index.html' || url.pathname.startsWith('/pages/'))
      && !url.pathname.startsWith('/pages/auth/')
      && (perfil === 'admin' || !url.pathname.startsWith('/pages/painel/'));
    if (valido) return url.pathname + url.search;
  } catch {
    // retorno malformado: usa o destino padrão
  }
  return destinoPorPerfil(perfil);
}
