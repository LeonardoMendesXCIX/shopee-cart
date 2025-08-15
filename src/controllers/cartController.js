/**
 * Controlador de Carrinho
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const Cart = require('../models/Cart');
const Product = require('../models/Product');

class CartController {
  /**
   * Obter carrinho do usuário
   */
  static async getCart(req, res) {
    try {
      const cart = new Cart(req.user.id);
      const summary = await cart.getSummary();

      res.json({
        success: true,
        data: {
          cart: summary
        }
      });

    } catch (error) {
      console.error('Erro ao obter carrinho:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao buscar carrinho'
      });
    }
  }

  /**
   * Adicionar item ao carrinho
   */
  static async addItem(req, res) {
    try {
      const { product_id, quantity = 1 } = req.body;

      // Verificar se produto existe
      const product = await Product.findById(product_id);
      if (!product) {
        return res.status(404).json({
          error: 'Produto não encontrado',
          message: 'O produto solicitado não existe'
        });
      }

      if (!product.is_active) {
        return res.status(400).json({
          error: 'Produto indisponível',
          message: 'Este produto não está mais disponível'
        });
      }

      const cart = new Cart(req.user.id);
      const result = await cart.addItem(product_id, quantity);

      // Obter carrinho atualizado
      const summary = await cart.getSummary();

      res.json({
        success: true,
        message: result.updated ? 'Quantidade atualizada no carrinho' : 'Item adicionado ao carrinho',
        data: {
          action: result.updated ? 'updated' : 'added',
          product: product.toJSON(),
          quantity: result.quantity,
          cart: summary
        }
      });

    } catch (error) {
      console.error('Erro ao adicionar item ao carrinho:', error);

      if (error.message.includes('indisponível') || error.message.includes('insuficiente')) {
        return res.status(400).json({
          error: 'Produto indisponível',
          message: error.message
        });
      }

      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao adicionar item ao carrinho'
      });
    }
  }

  /**
   * Atualizar quantidade de item no carrinho
   */
  static async updateItem(req, res) {
    try {
      const { product_id } = req.params;
      const { quantity } = req.body;

      if (quantity < 0) {
        return res.status(400).json({
          error: 'Quantidade inválida',
          message: 'Quantidade deve ser maior ou igual a zero'
        });
      }

      const cart = new Cart(req.user.id);
      
      if (quantity === 0) {
        await cart.removeItem(product_id);
        const summary = await cart.getSummary();

        return res.json({
          success: true,
          message: 'Item removido do carrinho',
          data: {
            action: 'removed',
            cart: summary
          }
        });
      }

      const result = await cart.updateItem(product_id, quantity);
      const summary = await cart.getSummary();

      res.json({
        success: true,
        message: 'Quantidade atualizada com sucesso',
        data: {
          action: 'updated',
          quantity: result.quantity,
          cart: summary
        }
      });

    } catch (error) {
      console.error('Erro ao atualizar item do carrinho:', error);

      if (error.message.includes('não encontrado')) {
        return res.status(404).json({
          error: 'Item não encontrado',
          message: error.message
        });
      }

      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao atualizar item do carrinho'
      });
    }
  }

  /**
   * Remover item do carrinho
   */
  static async removeItem(req, res) {
    try {
      const { product_id } = req.params;

      const cart = new Cart(req.user.id);
      await cart.removeItem(product_id);

      // Obter carrinho atualizado
      const summary = await cart.getSummary();

      res.json({
        success: true,
        message: 'Item removido do carrinho com sucesso',
        data: {
          cart: summary
        }
      });

    } catch (error) {
      console.error('Erro ao remover item do carrinho:', error);

      if (error.message.includes('não encontrado')) {
        return res.status(404).json({
          error: 'Item não encontrado',
          message: 'O item não está no seu carrinho'
        });
      }

      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao remover item do carrinho'
      });
    }
  }

  /**
   * Limpar carrinho
   */
  static async clearCart(req, res) {
    try {
      const cart = new Cart(req.user.id);
      const result = await cart.clear();

      res.json({
        success: true,
        message: 'Carrinho limpo com sucesso',
        data: {
          itemsRemoved: result.itemsRemoved
        }
      });

    } catch (error) {
      console.error('Erro ao limpar carrinho:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao limpar carrinho'
      });
    }
  }

  /**
   * Obter contagem de itens no carrinho
   */
  static async getCartCount(req, res) {
    try {
      const cart = new Cart(req.user.id);
      const summary = await cart.getSummary();

      res.json({
        success: true,
        data: {
          itemCount: summary.itemCount,
          totalQuantity: summary.totalQuantity
        }
      });

    } catch (error) {
      console.error('Erro ao obter contagem do carrinho:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao obter contagem do carrinho'
      });
    }
  }

  /**
   * Validar itens do carrinho
   */
  static async validateCart(req, res) {
    try {
      const cart = new Cart(req.user.id);
      const validation = await cart.validateItems();

      res.json({
        success: true,
        data: {
          valid: validation.valid,
          issues: validation.issues,
          validItemsCount: validation.validItems.length,
          totalIssues: validation.issues.length
        }
      });

    } catch (error) {
      console.error('Erro ao validar carrinho:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao validar carrinho'
      });
    }
  }
}

module.exports = CartController;
