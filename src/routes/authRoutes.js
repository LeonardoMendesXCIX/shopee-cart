/**
 * Rotas de Autenticação
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const express = require('express');
const AuthController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { 
  validateUserRegistration, 
  validateUserLogin,
  sanitizeInput 
} = require('../middleware/validation');

const router = express.Router();

/**
 * @route POST /api/auth/register
 * @desc Registrar novo usuário
 * @access Public
 */
router.post('/register', 
  sanitizeInput,
  validateUserRegistration,
  AuthController.register
);

/**
 * @route POST /api/auth/login
 * @desc Login do usuário
 * @access Public
 */
router.post('/login',
  sanitizeInput,
  validateUserLogin,
  AuthController.login
);

/**
 * @route GET /api/auth/profile
 * @desc Obter perfil do usuário logado
 * @access Private
 */
router.get('/profile',
  authenticateToken,
  AuthController.getProfile
);

/**
 * @route PUT /api/auth/profile
 * @desc Atualizar perfil do usuário
 * @access Private
 */
router.put('/profile',
  authenticateToken,
  sanitizeInput,
  AuthController.updateProfile
);

/**
 * @route PUT /api/auth/change-password
 * @desc Alterar senha do usuário
 * @access Private
 */
router.put('/change-password',
  authenticateToken,
  sanitizeInput,
  AuthController.changePassword
);

/**
 * @route POST /api/auth/logout
 * @desc Logout do usuário
 * @access Private
 */
router.post('/logout',
  authenticateToken,
  AuthController.logout
);

/**
 * @route GET /api/auth/verify
 * @desc Verificar se token é válido
 * @access Private
 */
router.get('/verify',
  authenticateToken,
  AuthController.verifyToken
);

/**
 * @route DELETE /api/auth/account
 * @desc Deletar conta do usuário
 * @access Private
 */
router.delete('/account',
  authenticateToken,
  sanitizeInput,
  AuthController.deleteAccount
);

module.exports = router;
