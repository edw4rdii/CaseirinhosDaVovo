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

export function ligarModalEnviarOrcamento({ aoVoltar, aoEnviar }) {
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
  const erroEnvio = selecionar('[data-modal-erro]', modal);
  const mensagensEditadas = new Map();
  let overflowAnterior;
  let pedidoAtual;
  let orcamentoAtual;
  let mensagemGeradaAtual = '';
  let voltarAosDetalhes = false;

  if (!descricao || !descricaoBase || !valorBase || !adicionais || !total || !mensagem
    || !contador || !erroEnvio || typeof aoEnviar !== 'function') {
    throw new Error('O modal de envio de orçamento está incompleto.');
  }

  function atualizarContador() {
    contador.textContent = String(mensagem.value.length);
  }

  function preencher(dados) {
    pedidoAtual = dados.pedido;
    orcamentoAtual = dados.orcamento;
    erroEnvio.textContent = '';
    erroEnvio.classList.add('oculto');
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

  ouvir(modal, 'click', async (evento) => {
    if (evento.target.closest('[data-modal-fechar]')) {
      voltarAosDetalhes = false;
      modal.close();
      return;
    }

    if (evento.target.closest('[data-modal-voltar]')) {
      voltarAosDetalhes = true;
      modal.close();
      return;
    }

    if (evento.target.closest('[data-modal-aprovar]')) {
      try {
        const telefone = String(pedidoAtual.telefone ?? '').replace(/\D/g, '');
        if (telefone.length < 10 || telefone.length > 13) {
          throw new Error('O telefone deste pedido não permite abrir uma conversa no WhatsApp.');
        }
        await aoEnviar({
          pedido: { ...pedidoAtual },
          orcamento: orcamentoAtual,
          mensagem: mensagem.value.trim(),
        });
        const telefoneWhatsApp = telefone.length <= 11 ? `55${telefone}` : telefone;
        const urlWhatsApp = `https://wa.me/${telefoneWhatsApp}?text=${encodeURIComponent(mensagem.value.trim())}`;
        window.open(urlWhatsApp, '_blank', 'noopener,noreferrer');
        modal.close();
      } catch (erro) {
        erroEnvio.textContent = erro instanceof Error
          ? erro.message
          : 'Não foi possível enviar o orçamento.';
        erroEnvio.classList.remove('oculto');
      }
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