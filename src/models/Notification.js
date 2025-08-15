/**
 * Modelo de Notificações
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const db = require('../config/database');
const { sendEmail } = require('../utils/email');
const { sendPushNotification } = require('../utils/push');

class Notification {
  constructor(userId = null) {
    this.userId = userId;
  }

  /**
   * Criar notificação
   */
  async create(notificationData) {
    const connection = await db.getConnection();
    
    try {
      const {
        userId,
        type,
        title,
        message,
        data = {},
        actionUrl = null,
        priority = 'medium',
        sendEmail = false,
        sendPush = false
      } = notificationData;

      // Criar notificação no banco
      const [result] = await connection.query(
        `INSERT INTO notifications 
         (user_id, type, title, message, data, action_url, priority, is_read, created_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, NOW())`,
        [userId, type, message, JSON.stringify(data), actionUrl, priority]
      );

      const notificationId = result.insertId;

      // Enviar email se solicitado
      if (sendEmail) {
        await this.sendEmailNotification(userId, title, message, actionUrl);
      }

      // Enviar push se solicitado
      if (sendPush) {
        await this.sendPushNotification(userId, title, message, data);
      }

      return {
        success: true,
        notificationId,
        message: 'Notificação criada com sucesso'
      };
    } catch (error) {
      throw new Error(`Erro ao criar notificação: ${error.message}`);
    } finally {
      connection.release();
    }
  }

  /**
   * Obter notificações do usuário
   */
  async getUserNotifications(limit = 20, offset = 0, unreadOnly = false) {
    try {
      let query = `
        SELECT * FROM notifications
        WHERE user_id = ?
      `;

      if (unreadOnly) {
        query += ' AND is_read = 0';
      }

      query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';

      const notifications = await db.query(query, [this.userId, limit, offset]);

      const [total] = await db.query(
        'SELECT COUNT(*) as total FROM notifications WHERE user_id = ?' + 
        (unreadOnly ? ' AND is_read = 0' : ''),
        [this.userId]
      );

      return {
        notifications: notifications.map(notification => ({
          ...notification,
          data: JSON.parse(notification.data || '{}')
        })),
        pagination: {
          total: total.total,
          limit,
          offset
        },
        unreadCount: await this.getUnreadCount()
      };
    } catch (error) {
      throw new Error(`Erro ao obter notificações: ${error.message}`);
    }
  }

  /**
   * Marcar notificação como lida
   */
  async markAsRead(notificationId) {
    try {
      await db.query(
        'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
        [notificationId, this.userId]
      );

      return {
        success: true,
        message: 'Notificação marcada como lida'
      };
    } catch (error) {
      throw new Error(`Erro ao marcar notificação: ${error.message}`);
    }
  }

  /**
   * Marcar todas como lidas
   */
  async markAllAsRead() {
    try {
      await db.query(
        'UPDATE notifications SET is_read = 1 WHERE user_id = ?',
        [this.userId]
      );

      return {
        success: true,
        message: 'Todas as notificações marcadas como lidas'
      };
    } catch (error) {
      throw new Error(`Erro ao marcar notificações: ${error.message}`);
    }
  }

  /**
   * Deletar notificação
   */
  async delete(notificationId) {
    try {
      await db.query(
        'DELETE FROM notifications WHERE id = ? AND user_id = ?',
        [notificationId, this.userId]
      );

      return {
        success: true,
        message: 'Notificação removida'
      };
    } catch (error) {
      throw new Error(`Erro ao remover notificação: ${error.message}`);
    }
    }

  /**
   * Obter contagem de não lidas
   */
  async getUnreadCount() {
    try {
      const [result] = await db.query(
        'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0',
        [this.userId]
      );

      return result.count;
    } catch (error) {
      throw new Error(`Erro ao obter contagem: ${error.message}`);
    }
  }

  /**
   * Notificação de novo pedido
   */
  async createOrderNotification(orderId, orderNumber, total) {
    return this.create({
      userId: this.userId,
      type: 'order_created',
      title: 'Pedido Realizado',
      message: `Seu pedido #${orderNumber} foi realizado com sucesso!`,
      data: { orderId, orderNumber, total },
      actionUrl: `/orders/${orderId}`,
      priority: 'high'
    });
  }

  /**
   * Notificação de status do pedido
   */
  async createOrderStatusNotification(orderId, orderNumber, status, trackingCode = null) {
    const statusMessages = {
      'processing': 'Seu pedido está sendo processado',
      'shipped': 'Seu pedido foi enviado',
      'delivered': 'Seu pedido foi entregue',
      'cancelled': 'Seu pedido foi cancelado'
    };

    return this.create({
      userId: this.userId,
      type: 'order_status',
      title: 'Atualização do Pedido',
      message: statusMessages[status] || `Status do pedido atualizado: ${status}`,
      data: { orderId, orderNumber, status, trackingCode },
      actionUrl: `/orders/${orderId}`,
      priority: 'high'
    });
  }

  /**
   * Notificação de avaliação
   */
  async createReviewNotification(productId, reviewId, rating) {
    return this.create({
      userId: this.userId,
      type: 'review_created',
      title: 'Avaliação Registrada',
      message: `Sua avaliação de ${rating} estrela(s) foi registrada com sucesso!`,
      data: { productId, reviewId, rating },
      actionUrl: `/products/${productId}`,
      priority: 'medium'
    });
  }

  /**
   * Notificação de resposta à avaliação
   */
  async createReviewReplyNotification(reviewId, replyText) {
    return this.create({
      userId: this.userId,
      type: 'review_reply',
      title: 'Resposta à sua avaliação',
      message: `O vendedor respondeu à sua avaliação: "${replyText.substring(0, 50)}..."`,
      data: { reviewId, replyText },
      actionUrl: `/reviews/${reviewId}`,
      priority: 'medium'
    });
  }

  /**
   * Notificação de cupom
   */
  async createCouponNotification(couponCode, discount, expiryDate) {
    return this.create({
      userId: this.userId,
      type: 'coupon',
      title: 'Novo Cupom Disponível',
      message: `Use o cupom ${couponCode} para ${discount}% de desconto!`,
      data: { couponCode, discount, expiryDate },
      actionUrl: '/coupons',
      priority: 'medium'
    });
  }

  /**
   * Notificação de preço reduzido
   */
  async createPriceDropNotification(productId, productName, oldPrice, newPrice) {
    const discount = Math.round(((oldPrice - newPrice) / oldPrice) * 100);

    return this.create({
      userId: this.userId,
      type: 'price_drop',
      title: 'Preço Reduzido!',
      message: `${productName} agora custa R$ ${newPrice.toFixed(2)} (${discount}% de desconto)`,
      data: { productId, oldPrice, newPrice, discount },
      actionUrl: `/products/${productId}`,
      priority: 'medium'
    });
  }

  /**
   * Notificação de restoque
   */
  async createRestockNotification(productId, productName) {
    return this.create({
      userId: this.userId,
      type: 'restock',
      title: 'Produto Disponível Novamente',
      message: `${productName} voltou ao estoque!`,
      data: { productId },
      actionUrl: `/products/${productId}`,
      priority: 'medium'
    });
  }

  /**
   * Notificação de carrinho abandonado
   */
  async createAbandonedCartNotification(cartItems) {
    const itemCount = cartItems.length;
    const totalValue = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    return this.create({
      userId: this.userId,
      type: 'abandoned_cart',
      title: 'Seu carrinho está esperando!',
      message: `Você tem ${itemCount} item(s) no carrinho (R$ ${totalValue.toFixed(2)})`,
      data: { cartItems, totalValue },
      actionUrl: '/cart',
      priority: 'low'
    });
  }

  /**
   * Enviar notificação por email
   */
  async sendEmailNotification(userId, title, message, actionUrl = null) {
    try {
      const [user] = await db.query(
        'SELECT email, name FROM users WHERE id = ?',
        [userId]
      );

      if (!user) return;

      const emailData = {
        to: user.email,
        subject: title,
        template: 'notification',
        data: {
          name: user.name,
          message,
          actionUrl,
          year: new Date().getFullYear()
        }
      };

      await sendEmail(emailData);
    } catch (error) {
      console.error('Erro ao enviar email:', error);
    }
  }

  /**
   * Enviar notificação push
   */
  async sendPushNotification(userId, title, message, data = {}) {
    try {
      const [user] = await db.query(
        'SELECT push_token FROM users WHERE id = ?',
        [userId]
      );

      if (!user || !user.push_token) return;

      await sendPushNotification(user.push_token, {
        title,
        body: message,
        data
      });
    } catch (error) {
      console.error('Erro ao enviar push:', error);
    }
  }

  /**
   * Limpar notificações antigas
   */
  async cleanupOldNotifications(days = 30) {
    try {
      await db.query(
        'DELETE FROM notifications WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)',
        [days]
      );

      return {
        success: true,
        message: 'Notificações antigas removidas'
      };
    } catch (error) {
      throw new Error(`Erro ao limpar notificações: ${error.message}`);
    }
  }
}

module.exports = Notification;
