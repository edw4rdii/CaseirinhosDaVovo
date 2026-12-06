import { selecionar, criarElemento } from '../core/dom.js';
import { obterSessao, caminhoDaRaiz } from '../core/acesso.js';
import { sair } from '../services/auth-service.js';
import { CHAVE_CARRINHO, obterQuantidadeCarrinho } from '../services/carrinho-service.js';

export function identificarUsuarioNoCabecalho() {
  ligarContadorCarrinho();
  const sessao = obterSessao();
  const atalho = selecionar('[data-cabecalho="usuario"]');
  if (!sessao || !atalho) return;

  const { nome, perfil } = sessao.usuario;
  const ehAdmin = perfil === 'admin';
  selecionar('.atalho__rotulo', atalho).replaceChildren(
    criarElemento('small', { texto: ehAdmin ? 'Administrador' : 'Bem-vindo(a)' }),
    criarElemento('span', { classes: ['atalho__destaque'], texto: nome.trim().split(/\s+/)[0] }),
  );
  // O administrador tem o atalho para o Painel da Loja; o cliente não tem página de conta (ainda).
  atalho.setAttribute('href', ehAdmin ? caminhoDaRaiz('pages/painel/pedidos.html') : '#');

  const atalhoSair = selecionar('[data-sair]');
  if (atalhoSair) atalhoSair.hidden = false;
  ligarSair();
}

// Qualquer elemento com data-sair encerra a sessão e leva para "destino" (relativo à raiz do site).
export function ligarSair(destino = 'index.html') {
  if (document.documentElement.dataset.sairLigado) return;
  document.documentElement.dataset.sairLigado = 'true';
  document.addEventListener('click', (evento) => {
    const gatilho = evento.target.closest('[data-sair]');
    if (!gatilho) return;
    evento.preventDefault();
    sair();
    window.location.assign(caminhoDaRaiz(destino));
  });
}

export function ligarContadorCarrinho() {
  ligarDropdownAtendimento();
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

function ligarDropdownAtendimento() {
  const menu = selecionar('[data-atendimento-menu]');
  if (!menu || menu.dataset.menuAtendimentoLigado) return;

  const gatilho = selecionar('[data-atendimento-gatilho]', menu);
  const painel = selecionar('#menu-atendimento', menu);
  if (!gatilho || !painel) throw new Error('A estrutura do menu de atendimento está incompleta.');

  let ultimaEntrada = 'pointer';
  menu.dataset.menuAtendimentoLigado = 'true';

  menu.addEventListener('pointerenter', abrir);
  menu.addEventListener('pointerleave', () => {
    if (ultimaEntrada === 'keyboard' && menu.contains(document.activeElement)) return;
    fechar();
  });

  menu.addEventListener('focusin', abrir);
  menu.addEventListener('focusout', () => {
    window.setTimeout(() => {
      if (!menu.contains(document.activeElement) && !menu.matches(':hover')) fechar();
    }, 0);
  });

  gatilho.addEventListener('click', abrir);

  document.addEventListener('pointerdown', (evento) => {
    ultimaEntrada = 'pointer';
    if (!menu.contains(evento.target)) fechar();
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && menu.classList.contains('atalho-atendimento--aberto')) {
      evento.preventDefault();
      gatilho.focus();
      fechar();
      return;
    }
    ultimaEntrada = 'keyboard';
  });

  function abrir() {
    menu.classList.add('atalho-atendimento--aberto');
    gatilho.setAttribute('aria-expanded', 'true');
    painel.setAttribute('aria-hidden', 'false');
    painel.inert = false;
  }

  function fechar() {
    if (!menu.classList.contains('atalho-atendimento--aberto')) return;
    menu.classList.remove('atalho-atendimento--aberto');
    gatilho.setAttribute('aria-expanded', 'false');
    painel.setAttribute('aria-hidden', 'true');
    painel.inert = true;
  }
}
