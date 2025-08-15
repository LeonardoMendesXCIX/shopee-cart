/**
 * Controlador de Pedidos
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const Order = require('../models/Order');
const Cart = require('../models/Cart');

class OrderController {
  /**
   * Criar pedido a partir do carrinho
   */
  static async createOrder(req, res) {
    try {
      // Verificar se carrinho não está vazio
      const cart = new Cart(req.user.id);
      const isEmpty = await cart.isEmpty();
      
      if (isEmpty) {
        return res.status(400).json({
          error: 'Carrinho vazio',
          message: 'Adicione itens ao carrinho antes de fazer o pedido'
        });
      }

      // Validar itens do carrinho
      const validation = await cart.validateItems();
      if (!validation.valid) {
        return res.status(400).json({
          error: 'Itens inválidos no carrinho',
          message: 'Alguns itens do seu carrinho não estão mais disponíveis',
          details: validation.issues
        });
      }

      // Criar pedido
      const order = await Order.createFromCart(req.user.id);
      const orderDetails = await order.getDetails();

      res.status(201).json({
        success: true,
        message: 'Pedido criado com sucesso',
        data: {
          order: orderDetails
        }
      });

    } catch (error) {
      console.error('Erro ao criar pedido:', error);

      if (error.message.includes('Carrinho está vazio')) {
        return res.status(400).json({
          error: 'Carrinho vazio',
          message: error.message
        });
      }

      if (error.message.includes('Itens inválidos')) {
        return res.status(400).json({
          error: 'Itens inválidos',
          message: error.message
        });
      }

      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao criar pedido'
      });
    }
  }

  /**
   * Obter pedidos do usuário
   */
  static async getUserOrders(req, res) {
    try {
      const { status, page = 1, limit = 10 } = req.query;
      const offset = (parseInt(page) - 1) * parseInt(limit);

      const options = {
        status,
        limit: parseInt(limit),
        offset
      };

      const orders = await Order.findByUserId(req.user.id, options);

      // Obter detalhes de cada pedido
      const ordersWithDetails = await Promise.all(
        orders.map(async (order) => {
          return await order.getDetails();
        })
      );

      res.json({
        success: true,
        data: {
          orders: ordersWithDetails,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            hasNext: orders.length === parseInt(limit),
            hasPrev: parseInt(page) > 1
          }
        }
      });

    } catch (error) {
      console.error('Erro ao obter pedidos do usuário:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao buscar pedidos'
      });
    }
  }

  /**
   * Obter pedido específico
   */
  static async getOrder(req, res) {
    try {
      const { id } = req.params;

      const order = await Order.findById(id);
      if (!order) {
        return res.status(404).json({
          error: 'Pedido não encontrado',
          message: 'O pedido solicitado não existe'
        });
      }

      // Verificar se o pedido pertence ao usuário
      if (order.user_id !== req.user.id) {
        return res.status(403).json({
          error: 'Acesso negado',
          message: 'Você não tem permissão para ver este pedido'
        });
      }

      const orderDetails = await order.getDetails();

      res.json({
        success: true,
        data: {
          order: orderDetails
        }
      });

    } catch (error) {
      console.error('Erro ao obter pedido:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao buscar pedido'
      });
    }
  }

  /**
   * Cancelar pedido
   */
  static async cancelOrder(req, res) {
    try {
      const { id } = req.params;

      const order = await Order.findById(id);
      if (!order) {
        return res.status(404).json({
          error: 'Pedido não encontrado',
          message: 'O pedido solicitado não existe'
        });
      }

      // Verificar se o pedido pertence ao usuário
      if (order.user_id !== req.user.id) {
        return res.status(403).json({
          error: 'Acesso negado',
          message: 'Você não tem permissão para cancelar este pedido'
        });
      }

      // Cancelar pedido
      await order.cancel();
      const orderDetails = await order.getDetails();

      res.json({
        success: true,
        message: 'Pedido cancelado com sucesso',
        data: {
          order: orderDetails
        }
      });

    } catch (error) {
      console.error('Erro ao cancelar pedido:', error);

      if (error.message.includes('já está cancelado')) {
        return res.status(400).json({
          error: 'Pedido já cancelado',
          message: error.message
        });
      }

      if (error.message.includes('Não é possível cancelar')) {
        return res.status(400).json({
          error: 'Cancelamento não permitido',
          message: error.message
        });
      }

      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao cancelar pedido'
      });
    }
  }

  /**
   * Obter estatísticas dos pedidos do usuário
   */
  static async getUserOrderStats(req, res) {
    try {
      const orders = await Order.findByUserId(req.user.id, { limit: 1000 });

      const stats = {
        total_orders: orders.length,
        pending_orders: orders.filter(o => o.status === Order.STATUS.PENDING).length,
        confirmed_orders: orders.filter(o => o.status === Order.STATUS.CONFIRMED).length,
        processing_orders: orders.filter(o => o.status === Order.STATUS.PROCESSING).length,
        shipped_orders: orders.filter(o => o.status === Order.STATUS.SHIPPED).length,
        delivered_orders: orders.filter(o => o.status === Order.STATUS.DELIVERED).length,
        completed_orders: orders.filter(o => o.status === Order.STATUS.COMPLETED).length,
        cancelled_orders: orders.filter(o => o.status === Order.STATUS.CANCELLED).length,
        total_spent: orders
          .filter(o => o.status === Order.STATUS.COMPLETED)
          .reduce((sum, o) => sum + o.total_amount, 0)
      };

      res.json({
        success: true,
        data: {
          stats
        }
      });

    } catch (error) {
      console.error('Erro ao obter estatísticas dos pedidos:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao obter estatísticas'
      });
    }
  }

  /**
   * Listar todos os pedidos (admin)
   */
  static async getAllOrders(req, res) {
    try {
      const { status, page = 1, limit = 20 } = req.query;
      const offset = (parseInt(page) - 1) * parseInt(limit);

      const options = {
        status,
        limit: parseInt(limit),
        offset
      };

      const orders = await Order.findAll(options);

      res.json({
        success: true,
        data: {
          orders,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            hasNext: orders.length === parseInt(limit),
            hasPrev: parseInt(page) > 1
          }
        }
      });

    } catch (error) {
      console.error('Erro ao listar todos os pedidos:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao buscar pedidos'
      });
    }
  }

  /**
   * Atualizar status do pedido (admin)
   */
  static async updateOrderStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status) {
        return res.status(400).json({
          error: 'Status obrigatório',
          message: 'Informe o novo status do pedido'
        });
      }

      const order = await Order.findById(id);
      if (!order) {
        return res.status(404).json({
          error: 'Pedido não encontrado',
          message: 'O pedido solicitado não existe'
        });
      }

      await order.updateStatus(status);
      const orderDetails = await order.getDetails();

      res.json({
        success: true,
        message: `Status do pedido atualizado para: ${status}`,
        data: {
          order: orderDetails
        }
      });

    } catch (error) {
      console.error('Erro ao atualizar status do pedido:', error);

      if (error.message.includes('Status inválido')) {
        return res.status(400).json({
          error: 'Status inválido',
          message: error.message
        });
      }

      if (error.message.includes('Transição inválida')) {
        return res.status(400).json({
          error: 'Transição inválida',
          message: error.message
        });
      }

      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao atualizar status do pedido'
      });
    }
  }

  /**
   * Obter estatísticas gerais dos pedidos (admin)
   */
  static async getGeneralStats(req, res) {
    try {
      const stats = await Order.getGeneralStats();

      res.json({
        success: true,
        data: {
          stats
        }
      });

    } catch (error) {
      console.error('Erro ao obter estatísticas gerais:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao obter estatísticas'
      });
    }
  }
}

module.exports = OrderController;
