import { listarVitrines } from '../services/produto-service.js';
import { criarElemento } from '../core/dom.js';

const ROTULOS_MENU = {
  bolos: 'Bolos',
  docinhos: 'Docinhos',
  brownies: 'Brownies',
};

export async function ligarMenuCategorias() {
  const menu = document.querySelector('.menu-categorias');
  if (!menu || menu.dataset.menuLigado) return;
  menu.dataset.menuLigado = 'true';

  let PRODUTOS_HOME = [];
  try {
    PRODUTOS_HOME = await listarVitrines();
  } catch {
    // sem catálogo o menu abre vazio ("Nenhum produto encontrado")
  }

  const painel = menu.querySelector('.menu-categorias__painel');
  const lateral = menu.querySelector('.menu-categorias__lateral');
  const listaCategorias = menu.querySelector('[data-menu-categorias]');
  const titulo = menu.querySelector('[data-menu-titulo]');
  const grupos = menu.querySelector('[data-menu-grupos]');
  const sobreposicao = menu.querySelector('.menu-categorias__sobreposicao');
  const gatilhos = Array.from(menu.querySelectorAll('[data-menu-trigger]'));
  let categoriaSelecionada = PRODUTOS_HOME[0]?.titulo ?? '';
  let modoAberto = '';
  let ultimaEntrada = 'pointer';
  let temporizadorFechamento;

  if (!painel || !lateral || !listaCategorias || !titulo || !grupos || !sobreposicao) {
    throw new Error('A estrutura do menu de categorias está incompleta.');
  }

  menu.dataset.menuLigado = 'true';
  renderizarListaCategorias();

  menu.addEventListener('pointerover', (evento) => {
    ultimaEntrada = 'pointer';
    if (!evento.target.closest('.menu-categorias__sobreposicao')) {
      window.clearTimeout(temporizadorFechamento);
    }

    const gatilho = evento.target.closest('[data-menu-trigger]');
    if (gatilho && menu.contains(gatilho)) {
      abrirMenu(gatilho.dataset.menuTrigger);
      return;
    }

    const categoria = evento.target.closest('[data-menu-categoria]');
    if (categoria && menu.contains(categoria)) selecionarCategoria(categoria.dataset.menuCategoria);
  });

  menu.addEventListener('focusin', (evento) => {
    window.clearTimeout(temporizadorFechamento);
    const gatilho = evento.target.closest('[data-menu-trigger]');
    if (gatilho && menu.contains(gatilho)) abrirMenu(gatilho.dataset.menuTrigger);

    const categoria = evento.target.closest('[data-menu-categoria]');
    if (categoria && menu.contains(categoria)) selecionarCategoria(categoria.dataset.menuCategoria);
  });

  menu.addEventListener('click', (evento) => {
    const gatilho = evento.target.closest('[data-menu-trigger="todas"]');
    if (!gatilho) return;
    evento.preventDefault();
    abrirMenu('todas');
  });

  menu.addEventListener('pointerleave', () => {
    if (ultimaEntrada === 'keyboard' && menu.contains(document.activeElement)) return;
    agendarFechamento();
  });

  sobreposicao.addEventListener('pointerenter', agendarFechamento);

  menu.addEventListener('focusout', () => {
    window.setTimeout(() => {
      const cursorNoConteudo = menu.querySelector('.menu-categorias__lista:hover, .menu-categorias__painel:hover');
      if (!menu.contains(document.activeElement) && !cursorNoConteudo) fecharMenu();
    }, 0);
  });

  document.addEventListener('pointerdown', (evento) => {
    ultimaEntrada = 'pointer';
    if (!menu.contains(evento.target)) fecharMenu();
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && menu.classList.contains('menu-categorias--aberto')) {
      evento.preventDefault();
      const gatilhoAtivo = menu.querySelector(`[data-menu-trigger="${modoAberto}"]`);
      gatilhoAtivo?.focus();
      fecharMenu();
      return;
    }
    ultimaEntrada = 'keyboard';
  });

  window.addEventListener('resize', () => {
    if (menu.classList.contains('menu-categorias--aberto')) atualizarPosicaoSobreposicao();
  });

  gatilhos.forEach((gatilho) => gatilho.setAttribute('aria-expanded', 'false'));

  function abrirMenu(modo) {
    if (modo !== 'todas' && !ROTULOS_MENU[modo]) return;

    const mudou = modoAberto !== modo
      || !menu.classList.contains('menu-categorias--aberto');
    modoAberto = modo;
    menu.classList.add('menu-categorias--aberto');
    painel.setAttribute('aria-hidden', 'false');
    painel.inert = false;
    document.body.classList.add('menu-categorias-aberto');
    atualizarPosicaoSobreposicao();

    gatilhos.forEach((gatilho) => {
      gatilho.setAttribute('aria-expanded', String(gatilho.dataset.menuTrigger === modo));
    });

    if (mudou) {
      if (modo === 'todas') {
        lateral.hidden = false;
        const categoria = PRODUTOS_HOME.find((item) => slug(item.titulo) === slug(categoriaSelecionada))
          ?? PRODUTOS_HOME[0];
        if (categoria) selecionarCategoria(slug(categoria.titulo));
      } else {
        lateral.hidden = true;
        renderizarConteudo(ROTULOS_MENU[modo], obterCategoriasMenu(modo), true);
      }
    }
  }

  function fecharMenu() {
    if (!menu.classList.contains('menu-categorias--aberto')) return;
    window.clearTimeout(temporizadorFechamento);
    menu.classList.remove('menu-categorias--aberto');
    painel.setAttribute('aria-hidden', 'true');
    painel.inert = true;
    document.body.classList.remove('menu-categorias-aberto');
    gatilhos.forEach((gatilho) => gatilho.setAttribute('aria-expanded', 'false'));
    modoAberto = '';
  }

  function agendarFechamento() {
    if (ultimaEntrada === 'keyboard' && menu.contains(document.activeElement)) return;
    window.clearTimeout(temporizadorFechamento);
    temporizadorFechamento = window.setTimeout(() => {
      const cursorNoMenu = menu.querySelector('.menu-categorias__lista:hover, .menu-categorias__painel:hover');
      if (!cursorNoMenu) fecharMenu();
    }, 200);
  }

  function renderizarListaCategorias() {
    listaCategorias.replaceChildren(...PRODUTOS_HOME.map((categoria) => {
      const link = criarElemento('a', {
        classes: ['menu-categorias__opcao'],
        atributos: {
          href: hrefCategoria(categoria),
          'data-menu-categoria': slug(categoria.titulo),
          'aria-current': String(categoria.titulo === categoriaSelecionada),
        },
        texto: categoria.titulo,
      });
      const item = criarElemento('li');
      item.append(link);
      return item;
    }));
  }

  function selecionarCategoria(chave) {
    const categoria = PRODUTOS_HOME.find((item) => slug(item.titulo) === chave);
    if (!categoria) return;

    categoriaSelecionada = categoria.titulo;
    listaCategorias.querySelectorAll('[data-menu-categoria]').forEach((opcao) => {
      opcao.setAttribute('aria-current', String(opcao.dataset.menuCategoria === chave));
    });
    lateral.hidden = false;
    renderizarConteudo(categoria.titulo, [categoria], false);
  }

  function renderizarConteudo(rotulo, vitrines, exibirTitulosDeGrupo) {
    titulo.textContent = rotulo;
    grupos.replaceChildren();

    if (!vitrines.length) {
      grupos.append(criarElemento('p', {
        classes: ['menu-categorias__mensagem'],
        texto: 'Nenhum produto encontrado nesta categoria.',
      }));
      return;
    }

    vitrines.forEach((vitrine) => {
      const grupo = criarElemento('section', { classes: ['menu-categorias__grupo'] });
      if (exibirTitulosDeGrupo) {
        grupo.append(criarElemento('a', {
          classes: ['menu-categorias__grupo-titulo'],
          atributos: { href: hrefCategoria(vitrine) },
          texto: vitrine.titulo,
        }));
      }

      const listaProdutos = criarElemento('ul', { classes: ['menu-categorias__produtos'] });
      vitrine.produtos.forEach((produto) => {
        const link = criarElemento('a', {
          classes: ['menu-categorias__produto'],
          atributos: {
            href: hrefCategoria(vitrine),
            'aria-label': `Ver ${produto.nome} na categoria ${vitrine.titulo}`,
          },
          texto: produto.nome,
        });
        const item = criarElemento('li');
        item.append(link);
        listaProdutos.append(item);
      });
      grupo.append(listaProdutos);
      grupos.append(grupo);
    });
  }

  function obterCategoriasMenu(modo) {
    const palavras = {
      bolos: ['bolo', 'cuca', 'torta', 'sobremesa'],
      docinhos: ['doce'],
      brownies: ['brownie'],
    }[modo];
    return PRODUTOS_HOME.filter((categoria) => {
      const tituloNormalizado = normalizar(categoria.titulo);
      return palavras.some((palavra) => tituloNormalizado.includes(palavra));
    });
  }

  function hrefCategoria(categoria) {
    const prefixo = document.body.dataset.raiz ?? '';
    return `${prefixo}index.html#${slug(categoria.titulo)}`;
  }

  function atualizarPosicaoSobreposicao() {
    const topo = Math.max(0, Math.ceil(menu.getBoundingClientRect().bottom));
    menu.style.setProperty('--menu-categorias-topo', `${topo}px`);
  }
}

function normalizar(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function slug(texto) {
  return normalizar(texto).replace(/\s+/g, '-');
}