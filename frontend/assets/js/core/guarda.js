import { obterSessao, irParaLogin, caminhoDaRaiz, CHAVE_SESSAO } from './acesso.js';
import { buscarUsuarioAutenticado } from '../services/usuario-service.js';

// Guarda das páginas do painel. É só conveniência da interface: quem protege de
// verdade os dados é o backend (rotas com autenticar + somenteAdmin).
// Devolve true se pode continuar; false se já mandou o usuário para outra página.
export async function exigirAdmin() {
  document.body.hidden = true; // não mostra o painel enquanto confere

  const sessao = obterSessao();
  if (!sessao) {
    irParaLogin();
    return false;
  }
  if (sessao.usuario.perfil !== 'admin') return negarAcesso();

  try {
    // Confirma no servidor: o perfil guardado no navegador não é confiável.
    const usuario = await buscarUsuarioAutenticado();
    if (usuario.perfil !== 'admin') return negarAcesso();
  } catch (erro) {
    // 401: o api.js já apagou a sessão e mandou para o login.
    if (erro.status === 401) return false;
    if (erro.status === 403) return negarAcesso();
    // Sem conexão ou erro do servidor: a página mostra o próprio erro e a API segue protegida.
  }

  document.body.hidden = false;
  vigiarSessao();
  return true;
}

// Cliente (ou perfil adulterado): volta para a loja.
function negarAcesso() {
  window.location.replace(caminhoDaRaiz('index.html'));
  return false;
}

// Se a sessão acabar com a página aberta, não deixa o painel utilizável:
// logout em outra aba, ou voltar pelo botão "voltar" depois de sair.
function vigiarSessao() {
  window.addEventListener('storage', (evento) => {
    if (evento.key === CHAVE_SESSAO && !obterSessao()) irParaLogin();
  });
  window.addEventListener('pageshow', (evento) => {
    if (evento.persisted && !obterSessao()) irParaLogin();
  });
}
