/**
 * Rotas de Produtos
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const express = require('express');
const ProductController = require('../controllers/productController');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { 
  validateProduct,
  validateId,
  sanitizeInput 
} = require('../middleware/validation');

const router = express.Router();

/**
 * @route GET /api/products
 * @desc Listar todos os produtos com filtros e paginação
 * @access Public
 * @query category, search, minPrice, maxPrice, inStock, page, limit, sortBy, sortOrder
 */
router.get('/',
  optionalAuth,
  ProductController.getProducts
);

/**
 * @route GET /api/products/featured
 * @desc Obter produtos em destaque
 * @access Public
 * @query limit
 */
router.get('/featured',
  optionalAuth,
  ProductController.getFeaturedProducts
);

/**
 * @route GET /api/products/categories
 * @desc Obter todas as categorias
 * @access Public
 */
router.get('/categories',
  ProductController.getCategories
);

/**
 * @route GET /api/products/search
 * @desc Buscar produtos
 * @access Public
 * @query q, category, minPrice, maxPrice, limit
 */
router.get('/search',
  optionalAuth,
  ProductController.searchProducts
);

/**
 * @route GET /api/products/category/:category
 * @desc Obter produtos por categoria
 * @access Public
 * @query limit
 */
router.get('/category/:category',
  optionalAuth,
  ProductController.getProductsByCategory
);

/**
 * @route GET /api/products/:id
 * @desc Obter produto por ID
 * @access Public
 */
router.get('/:id',
  validateId('id'),
  optionalAuth,
  ProductController.getProduct
);

/**
 * @route GET /api/products/:id/stats
 * @desc Obter estatísticas do produto
 * @access Public
 */
router.get('/:id/stats',
  validateId('id'),
  ProductController.getProductStats
);

/**
 * @route POST /api/products
 * @desc Criar novo produto (admin)
 * @access Private (Admin)
 */
router.post('/',
  authenticateToken,
  sanitizeInput,
  validateProduct,
  ProductController.createProduct
);

/**
 * @route PUT /api/products/:id
 * @desc Atualizar produto (admin)
 * @access Private (Admin)
 */
router.put('/:id',
  validateId('id'),
  authenticateToken,
  sanitizeInput,
  ProductController.updateProduct
);

/**
 * @route PUT /api/products/:id/stock
 * @desc Atualizar estoque do produto
 * @access Private (Admin)
 */
router.put('/:id/stock',
  validateId('id'),
  authenticateToken,
  sanitizeInput,
  ProductController.updateStock
);

/**
 * @route PUT /api/products/:id/toggle-status
 * @desc Ativar/Desativar produto
 * @access Private (Admin)
 */
router.put('/:id/toggle-status',
  validateId('id'),
  authenticateToken,
  ProductController.toggleProductStatus
);

/**
 * @route DELETE /api/products/:id
 * @desc Deletar produto (admin)
 * @access Private (Admin)
 */
router.delete('/:id',
  validateId('id'),
  authenticateToken,
  ProductController.deleteProduct
);

module.exports = router;
