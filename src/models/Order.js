/**
 * Modelo de Pedidos
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const db = require('../config/database');
const Cart = require('./Cart');
const Product = require('./Product');
const Notification = require('./Notification');

class Order {
  constructor(userId = null) {
    this.userId = userId;
  }

  /**
   * Criar novo pedido
   */
  async create(orderData) {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      const {
        items,
        shippingAddress,
        billingAddress = shippingAddress,
        paymentMethod,
        shippingMethod = 'standard',
        couponCode = null,
        notes = ''
      } = orderData;

      // Validar carrinho
      if (!items || items.length === 0) {
        throw new Error('Carrinho vazio');
      }

      // Calcular valores
      const cart = new Cart(this.userId);
      const cartDetails = await cart.calculateTotals(items, couponCode);

      // Gerar número do pedido
      const orderNumber = await this.generateOrderNumber();

      // Criar pedido
      const [orderResult] = await connection.query(
        `INSERT INTO orders 
         (user_id, order_number, subtotal, discount, shipping_cost, tax, total, 
          payment_method, shipping_method, coupon_code, notes, status, created_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
        [
          this.userId,
          orderNumber,
          cartDetails.subtotal,
          cartDetails.discount,
          cartDetails.shippingCost,
          cartDetails.tax,
          cartDetails.total,
          paymentMethod,
          shippingMethod,
          couponCode,
          notes
        ]
      );

      const orderId = orderResult.insertId;

      // Criar endereços
      await this.createOrderAddresses(connection, orderId, shippingAddress, billingAddress);

      // Criar itens do pedido
      await this.createOrderItems(connection, orderId, items);

      // Atualizar estoque
      await this.updateStock(connection, items);

      // Limpar carrinho
      await cart.clear();

      // Criar histórico
      await this.createOrderHistory(connection, orderId, 'pending', 'Pedido criado');

      // Enviar notificação
      const notification = new Notification(this.userId);
      await notification.createOrderNotification(orderId, orderNumber, cartDetails.total);

      await connection.commit();

      return {
        success: true,
        orderId,
        orderNumber,
        total: cartDetails.total
      };
    } catch (error) {
      await connection.rollback();
      throw new Error(`Erro ao criar pedido: ${error.message}`);
    } finally {
      connection.release();
    }
  }

  /**
   * Obter pedido por ID
   */
  async getById(orderId) {
    try {
      const [order] = await db.query(
        `SELECT o.*, 
                JSON_OBJECT(
                  'id', sa.id,
                  'fullName', sa.full_name,
                  'address', sa.address,
                  'city', sa.city,
                  'state', sa.state,
                  'zipCode', sa.zip_code,
                  'phone', sa.phone
                ) as shipping_address,
                JSON_OBJECT(
                  'id', ba.id,
                  'fullName', ba.full_name,
                  'address', ba.address,
                  'city', ba.city,
                  'state', ba.state,
                  'zipCode', ba.zip_code,
                  'phone', ba.phone
                ) as billing_address
         FROM orders o
         LEFT JOIN order_addresses sa ON o.id = sa.order_id AND sa.type = 'shipping'
         LEFT JOIN order_addresses ba ON o.id = ba.order_id AND ba.type = 'billing'
         WHERE o.id = ? AND o.user_id = ?`,
        [orderId, this.userId]
      );

      if (!order) {
        throw new Error('Pedido não encontrado');
      }

      // Obter itens
      const items = await this.getOrderItems(orderId);

      // Obter histórico
      const history = await this.getOrderHistory(orderId);

      return {
        ...order,
        items,
        history
      };
    } catch (error) {
      throw new Error(`Erro ao obter pedido: ${error.message}`);
    }
  }

  /**
   * Listar pedidos do usuário
   */
  async getUserOrders(limit = 20, offset = 0, status = null) {
    try {
      let query = `
        SELECT o.*, 
               COUNT(oi.id) as item_count,
               JSON_ARRAYAGG(
                 JSON_OBJECT(
                   'id', p.id,
                   'name', p.name,
                   'image', p.images->>'$[0]',
                   'quantity', oi.quantity
                 )
               ) as preview_items
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        LEFT JOIN products p ON oi.product_id = p.id
        WHERE o.user_id = ?
      `;

      const params = [this.userId];

      if (status) {
        query += ' AND o.status = ?';
        params.push(status);
      }

      query += `
        GROUP BY o.id
        ORDER BY o.created_at DESC
        LIMIT ? OFFSET ?
      `;

      params.push(limit, offset);

      const orders = await db.query(query, params);

      const [total] = await db.query(
        'SELECT COUNT(*) as total FROM orders WHERE user_id = ?' + 
        (status ? ' AND status = ?' : ''),
        status ? [this.userId, status] : [this.userId]
      );

      return {
        orders,
        pagination: {
          total: total.total,
          limit,
          offset
        }
      };
    } catch (error) {
      throw new Error(`Erro ao listar pedidos: ${error.message}`);
    }
  }

  /**
   * Atualizar status do pedido
   */
  async updateStatus(orderId, newStatus, notes = '') {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      // Verificar se o pedido existe
      const [order] = await connection.query(
        'SELECT * FROM orders WHERE id = ? AND user_id = ?',
        [orderId, this.userId]
      );

      if (!order) {
        throw new Error('Pedido não encontrado');
      }

      // Atualizar status
      await connection.query(
        'UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?',
        [newStatus, orderId]
      );

      // Criar histórico
      await this.createOrderHistory(connection, orderId, newStatus, notes);

      // Enviar notificação
      const notification = new Notification(this.userId);
      await notification.createOrderStatusNotification(
        orderId, 
        order.order_number, 
        newStatus,
        newStatus === 'shipped' ? order.tracking_code : null
      );

      await connection.commit();

      return {
        success: true,
        message: 'Status atualizado com sucesso'
      };
    } catch (error) {
      await connection.rollback();
      throw new Error(`Erro ao atualizar status: ${error.message}`);
    } finally {
      connection.release();
    }
  }

  /**
   * Cancelar pedido
   */
  async cancel(orderId, reason = '') {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      const [order] = await connection.query(
        'SELECT * FROM orders WHERE id = ? AND user_id = ?',
        [orderId, this.userId]
      );

      if (!order) {
        throw new Error('Pedido não encontrado');
      }

      if (!['pending', 'processing'].includes(order.status)) {
        throw new Error('Pedido não pode ser cancelado');
      }

      // Atualizar status
      await connection.query(
        'UPDATE orders SET status = ?, cancelled_at = NOW(), cancellation_reason = ? WHERE id = ?',
        ['cancelled', reason, orderId]
      );

      // Restaurar estoque
      const items = await this.getOrderItems(orderId);
      for (const item of items) {
        await connection.query(
          'UPDATE products SET stock = stock + ? WHERE id = ?',
          [item.quantity, item.product_id]
        );
      }

      // Criar histórico
      await this.createOrderHistory(connection, orderId, 'cancelled', reason);

      // Enviar notificação
      const notification = new Notification(this.userId);
      await notification.createOrderStatusNotification(
        orderId, 
        order.order_number, 
        'cancelled'
      );

      await connection.commit();

      return {
        success: true,
        message: 'Pedido cancelado com sucesso'
      };
    } catch (error) {
      await connection.rollback();
      throw new Error(`Erro ao cancelar pedido: ${error.message}`);
    } finally {
      connection.release();
    }
  }

  /**
   * Gerar número do pedido
   */
  async generateOrderNumber() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    const [result] = await db.query(
      'SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = CURDATE()'
    );

    const sequence = String(result.count + 1).padStart(4, '0');
    return `${year}${month}${day}${sequence}`;
  }

  /**
   * Criar endereços do pedido
   */
  async createOrderAddresses(connection, orderId, shippingAddress, billingAddress) {
    // Endereço de entrega
    await connection.query(
      `INSERT INTO order_addresses 
       (order_id, type, full_name, address, city, state, zip_code, phone) 
       VALUES (?, 'shipping', ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        shippingAddress.fullName,
        shippingAddress.address,
        shippingAddress.city,
        shippingAddress.state,
        shippingAddress.zipCode,
        shippingAddress.phone
      ]
    );

    // Endereço de cobrança
    await connection.query(
      `INSERT INTO order_addresses 
       (order_id, type, full_name, address, city, state, zip_code, phone) 
       VALUES (?, 'billing', ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        billingAddress.fullName,
        billingAddress.address,
        billingAddress.city,
        billingAddress.state,
        billingAddress.zipCode,
        billingAddress.phone
      ]
    );
  }

  /**
   * Criar itens do pedido
   */
  async createOrderItems(connection, orderId, items) {
    for (const item of items) {
      await connection.query(
        `INSERT INTO order_items 
         (order_id, product_id, product_name, product_image, quantity, price, total) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.productId,
          item.name,
          item.image,
          item.quantity,
          item.price,
          item.price * item.quantity
        ]
      );
    }
  }

  /**
   * Atualizar estoque
   */
  async updateStock(connection, items) {
    for (const item of items) {
      const [product] = await connection.query(
        'SELECT stock FROM products WHERE id = ?',
        [item.productId]
      );

      if (product.stock < item.quantity) {
        throw new Error(`Estoque insuficiente para ${item.name}`);
      }

      await connection.query(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.quantity, item.productId]
      );
    }
  }

  /**
   * Criar histórico do pedido
   */
  async createOrderHistory(connection, orderId, status, notes) {
    await connection.query(
      `INSERT INTO order_history 
       (order_id, status, notes, created_at) 
       VALUES (?, ?, ?, NOW())`,
      [orderId, status, notes]
    );
  }

  /**
   * Obter itens do pedido
   */
  async getOrderItems(orderId) {
    try {
      const items = await db.query(
        `SELECT oi.*, p.slug, p.images
         FROM order_items oi
         LEFT JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = ?`,
        [orderId]
      );

      return items.map(item => ({
        ...item,
        images: JSON.parse(item.images || '[]')
      }));
    } catch (error) {
      throw new Error(`Erro ao obter itens: ${error.message}`);
    }
  }

  /**
   * Obter histórico do pedido
   */
  async getOrderHistory(orderId) {
    try {
      return await db.query(
        'SELECT * FROM order_history WHERE order_id = ? ORDER BY created_at ASC',
        [orderId]
      );
    } catch (error) {
      throw new Error(`Erro ao obter histórico: ${error.message}`);
    }
  }

  /**
   * Obter estatísticas do usuário
   */
  async getUserStats() {
    try {
      const [stats] = await db.query(
        `SELECT 
          COUNT(*) as total_orders,
          SUM(CASE WHEN status = 'delivered' THEN total ELSE 0 END) as total_spent,
          COUNT(CASE WHEN status = 'delivered' THEN 1 END) as completed_orders,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
          COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_orders
         FROM orders
         WHERE user_id = ?`,
        [this.userId]
      );

      return stats;
    } catch (error) {
      throw new Error(`Erro ao obter estatísticas: ${error.message}`);
    }
  }

  /**
   * Buscar pedidos por número
   */
  async searchByNumber(orderNumber) {
    try {
      const [order] = await db.query(
        `SELECT * FROM orders 
         WHERE order_number = ? AND user_id = ?`,
        [orderNumber, this.userId]
      );

      if (!order) {
        throw new Error('Pedido não encontrado');
      }

      return order;
    } catch (error) {
      throw new Error(`Erro ao buscar pedido: ${error.message}`);
    }
  }
}

module.exports = Order;
