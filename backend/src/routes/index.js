import {Router} from 'express';
import fluxoCaixaRoutes from './fluxo-caixa.routes.js';
import pedidoRoutes from './pedido.routes.js';
import produtoRoutes from './produto.routes.js';
import categoriaRoutes from './categoria.routes.js';
import producaoRoutes from './producao.routes.js';
import uploadRoutes from './upload.routes.js';
import authRoutes from './auth.routes.js';
import usuarioRoutes from './usuario.routes.js';

const router = Router();

// Cada módulo novo entra aqui com uma linha:
router.use('/fluxo-caixa', fluxoCaixaRoutes);
router.use('/pedidos', pedidoRoutes);
router.use('/produtos', produtoRoutes);
router.use('/categorias', categoriaRoutes);
router.use('/producao', producaoRoutes);
router.use('/uploads', uploadRoutes);
router.use('/auth', authRoutes);
router.use('/usuarios', usuarioRoutes);

export default router;