/**
 * Middleware de Validação de Dados
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const { body, validationResult } = require('express-validator');

/**
 * Middleware para processar erros de validação
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Dados inválidos',
      message: 'Verifique os campos e tente novamente',
      details: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  
  next();
};

/**
 * Validações para registro de usuário
 */
const validateUserRegistration = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Nome deve ter entre 2 e 100 caracteres')
    .matches(/^[a-zA-ZÀ-ÿ\s]+$/)
    .withMessage('Nome deve conter apenas letras e espaços'),
    
  body('email')
    .trim()
    .isEmail()
    .withMessage('Email deve ter um formato válido')
    .normalizeEmail()
    .isLength({ max: 255 })
    .withMessage('Email muito longo'),
    
  body('password')
    .isLength({ min: 6, max: 128 })
    .withMessage('Senha deve ter entre 6 e 128 caracteres')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Senha deve conter pelo menos: 1 letra minúscula, 1 maiúscula e 1 número'),
    
  handleValidationErrors
];

/**
 * Validações para login
 */
const validateUserLogin = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Email deve ter um formato válido')
    .normalizeEmail(),
    
  body('password')
    .notEmpty()
    .withMessage('Senha é obrigatória'),
    
  handleValidationErrors
];

/**
 * Validações para produtos
 */
const validateProduct = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Nome do produto deve ter entre 2 e 255 caracteres'),
    
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Descrição deve ter no máximo 1000 caracteres'),
    
  body('price')
    .isFloat({ min: 0.01 })
    .withMessage('Preço deve ser um número positivo maior que 0'),
    
  body('category')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Categoria deve ter no máximo 100 caracteres'),
    
  body('stock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Estoque deve ser um número inteiro não negativo'),
    
  body('image_url')
    .optional()
    .trim()
    .isURL()
    .withMessage('URL da imagem deve ser válida'),
    
  handleValidationErrors
];

/**
 * Validações para itens do carrinho
 */
const validateCartItem = [
  body('product_id')
    .isInt({ min: 1 })
    .withMessage('ID do produto deve ser um número inteiro positivo'),
    
  body('quantity')
    .isInt({ min: 1, max: 99 })
    .withMessage('Quantidade deve ser um número entre 1 e 99'),
    
  handleValidationErrors
];

/**
 * Validações para atualização de quantidade no carrinho
 */
const validateCartUpdate = [
  body('quantity')
    .isInt({ min: 0, max: 99 })
    .withMessage('Quantidade deve ser um número entre 0 e 99'),
    
  handleValidationErrors
];

/**
 * Validação de ID de parâmetro
 */
const validateId = (paramName = 'id') => [
  (req, res, next) => {
    const id = parseInt(req.params[paramName]);
    
    if (!id || id < 1) {
      return res.status(400).json({
        error: 'ID inválido',
        message: `${paramName} deve ser um número inteiro positivo`
      });
    }
    
    req.params[paramName] = id;
    next();
  }
];

/**
 * Sanitizar dados de entrada
 */
const sanitizeInput = (req, res, next) => {
  // Remover propriedades potencialmente perigosas
  const dangerousProps = ['__proto__', 'constructor', 'prototype'];
  
  const sanitizeObject = (obj) => {
    if (typeof obj !== 'object' || obj === null) return obj;
    
    for (const prop of dangerousProps) {
      delete obj[prop];
    }
    
    for (const key in obj) {
      if (typeof obj[key] === 'object') {
        obj[key] = sanitizeObject(obj[key]);
      } else if (typeof obj[key] === 'string') {
        // Remover scripts e tags HTML básicas
        obj[key] = obj[key]
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/<[^>]*>/g, '')
          .trim();
      }
    }
    
    return obj;
  };
  
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  
  next();
};

module.exports = {
  handleValidationErrors,
  validateUserRegistration,
  validateUserLogin,
  validateProduct,
  validateCartItem,
  validateCartUpdate,
  validateId,
  sanitizeInput
};
