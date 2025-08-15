/**
 * Modelo de Avaliações
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const db = require('../config/database');
const Product = require('./Product');
const Order = require('./Order');
const Notification = require('./Notification');

class Review {
  constructor(userId = null) {
    this.userId = userId;
  }

  /**
   * Criar nova avaliação
   */
  async create(reviewData) {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      const {
        productId,
        orderId,
        rating,
        title,
        comment,
        images = [],
        isAnonymous = false
      } = reviewData;

      // Validar dados
      if (!productId || !orderId || !rating || rating < 1 || rating > 5) {
        throw new Error('Dados inválidos para avaliação');
      }

      // Verificar se o pedido existe e foi entregue
      const order = new Order(this.userId);
      const orderDetails = await order.getById(orderId);

      if (!orderDetails || orderDetails.status !== 'delivered') {
        throw new Error('Pedido não encontrado ou não entregue');
      }

      // Verificar se o produto está no pedido
      const hasProduct = orderDetails.items.some(item => item.product_id === productId);
      if (!hasProduct) {
        throw new Error('Produto não encontrado no pedido');
      }

      // Verificar se já existe avaliação
      const [existingReview] = await connection.query(
        'SELECT id FROM reviews WHERE user_id = ? AND product_id = ? AND order_id = ?',
        [this.userId, productId, orderId]
      );

      if (existingReview) {
        throw new Error('Você já avaliou este produto neste pedido');
      }

      // Criar avaliação
      const [result] = await connection.query(
        `INSERT INTO reviews 
         (user_id, product_id, order_id, rating, title, comment, images, is_anonymous, created_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          this.userId,
          productId,
          orderId,
          rating,
          title,
          comment,
          JSON.stringify(images),
          isAnonymous
        ]
      );

      const reviewId = result.insertId;

      // Atualizar média de avaliação do produto
      await this.updateProductRating(connection, productId);

      // Criar notificação
      const notification = new Notification(this.userId);
      await notification.createReviewNotification(productId, reviewId, rating);

      await connection.commit();

      return {
        success: true,
        reviewId,
        message: 'Avaliação criada com sucesso'
      };
    } catch (error) {
      await connection.rollback();
      throw new Error(`Erro ao criar avaliação: ${error.message}`);
    } finally {
      connection.release();
    }
  }

  /**
   * Obter avaliação por ID
   */
  async getById(reviewId) {
    try {
      const [review] = await db.query(
        `SELECT r.*, 
                u.username,
                u.avatar,
                p.name as product_name,
                p.slug as product_slug,
                p.images as product_images
         FROM reviews r
         LEFT JOIN users u ON r.user_id = u.id
         LEFT JOIN products p ON r.product_id = p.id
         WHERE r.id = ?`,
        [reviewId]
      );

      if (!review) {
        throw new Error('Avaliação não encontrada');
      }

      return {
        ...review,
        images: JSON.parse(review.images || '[]'),
        product_images: JSON.parse(review.product_images || '[]')
      };
    } catch (error) {
      throw new Error(`Erro ao obter avaliação: ${error.message}`);
    }
  }

  /**
   * Listar avaliações de um produto
   */
  async getProductReviews(productId, limit = 10, offset = 0, sortBy = 'newest') {
    try {
      let orderBy = 'r.created_at DESC';
      
      switch (sortBy) {
        case 'oldest':
          orderBy = 'r.created_at ASC';
          break;
        case 'highest':
          orderBy = 'r.rating DESC, r.created_at DESC';
          break;
        case 'lowest':
          orderBy = 'r.rating ASC, r.created_at DESC';
          break;
        case 'helpful':
          orderBy = 'r.helpful_count DESC, r.created_at DESC';
          break;
        default:
          orderBy = 'r.created_at DESC';
      }

      const reviews = await db.query(
        `SELECT r.*, 
                CASE 
                  WHEN r.is_anonymous = 1 THEN 'Anonymous'
                  ELSE u.username 
                END as username,
                CASE 
                  WHEN r.is_anonymous = 1 THEN '/images/default-avatar.png'
                  ELSE u.avatar 
                END as avatar
         FROM reviews r
         LEFT JOIN users u ON r.user_id = u.id
         WHERE r.product_id = ? AND r.is_approved = 1
         ORDER BY ${orderBy}
         LIMIT ? OFFSET ?`,
        [productId, limit, offset]
      );

      const [stats] = await db.query(
        `SELECT 
          COUNT(*) as total_reviews,
          AVG(rating) as average_rating,
          COUNT(CASE WHEN rating = 5 THEN 1 END) as five_stars,
          COUNT(CASE WHEN rating = 4 THEN 1 END) as four_stars,
          COUNT(CASE WHEN rating = 3 THEN 1 END) as three_stars,
          COUNT(CASE WHEN rating = 2 THEN 1 END) as two_stars,
          COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
         FROM reviews
         WHERE product_id = ? AND is_approved = 1`,
        [productId]
      );

      return {
        reviews: reviews.map(review => ({
          ...review,
          images: JSON.parse(review.images || '[]')
        })),
        stats: {
          total: stats.total_reviews || 0,
          average: parseFloat(stats.average_rating || 0).toFixed(1),
          distribution: {
            5: stats.five_stars || 0,
            4: stats.four_stars || 0,
            3: stats.three_stars || 0,
            2: stats.two_stars || 0,
            1: stats.one_star || 0
          }
        }
      };
    } catch (error) {
      throw new Error(`Erro ao listar avaliações: ${error.message}`);
    }
  }

  /**
   * Listar avaliações do usuário
   */
  async getUserReviews(limit = 10, offset = 0) {
    try {
      const reviews = await db.query(
        `SELECT r.*, 
                p.name as product_name,
                p.slug as product_slug,
                p.images as product_images,
                o.order_number
         FROM reviews r
         LEFT JOIN products p ON r.product_id = p.id
         LEFT JOIN orders o ON r.order_id = o.id
         WHERE r.user_id = ?
         ORDER BY r.created_at DESC
         LIMIT ? OFFSET ?`,
        [this.userId, limit, offset]
      );

      const [total] = await db.query(
        'SELECT COUNT(*) as total FROM reviews WHERE user_id = ?',
        [this.userId]
      );

      return {
        reviews: reviews.map(review => ({
          ...review,
          images: JSON.parse(review.images || '[]'),
          product_images: JSON.parse(review.product_images || '[]')
        })),
        pagination: {
          total: total.total,
          limit,
          offset
        }
      };
    } catch (error) {
      throw new Error(`Erro ao listar avaliações do usuário: ${error.message}`);
    }
  }

  /**
   * Atualizar avaliação
   */
  async update(reviewId, updateData) {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      const { title, comment, images, rating } = updateData;

      // Verificar se a avaliação existe e pertence ao usuário
      const [review] = await connection.query(
        'SELECT * FROM reviews WHERE id = ? AND user_id = ?',
        [reviewId, this.userId]
      );

      if (!review) {
        throw new Error('Avaliação não encontrada');
      }

      // Atualizar campos
      const fields = [];
      const values = [];

      if (title !== undefined) {
        fields.push('title = ?');
        values.push(title);
      }

      if (comment !== undefined) {
        fields.push('comment = ?');
        values.push(comment);
      }

      if (images !== undefined) {
        fields.push('images = ?');
        values.push(JSON.stringify(images));
      }

      if (rating !== undefined) {
        fields.push('rating = ?');
        values.push(rating);
      }

      if (fields.length === 0) {
        throw new Error('Nenhum campo para atualizar');
      }

      fields.push('updated_at = NOW()');
      values.push(reviewId);

      await connection.query(
        `UPDATE reviews SET ${fields.join(', ')} WHERE id = ?`,
        values
      );

      // Atualizar média do produto se rating foi alterado
      if (rating !== undefined) {
        await this.updateProductRating(connection, review.product_id);
      }

      await connection.commit();

      return {
        success: true,
        message: 'Avaliação atualizada com sucesso'
      };
    } catch (error) {
      await connection.rollback();
      throw new Error(`Erro ao atualizar avaliação: ${error.message}`);
    } finally {
      connection.release();
    }
  }

  /**
   * Excluir avaliação
   */
  async delete(reviewId) {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      // Verificar se a avaliação existe
      const [review] = await connection.query(
        'SELECT * FROM reviews WHERE id = ? AND user_id = ?',
        [reviewId, this.userId]
      );

      if (!review) {
        throw new Error('Avaliação não encontrada');
      }

      // Excluir avaliação
      await connection.query(
        'DELETE FROM reviews WHERE id = ?',
        [reviewId]
      );

      // Atualizar média do produto
      await this.updateProductRating(connection, review.product_id);

      await connection.commit();

      return {
        success: true,
        message: 'Avaliação excluída com sucesso'
      };
    } catch (error) {
      await connection.rollback();
      throw new Error(`Erro ao excluir avaliação: ${error.message}`);
    } finally {
      connection.release();
    }
  }

  /**
   * Marcar avaliação como útil
   */
  async markHelpful(reviewId, helpful = true) {
    try {
      const [review] = await db.query(
        'SELECT * FROM reviews WHERE id = ?',
        [reviewId]
      );

      if (!review) {
        throw new Error('Avaliação não encontrada');
      }

      const operation = helpful ? '+' : '-';
      
      await db.query(
        `UPDATE reviews SET helpful_count = helpful_count ${operation} 1 WHERE id = ?`,
        [reviewId]
      );

      return {
        success: true,
        message: helpful ? 'Avaliação marcada como útil' : 'Avaliação desmarcada como útil'
      };
    } catch (error) {
      throw new Error(`Erro ao marcar avaliação: ${error.message}`);
    }
  }

  /**
   * Responder a uma avaliação (para lojistas)
   */
  async reply(reviewId, replyText) {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      // Verificar se a avaliação existe
      const [review] = await connection.query(
        'SELECT r.*, p.user_id as seller_id 
         FROM reviews r
         LEFT JOIN products p ON r.product_id = p.id
         WHERE r.id = ?',
        [reviewId]
      );

      if (!review) {
        throw new Error('Avaliação não encontrada');
      }

      if (review.seller_id !== this.userId) {
        throw new Error('Você não tem permissão para responder esta avaliação');
      }

      // Adicionar resposta
      await connection.query(
        'UPDATE reviews SET seller_reply = ?, seller_reply_at = NOW() WHERE id = ?',
        [replyText, reviewId]
      );

      // Notificar usuário
      const notification = new Notification(review.user_id);
      await notification.createReviewReplyNotification(reviewId, replyText);

      await connection.commit();

      return {
        success: true,
        message: 'Resposta adicionada com sucesso'
      };
    } catch (error) {
      await connection.rollback();
      throw new Error(`Erro ao responder avaliação: ${error.message}`);
    } finally {
      connection.release();
    }
  }

  /**
   * Atualizar média de avaliação do produto
   */
  async updateProductRating(connection, productId) {
    const [stats] = await connection.query(
      `SELECT 
        AVG(rating) as average_rating,
        COUNT(*) as total_reviews
       FROM reviews
       WHERE product_id = ? AND is_approved = 1`,
      [productId]
    );

    await connection.query(
      'UPDATE products SET rating = ?, review_count = ? WHERE id = ?',
      [
        parseFloat(stats.average_rating || 0).toFixed(1),
        stats.total_reviews || 0,
        productId
      ]
    );
  }

  /**
   * Moderar avaliação (aprovar/rejeitar)
   */
  async moderate(reviewId, action, reason = '') {
    try {
      const status = action === 'approve' ? 1 : 0;
      
      await db.query(
        'UPDATE reviews SET is_approved = ?, moderation_reason = ?, moderated_at = NOW() WHERE id = ?',
        [status, reason, reviewId]
      );

      // Atualizar média do produto se aprovado
      if (action === 'approve') {
        const [review] = await db.query(
          'SELECT product_id FROM reviews WHERE id = ?',
          [reviewId]
        );
        
        if (review) {
          await this.updateProductRating(await db.getConnection(), review.product_id);
        }
      }

      return {
        success: true,
        message: `Avaliação ${action === 'approve' ? 'aprovada' : 'rejeitada'} com sucesso`
      };
    } catch (error) {
      throw new Error(`Erro ao moderar avaliação: ${error.message}`);
    }
  }

  /**
   * Obter avaliações pendentes de moderação
   */
  async getPendingModeration(limit = 20, offset = 0) {
    try {
      const reviews = await db.query(
        `SELECT r.*, 
                u.username,
                p.name as product_name,
                p.slug as product_slug
         FROM reviews r
         LEFT JOIN users u ON r.user_id = u.id
         LEFT JOIN products p ON r.product_id = p.id
         WHERE r.is_approved IS NULL
         ORDER BY r.created_at DESC
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );

      const [total] = await db.query(
        'SELECT COUNT(*) as total FROM reviews WHERE is_approved IS NULL'
      );

      return {
        reviews: reviews.map(review => ({
          ...review,
          images: JSON.parse(review.images || '[]')
        })),
        pagination: {
          total: total.total,
          limit,
          offset
        }
      };
    } catch (error) {
      throw new Error(`Erro ao obter avaliações pendentes: ${error.message}`);
    }
  }
}

module.exports = Review;
