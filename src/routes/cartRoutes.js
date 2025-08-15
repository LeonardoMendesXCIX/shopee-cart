/**
 * Rotas de Carrinho
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const express = require('express');
const CartController = require('../controllers/cartController');
const { authenticateToken } = require('../middleware/auth');
const { 
  validateCartItem,
  validateCartUpdate,
  validateId,
  sanitizeInput 
} = require('../middleware/validation');

const router = express.Router();

/**
 * @route GET /api/cart
 * @desc Obter carrinho do usuário
 * @access Private
 */
router.get('/',
  authenticateToken,
  CartController.getCart
);

/**
 * @route GET /api/cart/count
 * @desc Obter contagem de itens no carrinho
 * @access Private
 */
router.get('/count',
  authenticateToken,
  CartController.getCartCount
);

/**
 * @route GET /api/cart/validate
 * @desc Validar itens do carrinho
 * @access Private
 */
router.get('/validate',
  authenticateToken,
  CartController.validateCart
);

/**
 * @route POST /api/cart/add
 * @desc Adicionar item ao carrinho
 * @access Private
 */
router.post('/add',
  authenticateToken,
  sanitizeInput,
  validateCartItem,
  CartController.addItem
);

/**
 * @route PUT /api/cart/item/:product_id
 * @desc Atualizar quantidade de item no carrinho
 * @access Private
 */
router.put('/item/:product_id',
  validateId('product_id'),
  authenticateToken,
  sanitizeInput,
  validateCartUpdate,
  CartController.updateItem
);

/**
 * @route DELETE /api/cart/item/:product_id
 * @desc Remover item do carrinho
 * @access Private
 */
router.delete('/item/:product_id',
  validateId('product_id'),
  authenticateToken,
  CartController.removeItem
);

/**
 * @route DELETE /api/cart/clear
 * @desc Limpar carrinho
 * @access Private
 */
router.delete('/clear',
  authenticateToken,
  CartController.clearCart
);

module.exports = router;
