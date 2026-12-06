import { montarParciais } from '../core/partials.js';
import { selecionar, selecionarTodos } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { ligarCampoSenha } from '../components/campo-senha.js';
import { definirErroCampo, definirSucessoCampo, limparErroCampo } from '../components/campo.js';
import { mascararTelefone } from '../utils/mascaras.js';
import { cadastrar } from '../services/auth-service.js';
import {
  validarEmail,
  validarIgualdade,
  validarMinimo,
  validarObrigatorio,
  validarTelefone,
} from '../utils/validadores.js';

const TAMANHO_MINIMO_SENHA = 8;
const PAGINA_LOGIN = 'login.html?cadastro=ok';
const ESPERA_REDIRECIONAMENTO_MS = 1500;

const REGRAS = [
  ['nome', (d) => validarObrigatorio(d.nome, 'Informe seu nome completo.')],
  ['email', (d) => validarObrigatorio(d.email, 'Informe seu e-mail.')
    || validarEmail(d.email, 'Insira um e-mail válido, como nome@email.com.')],
  ['telefone', (d) => validarObrigatorio(d.telefone, 'Informe seu telefone ou WhatsApp.')
    || validarTelefone(d.telefone, 'Insira um telefone válido, com DDD.')],
  ['senha', (d) => validarObrigatorio(d.senha, 'Crie uma senha.')
    || validarMinimo(d.senha, TAMANHO_MINIMO_SENHA, `A senha deve ter no mínimo ${TAMANHO_MINIMO_SENHA} caracteres.`)],
  ['confirmacao', (d) => validarObrigatorio(d.confirmacao, 'Confirme sua senha.')
    || validarIgualdade(d.senha, d.confirmacao, 'As senhas não coincidem.')],
  ['termos', (d) => (d.termos ? '' : 'Aceite os termos para continuar.')],
];

export async function iniciarCadastro() {
  await montarParciais();
  ligarCampoSenha();
  ligarFormulario(selecionar('[data-cadastro="formulario"]'));
}

function lerDados(formulario) {
  const dados = new FormData(formulario);
  return {
    nome: dados.get('nome'),
    email: dados.get('email'),
    telefone: dados.get('telefone'),
    senha: dados.get('senha'),
    confirmacao: dados.get('confirmacao'),
    termos: dados.get('termos') === 'on',
  };
}

function ligarFormulario(formulario) {
  if (!formulario) return;

  const botao = selecionar('[type="submit"]', formulario);
  const textoBotao = botao.textContent;
  const feedback = selecionar('[data-cadastro-feedback]', formulario);
  let tentouEnviar = false;
  let enviando = false;

  function campoDe(nome) {
    return selecionar(`[data-campo="${nome}"]`, formulario);
  }

  // Valida um campo e mostra erro (vermelho) ou sucesso (verde). Devolve true se há erro.
  function validarCampo(nome, dados) {
    const regra = REGRAS.find(([nomeRegra]) => nomeRegra === nome)[1];
    const erro = regra(dados);
    if (erro) definirErroCampo(campoDe(nome), erro);
    else if (nome === 'termos') limparErroCampo(campoDe(nome));
    else definirSucessoCampo(campoDe(nome));
    return Boolean(erro);
  }

  function mostrarFeedback(mensagem, tipo) {
    feedback.textContent = mensagem;
    feedback.classList.toggle('aviso--erro', tipo === 'erro');
    feedback.classList.toggle('aviso--sucesso', tipo === 'sucesso');
    feedback.classList.remove('oculto');
  }

  function limparFeedback() {
    feedback.textContent = '';
    feedback.classList.add('oculto');
  }

  function alternarEnvio(ativo) {
    enviando = ativo;
    botao.disabled = ativo;
    botao.setAttribute('aria-busy', String(ativo));
    botao.textContent = ativo ? 'Criando conta...' : textoBotao;
  }

  selecionarTodos('[data-campo]', formulario).forEach((campo) => {
    const entrada = selecionar('input', campo);
    const nome = campo.dataset.campo;
    const evento = entrada.type === 'checkbox' ? 'change' : 'input';
    ouvir(entrada, evento, () => {
      limparFeedback();
      // Antes do primeiro envio só some o erro. Depois, cada campo é revalidado ao digitar.
      if (!tentouEnviar) return limparErroCampo(campo);
      validarCampo(nome, lerDados(formulario));
      // A confirmação depende da senha: se a senha muda, ela é conferida de novo.
      if (nome === 'senha' && selecionar('[name="confirmacao"]', formulario).value) {
        validarCampo('confirmacao', lerDados(formulario));
      }
    });
  });

  const telefone = selecionar('[name="telefone"]', formulario);
  ouvir(telefone, 'input', () => {
    telefone.value = mascararTelefone(telefone.value);
  });

  ouvir(formulario, 'submit', async (evento) => {
    evento.preventDefault();
    if (enviando) return;
    tentouEnviar = true;
    limparFeedback();

    const dados = lerDados(formulario);
    const invalidos = REGRAS.filter(([nome]) => validarCampo(nome, dados));
    if (invalidos.length) {
      selecionar(`[name="${invalidos[0][0]}"]`, formulario).focus();
      return;
    }

    alternarEnvio(true);
    try {
      await cadastrar({
        nome: dados.nome.trim(),
        email: dados.email.trim().toLowerCase(),
        telefone: dados.telefone.replace(/\D/g, ''),
        senha: dados.senha,
      });
      mostrarFeedback('Conta criada com sucesso! Você será levado para a tela de login.', 'sucesso');
      botao.textContent = 'Redirecionando...';
      window.setTimeout(() => window.location.assign(PAGINA_LOGIN), ESPERA_REDIRECIONAMENTO_MS);
    } catch (erro) {
      alternarEnvio(false);
      tratarErro(erro);
    }
  });

  function tratarErro(erro) {
    if (erro.status === 400 && /e-mail já cadastrado/i.test(erro.message)) {
      definirErroCampo(campoDe('email'), 'Este e-mail já está cadastrado. Tente entrar.');
      selecionar('[name="email"]', formulario).focus();
      return;
    }
    mostrarFeedback(erro.message || 'Não foi possível criar a conta. Tente novamente.', 'erro');
  }
}

iniciarCadastro();
