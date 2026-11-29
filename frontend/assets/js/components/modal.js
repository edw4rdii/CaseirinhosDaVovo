import { criarElemento, selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';

const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function atualizarValoresMensagem(mensagem, mensagemAnterior, mensagemAtual) {
  const valoresAnteriores = mensagemAnterior.match(/R\$\s*[\d.,]+/g) ?? [];
  const valoresAtuais = mensagemAtual.match(/R\$\s*[\d.,]+/g) ?? [];
  const quantidade = Math.min(valoresAnteriores.length, valoresAtuais.length);
  let resultado = mensagem;

  for (let indice = 0; indice < quantidade; indice += 1) {
    resultado = resultado.split(valoresAnteriores[indice]).join(`\u0000${indice}\u0000`);
  }
  for (let indice = 0; indice < quantidade; indice += 1) {
    resultado = resultado.split(`\u0000${indice}\u0000`).join(valoresAtuais[indice]);
  }

  return resultado;
}

export function ligarModalEnviarOrcamento({ aoVoltar }) {
  const modal = selecionar('[data-modal-enviar-orcamento]');
  const painel = selecionar('[data-painel-lateral]');
  if (!modal || !painel) throw new Error('Não foi possível inicializar o modal de envio de orçamento.');

  const descricao = selecionar('[data-modal-descricao]', modal);
  const descricaoBase = selecionar('[data-modal-descricao-base]', modal);
  const valorBase = selecionar('[data-modal-valor-base]', modal);
  const adicionais = selecionar('[data-modal-adicionais]', modal);
  const total = selecionar('[data-modal-total]', modal);
  const mensagem = selecionar('[data-modal-mensagem]', modal);
  const contador = selecionar('[data-modal-contador]', modal);
  const mensagensEditadas = new Map();
  let overflowAnterior;
  let pedidoAtual;
  let mensagemGeradaAtual = '';
  let voltarAosDetalhes = false;

  function atualizarContador() {
    contador.textContent = String(mensagem.value.length);
  }

  function preencher(dados) {
    pedidoAtual = dados.pedido;
    descricao.textContent = `Você está enviando o orçamento do pedido nº ${pedidoAtual.numero} para ${pedidoAtual.cliente}.`;
    descricaoBase.textContent = dados.orcamento.descricaoBase;
    valorBase.textContent = dados.orcamento.valorBase == null
      ? 'A definir'
      : formatadorMoeda.format(dados.orcamento.valorBase);
    adicionais.replaceChildren(...dados.orcamento.adicionais.map((adicional) => {
      const linha = criarElemento('div', { classes: ['modal-enviar-orcamento__linha'] });
      linha.append(
        criarElemento('span', { texto: adicional.descricao }),
        criarElemento('strong', { texto: formatadorMoeda.format(adicional.valor) }),
      );
      return linha;
    }));
    total.textContent = dados.orcamento.totalDefinido
      ? formatadorMoeda.format(dados.orcamento.total)
      : 'A definir';

    mensagemGeradaAtual = dados.mensagem;
    const edicaoAnterior = mensagensEditadas.get(pedidoAtual.numero);
    mensagem.value = edicaoAnterior
      ? atualizarValoresMensagem(edicaoAnterior.texto, edicaoAnterior.gerada, dados.mensagem)
      : dados.mensagem;
    if (edicaoAnterior) {
      mensagensEditadas.set(pedidoAtual.numero, {
        texto: mensagem.value,
        gerada: dados.mensagem,
      });
    }
    atualizarContador();
  }

  function exibir() {
    overflowAnterior = document.documentElement.style.overflow;
    modal.showModal();
    document.documentElement.style.overflow = 'hidden';
  }

  function abrir(dados) {
    preencher(dados);
    if (painel.open) {
      painel.addEventListener('close', exibir, { once: true });
      painel.close();
      return;
    }
    exibir();
  }

  ouvir(modal, 'click', (evento) => {
    if (evento.target.closest('[data-modal-fechar]')) {
      voltarAosDetalhes = false;
      modal.close();
      return;
    }

    if (evento.target.closest('[data-modal-voltar]')) {
      voltarAosDetalhes = true;
      modal.close();
    }
  });

  ouvir(mensagem, 'input', () => {
    if (pedidoAtual) {
      if (mensagem.value === mensagemGeradaAtual) {
        mensagensEditadas.delete(pedidoAtual.numero);
      } else {
        mensagensEditadas.set(pedidoAtual.numero, {
          texto: mensagem.value,
          gerada: mensagemGeradaAtual,
        });
      }
    }
    atualizarContador();
  });

  ouvir(selecionar('[data-modal-redefinir]', modal), 'click', () => {
    if (!pedidoAtual) return;
    mensagensEditadas.delete(pedidoAtual.numero);
    mensagem.value = mensagemGeradaAtual;
    atualizarContador();
  });

  ouvir(modal, 'cancel', (evento) => {
    evento.preventDefault();
    voltarAosDetalhes = false;
    modal.close();
  });

  ouvir(document, 'keydown', (evento) => {
    if (evento.key === 'Escape' && modal.open) {
      evento.preventDefault();
      voltarAosDetalhes = false;
      modal.close();
    }
  });

  ouvir(modal, 'close', () => {
    document.documentElement.style.overflow = overflowAnterior ?? '';
    if (!voltarAosDetalhes) return;

    voltarAosDetalhes = false;
    aoVoltar();
  });

  return { abrir };
}