import ErroHttp from "../utils/erro-http.js";

const PADRAO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SENHA_MINIMA = 8;
const SENHA_MAXIMA = 72; // o bcrypt só considera os 72 primeiros bytes

const ehTexto = (valor) => typeof valor === "string";

export function validarCadastro(req, res, next) {
  const { nome, email, senha, confirmacao, telefone } = req.body ?? {};
  const erros = [];

  if (!ehTexto(nome) || !nome.trim()) {
    erros.push("nome é obrigatório");
  }

  if (!ehTexto(email) || !email.trim()) {
    erros.push("email é obrigatório");
  } else if (!PADRAO_EMAIL.test(email.trim())) {
    erros.push("email inválido");
  }

  if (!ehTexto(senha) || !senha) {
    erros.push("senha é obrigatória");
  } else if (senha.length < SENHA_MINIMA || senha.length > SENHA_MAXIMA) {
    erros.push(`senha deve ter entre ${SENHA_MINIMA} e ${SENHA_MAXIMA} caracteres`);
  }

  if (confirmacao !== undefined && confirmacao !== senha) {
    erros.push("confirmação de senha não confere");
  }

  if (telefone !== undefined && telefone !== null && telefone !== "") {
    const digitos = ehTexto(telefone) ? telefone.replace(/\D/g, "") : "";
    if (digitos.length !== 10 && digitos.length !== 11) {
      erros.push("telefone inválido (DDD + número)");
    }
  }

  if (erros.length) return next(new ErroHttp(400, erros.join("; ")));
  next();
}

export function validarLogin(req, res, next) {
  const { email, senha } = req.body ?? {};
  const erros = [];

  if (!ehTexto(email) || !email.trim()) erros.push("email é obrigatório");
  if (!ehTexto(senha) || !senha) erros.push("senha é obrigatória");

  if (erros.length) return next(new ErroHttp(400, erros.join("; ")));
  next();
}
