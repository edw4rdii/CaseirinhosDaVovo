import { montarParciais } from '../core/partials.js';
import { selecionar, selecionarTodos } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { destinoAposLogin } from '../core/acesso.js';
import { ligarCampoSenha } from '../components/campo-senha.js';
import { definirErroCampo, limparErroCampo } from '../components/campo.js';
import { entrar } from '../services/auth-service.js';
import { validarEmail, validarObrigatorio } from '../utils/validadores.js';

const REGRAS = [
  ['email', (d) => validarObrigatorio(d.email, 'Informe seu e-mail.')
    || validarEmail(d.email, 'Insira um e-mail válido, como nome@email.com.')],
  ['senha', (d) => validarObrigatorio(d.senha, 'Informe sua senha.')],
];

export async function iniciarLogin() {
  await montarParciais();
  ligarCampoSenha();
  const formulario = selecionar('[data-login="formulario"]');
  avisarContaCriada(formulario);
  ligarFormulario(formulario);
}

function avisarContaCriada(formulario) {
  if (new URLSearchParams(window.location.search).get('cadastro') !== 'ok') return;
  const feedback = selecionar('[data-login-feedback]', formulario);
  feedback.textContent = 'Conta criada com sucesso! Entre com seu e-mail e sua senha.';
  feedback.classList.add('aviso--sucesso');
  feedback.classList.remove('oculto', 'aviso--erro');
}

function ligarFormulario(formulario) {
  if (!formulario) return;

  const botao = selecionar('[type="submit"]', formulario);
  const textoBotao = botao.textContent;
  const feedback = selecionar('[data-login-feedback]', formulario);
  let enviando = false;

  function mostrarErro(mensagem) {
    feedback.textContent = mensagem;
    feedback.classList.add('aviso--erro');
    feedback.classList.remove('oculto', 'aviso--sucesso');
  }

  function limparFeedback() {
    feedback.textContent = '';
    feedback.classList.add('oculto');
  }

  function alternarEnvio(ativo) {
    enviando = ativo;
    botao.disabled = ativo;
    botao.setAttribute('aria-busy', String(ativo));
    botao.textContent = ativo ? 'Entrando...' : textoBotao;
  }

  selecionarTodos('[data-campo]', formulario).forEach((campo) => {
    ouvir(selecionar('input', campo), 'input', () => {
      limparErroCampo(campo);
      limparFeedback();
    });
  });

  ouvir(formulario, 'submit', async (evento) => {
    evento.preventDefault();
    if (enviando) return;
    limparFeedback();

    const dados = new FormData(formulario);
    const valores = { email: dados.get('email'), senha: dados.get('senha') };
    const invalidos = REGRAS.filter(([nome, validar]) => {
      const campo = selecionar(`[data-campo="${nome}"]`, formulario);
      const erro = validar(valores);
      if (erro) definirErroCampo(campo, erro);
      else limparErroCampo(campo);
      return Boolean(erro);
    });

    if (invalidos.length) {
      selecionar(`[name="${invalidos[0][0]}"]`, formulario).focus();
      return;
    }

    alternarEnvio(true);
    try {
      const usuario = await entrar({
        email: valores.email.trim().toLowerCase(),
        senha: valores.senha,
        lembrar: dados.get('lembrar') === 'on',
      });
      botao.textContent = 'Redirecionando...';
      const retorno = new URLSearchParams(window.location.search).get('retorno');
      window.location.assign(destinoAposLogin(usuario.perfil, retorno));
    } catch (erro) {
      alternarEnvio(false);
      mostrarErro(erro.message || 'Não foi possível entrar. Tente novamente.');
      if (erro.status === 401) {
        const senha = selecionar('[name="senha"]', formulario);
        senha.value = '';
        senha.focus();
      }
    }
  });
}

iniciarLogin();
