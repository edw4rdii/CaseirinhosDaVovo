import { requisitar } from './api.js';

// GET /api/usuarios/eu: dados do usuário dono do token (o backend confere o token).
export function buscarUsuarioAutenticado() {
  return requisitar('/usuarios/eu');
}
