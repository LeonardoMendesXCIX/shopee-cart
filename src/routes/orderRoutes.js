/**
 * Rotas de Pedidos
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const express = require('express');
const OrderController = require('../controllers/orderController');
const { authenticateToken } = require('../middleware/auth');
const { 
  validateId,
  sanitizeInput 
} = require('../middleware/validation');

const router = express.Router();

/**
 * @route POST /api/orders
 * @desc Criar pedido a partir do carrinho
 * @access Private
 */
router.post('/',
  authenticateToken,
  OrderController.createOrder
);

/**
 * @route GET /api/orders
 * @desc Obter pedidos do usuário
 * @access Private
 * @query status, page, limit
 */
router.get('/',
  authenticateToken,
  OrderController.getUserOrders
);

/**
 * @route GET /api/orders/stats
 * @desc Obter estatísticas dos pedidos do usuário
 * @access Private
 */
router.get('/stats',
  authenticateToken,
  OrderController.getUserOrderStats
);

/**
 * @route GET /api/orders/:id
 * @desc Obter pedido específico
 * @access Private
 */
router.get('/:id',
  validateId('id'),
  authenticateToken,
  OrderController.getOrder
);

/**
 * @route PUT /api/orders/:id/cancel
 * @desc Cancelar pedido
 * @access Private
 */
router.put('/:id/cancel',
  validateId('id'),
  authenticateToken,
  OrderController.cancelOrder
);

/**
 * @route GET /api/orders/admin/all
 * @desc Listar todos os pedidos (admin)
 * @access Private (Admin)
 * @query status, page, limit
 */
router.get('/admin/all',
  authenticateToken,
  OrderController.getAllOrders
);

/**
 * @route GET /api/orders/admin/stats
 * @desc Obter estatísticas gerais dos pedidos (admin)
 * @access Private (Admin)
 */
router.get('/admin/stats',
  authenticateToken,
  OrderController.getGeneralStats
);

/**
 * @route PUT /api/orders/admin/:id/status
 * @desc Atualizar status do pedido (admin)
 * @access Private (Admin)
 */
router.put('/admin/:id/status',
  validateId('id'),
  authenticateToken,
  sanitizeInput,
  OrderController.updateOrderStatus
);

module.exports = router;
