import { montarParciais } from '../core/partials.js';
import { criarElemento, selecionar, selecionarTodos } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { lerArmazenado, removerArmazenado } from '../core/armazenamento.js';
import { identificarUsuarioNoCabecalho } from '../components/cabecalho.js';
import { ligarMenuCategorias } from '../components/menu-categorias.js';
import { CHAVE_ULTIMO_PEDIDO, ROTULOS_STATUS } from '../services/pedido-service.js';
import { mascararTelefone } from '../utils/mascaras.js';
import { formatarDataHora } from '../utils/datas.js';
import { formatarMoeda } from '../utils/formatadores.js';

export async function iniciarPedidoEnviado() {
  const pedido = lerArmazenado(CHAVE_ULTIMO_PEDIDO, { temporario: true });
  if (!pedido?.numero) {
    window.location.replace('encomenda.html');
    return;
  }
  if (pedido.origem === 'carrinho' && (!Array.isArray(pedido.itens) || !pedido.itens.length)) {
    window.location.replace('carrinho.html');
    return;
  }

  await montarParciais();
  ligarMenuCategorias();
  identificarUsuarioNoCabecalho();
  preencher(pedido);

  selecionarTodos('[data-pedido="voltar"], [data-pedido="nova"]').forEach((link) => {
    ouvir(link, 'click', () => removerArmazenado(CHAVE_ULTIMO_PEDIDO, { temporario: true }));
  });
}

function definir(nome, texto) {
  const alvo = selecionar(`[data-pedido="${nome}"]`);
  if (alvo) alvo.textContent = texto;
}

function preencher(pedido) {
  definir('numero', String(pedido.numero));

  const status = selecionar('[data-pedido="status"]');
  status.textContent = ROTULOS_STATUS[pedido.status] ?? String(pedido.status ?? '');
  status.classList.add(`etiqueta-status--${pedido.status}`);

  if (pedido.origem === 'carrinho') {
    preencherPedidoCarrinho(pedido);
    return;
  }

  definir('telefone', mascararTelefone(pedido.telefone));
  Object.entries(pedido.resumo).forEach(([nome, valor]) => definir(nome, String(valor)));
}

function preencherPedidoCarrinho(pedido) {
  if (String(pedido.numero).startsWith('LOCAL-')) {
    preencherPedidoCarrinhoLocal(pedido);
    return;
  }

  selecionar('#pedido-titulo').textContent = 'Pedido recebido!';
  definir('numeroRotulo', 'Número do pedido:');
  definir('telefone', mascararTelefone(pedido.telefone));
  definir('carrinhoWhatsapp', mascararTelefone(pedido.telefone));
  definir('carrinhoNome', String(pedido.nome));
  definir('carrinhoQuantidadeItens', String(pedido.quantidadeItens));
  definir('carrinhoTipo', pedido.tipo === 'entrega' ? 'Entrega' : 'Retirada na loja');
  definir('carrinhoDataEntrega', formatarDataHora(pedido.dataEntrega));
  definir('carrinhoCriadoEm', formatarDataHora(pedido.criadoEm));
  definir('carrinhoTotal', formatarMoeda(pedido.subtotalCentavos / 100));
  const linhaEndereco = selecionar('[data-pedido-carrinho-endereco]');
  if (pedido.endereco) {
    linhaEndereco.hidden = false;
    definir('carrinhoEndereco', [
      `${pedido.endereco.rua}, ${pedido.endereco.numero}`,
      pedido.endereco.bairro,
      pedido.endereco.complemento,
    ].filter(Boolean).join(' · '));
  }
  selecionar('[data-pedido-texto]').textContent = `O pedido nº ${pedido.numero} foi registrado para ${pedido.nome}. A loja confirmará a disponibilidade e os detalhes pelo WhatsApp ${mascararTelefone(pedido.telefone)}.`;
  document.title = 'Pedido recebido | Caseirinhos da Vovó';

  selecionar('[data-pedido-encomenda]').hidden = true;
  selecionar('[data-pedido-carrinho]').hidden = false;
  selecionar('[data-pedido-aviso]').textContent = 'Seu pedido foi registrado e aguarda confirmação da loja. O total considera somente os produtos; eventuais custos de entrega serão combinados pelo WhatsApp.';
  selecionar('[data-pedido="nova"]').href = '../../index.html';
  selecionar('[data-pedido="nova"]').textContent = 'Fazer outro pedido';

  const lista = selecionar('[data-pedido-itens]');
  lista.replaceChildren(...pedido.itens.map(criarLinhaPedido));
}

function preencherPedidoCarrinhoLocal(pedido) {
  selecionar('#pedido-titulo').textContent = 'Pedido preparado!';
  definir('numeroRotulo', 'Identificador local (demonstração):');
  definir('telefone', mascararTelefone(pedido.telefone));
  definir('carrinhoWhatsapp', mascararTelefone(pedido.telefone));
  definir('carrinhoNome', String(pedido.nome));
  definir('carrinhoQuantidadeItens', String(pedido.quantidadeItens));
  definir('carrinhoCriadoEm', formatarDataHora(pedido.criadoEm));
  definir('carrinhoTotal', formatarMoeda(pedido.subtotalCentavos / 100));
  selecionar('[data-pedido-texto]').textContent = `Resumo de demonstração preparado para ${pedido.nome}, com contato pelo WhatsApp ${mascararTelefone(pedido.telefone)}. Esta etapa ainda não envia os dados à loja.`;
  document.title = 'Pedido preparado | Caseirinhos da Vovó';
  selecionar('[data-pedido-encomenda]').hidden = true;
  selecionar('[data-pedido-carrinho]').hidden = false;
  selecionar('[data-pedido-aviso]').classList.add('aviso--atencao');
  selecionar('[data-pedido-aviso]').textContent = 'Demonstração local: este resumo ainda não foi enviado à loja nem registrado em um servidor. Nenhum pedido foi confirmado pela Caseirinhos da Vovó.';
  selecionar('[data-pedido="nova"]').href = '../../index.html';
  selecionar('[data-pedido="nova"]').textContent = 'Fazer outro pedido';
  selecionar('[data-pedido-itens]').replaceChildren(...pedido.itens.map(criarLinhaPedido));
}

function criarLinhaPedido(item) {
  const linha = criarElemento('li', { classes: ['pedido-enviado__produto'] });
  const detalhes = criarElemento('div', { classes: ['pedido-enviado__produto-detalhes'] });
  detalhes.append(
    criarElemento('strong', {
      classes: ['pedido-enviado__produto-nome'],
      texto: `${item.quantidade} × ${item.nome}`,
    }),
    criarElemento('span', {
      classes: ['pedido-enviado__produto-categoria'],
      texto: `${item.categoria} · ${formatarMoeda(item.precoUnitarioCentavos / 100)}${item.unidade ? ` ${item.unidade}` : ''} cada`,
    }),
  );
  linha.append(
    detalhes,
    criarElemento('strong', {
      classes: ['pedido-enviado__produto-total'],
      texto: formatarMoeda(item.subtotalCentavos / 100),
    }),
  );
  return linha;
}

iniciarPedidoEnviado();
