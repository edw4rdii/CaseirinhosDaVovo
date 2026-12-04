import { selecionar, criarElemento } from '../core/dom.js';
import { obterSessao } from '../core/acesso.js';
import { CHAVE_CARRINHO, obterQuantidadeCarrinho } from '../services/carrinho-service.js';

export function identificarUsuarioNoCabecalho() {
  ligarContadorCarrinho();
  const sessao = obterSessao();
  const atalho = selecionar('[data-cabecalho="usuario"]');
  if (!sessao || !atalho) return;

  const primeiroNome = sessao.usuario.nome.trim().split(/\s+/)[0];
  selecionar('.atalho__rotulo', atalho).replaceChildren(
    criarElemento('small', { texto: 'Bem-vindo(a)' }),
    criarElemento('span', { classes: ['atalho__destaque'], texto: primeiroNome }),
  );
  atalho.setAttribute('href', '#');
}

export function ligarContadorCarrinho() {
  const atalho = selecionar('.atalho__carrinho');
  const contador = selecionar('.atalho__contador', atalho);
  if (!atalho || !contador || atalho.dataset.carrinhoLigado) return;

  const atualizar = () => {
    const quantidade = obterQuantidadeCarrinho();
    contador.textContent = String(quantidade);
    contador.hidden = quantidade === 0;
    atalho.setAttribute('aria-label', `Carrinho, ${quantidade} ${quantidade === 1 ? 'item' : 'itens'}`);
  };

  atualizar();
  atalho.dataset.carrinhoLigado = 'true';
  window.addEventListener('carrinho:alterado', atualizar);
  window.addEventListener('storage', (evento) => {
    if (evento.key === CHAVE_CARRINHO || evento.key === null) atualizar();
  });
}
