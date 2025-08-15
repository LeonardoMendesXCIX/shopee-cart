/**
 * Modelo de Lista de Desejos
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const db = require('../config/database');

class Wishlist {
  constructor(userId) {
    this.userId = userId;
  }

  /**
   * Adicionar produto à lista de desejos
   */
  async addProduct(productId) {
    try {
      // Verificar se o produto existe
      const [product] = await db.query(
        'SELECT id FROM products WHERE id = ? AND active = 1',
        [productId]
      );

      if (!product) {
        return { success: false, message: 'Produto não encontrado' };
      }

      // Verificar se já está na lista
      const [existing] = await db.query(
        'SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?',
        [this.userId, productId]
      );

      if (existing) {
        return { success: false, message: 'Produto já está na lista de desejos' };
      }

      await db.query(
        'INSERT INTO wishlist (user_id, product_id, created_at) VALUES (?, ?, NOW())',
        [this.userId, productId]
      );

      return { success: true, message: 'Produto adicionado à lista de desejos' };
    } catch (error) {
      throw new Error(`Erro ao adicionar produto: ${error.message}`);
    }
  }

  /**
   * Remover produto da lista de desejos
   */
  async removeProduct(productId) {
    try {
      const result = await db.query(
        'DELETE FROM wishlist WHERE user_id = ? AND product_id = ?',
        [this.userId, productId]
      );

      if (result.affectedRows === 0) {
        return { success: false, message: 'Produto não encontrado na lista' };
      }

      return { success: true, message: 'Produto removido da lista de desejos' };
    } catch (error) {
      throw new Error(`Erro ao remover produto: ${error.message}`);
    }
  }

  /**
   * Obter lista de desejos do usuário
   */
  async getWishlist(limit = 20, offset = 0) {
    try {
      const wishlist = await db.query(`
        SELECT 
          w.id as wishlist_id,
          w.created_at as added_date,
          p.*,
          s.name as store_name,
          s.id as store_id
        FROM wishlist w
        JOIN products p ON w.product_id = p.id
        JOIN stores s ON p.store_id = s.id
        WHERE w.user_id = ? AND p.active = 1
        ORDER BY w.created_at DESC
        LIMIT ? OFFSET ?
      `, [this.userId, limit, offset]);

      const [total] = await db.query(
        'SELECT COUNT(*) as total FROM wishlist w JOIN products p ON w.product_id = p.id WHERE w.user_id = ? AND p.active = 1',
        [this.userId]
      );

      return {
        items: wishlist.map(item => ({
          ...item,
          price: parseFloat(item.price),
          discount_price: item.discount_price ? parseFloat(item.discount_price) : null,
          rating: parseFloat(item.rating || 0),
          added_date: item.added_date
        })),
        pagination: {
          total: total.total,
          limit,
          offset
        }
      };
    } catch (error) {
      throw new Error(`Erro ao obter lista de desejos: ${error.message}`);
    }
  }

  /**
   * Verificar se produto está na lista de desejos
   */
  async isInWishlist(productId) {
    try {
      const [item] = await db.query(
        'SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?',
        [this.userId, productId]
      );

      return { isInWishlist: !!item };
    } catch (error) {
      throw new Error(`Erro ao verificar lista de desejos: ${error.message}`);
    }
  }

  /**
   * Limpar lista de desejos
   */
  async clearWishlist() {
    try {
      await db.query(
        'DELETE FROM wishlist WHERE user_id = ?',
        [this.userId]
      );

      return { success: true, message: 'Lista de desejos limpa' };
    } catch (error) {
      throw new Error(`Erro ao limpar lista: ${error.message}`);
    }
  }

  /**
   * Mover produto da lista de desejos para o carrinho
   */
  async moveToCart(productId, quantity = 1) {
    try {
      const Cart = require('./Cart');
      const cart = new Cart(this.userId);

      // Verificar se produto está na lista
      const [wishlistItem] = await db.query(
        'SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?',
        [this.userId, productId]
      );

      if (!wishlistItem) {
        return { success: false, message: 'Produto não encontrado na lista de desejos' };
      }

      // Adicionar ao carrinho
      const cartResult = await cart.addItem(productId, quantity);

      if (cartResult.success) {
        // Remover da lista de desejos
        await this.removeProduct(productId);
        return { success: true, message: 'Produto movido para o carrinho' };
      }

      return cartResult;
    } catch (error) {
      throw new Error(`Erro ao mover produto: ${error.message}`);
    }
  }

  /**
   * Obter produtos em promoção na lista de desejos
   */
  async getPromotionalItems() {
    try {
      const items = await db.query(`
        SELECT 
          w.id as wishlist_id,
          w.created_at as added_date,
          p.*,
          s.name as store_name,
          (p.price - p.discount_price) as discount_value,
          ((p.price - p.discount_price) / p.price * 100) as discount_percentage
        FROM wishlist w
        JOIN products p ON w.product_id = p.id
        WHERE w.user_id = ? 
          AND p.active = 1 
          AND p.discount_price IS NOT NULL 
          AND p.discount_price < p.price
        ORDER BY discount_percentage DESC
      `, [this.userId]);

      return items.map(item => ({
        ...item,
        price: parseFloat(item.price),
        discount_price: parseFloat(item.discount_price),
        discount_value: parseFloat(item.discount_value),
        discount_percentage: parseFloat(item.discount_percentage),
        rating: parseFloat(item.rating || 0)
      }));
    } catch (error) {
      throw new Error(`Erro ao obter produtos em promoção: ${error.message}`);
    }
  }

  /**
   * Obter produtos com baixo estoque na lista de desejos
   */
  async getLowStockItems() {
    try {
      const items = await db.query(`
        SELECT 
          w.id as wishlist_id,
          w.created_at as added_date,
          p.*,
          s.name as store_name
        FROM wishlist w
        JOIN products p ON w.product_id = p.id
        WHERE w.user_id = ? 
          AND p.active = 1 
          AND p.stock_quantity <= 5
        ORDER BY p.stock_quantity ASC
      `, [this.userId]);

      return items.map(item => ({
        ...item,
        price: parseFloat(item.price),
        discount_price: item.discount_price ? parseFloat(item.discount_price) : null,
        rating: parseFloat(item.rating || 0)
      }));
    } catch (error) {
      throw new Error(`Erro ao obter produtos com baixo estoque: ${error.message}`);
    }
  }

  /**
   * Obter estatísticas da lista de desejos
   */
  async getWishlistStats() {
    try {
      const stats = await db.query(`
        SELECT 
          COUNT(*) as total_items,
          COUNT(CASE WHEN p.discount_price IS NOT NULL AND p.discount_price < p.price THEN 1 END) as promotional_items,
          COUNT(CASE WHEN p.stock_quantity <= 5 THEN 1 END) as low_stock_items,
          AVG(p.price) as avg_price,
          MAX(p.price) as max_price,
          MIN(p.price) as min_price
        FROM wishlist w
        JOIN products p ON w.product_id = p.id
        WHERE w.user_id = ? AND p.active = 1
      `, [this.userId]);

      return {
        ...stats[0],
        avg_price: parseFloat(stats[0].avg_price || 0),
        max_price: parseFloat(stats[0].max_price || 0),
        min_price: parseFloat(stats[0].min_price || 0)
      };
    } catch (error) {
      throw new Error(`Erro ao obter estatísticas: ${error.message}`);
    }
  }

  /**
   * Exportar lista de desejos
   */
  async exportWishlist(format = 'json') {
    try {
      const wishlist = await this.getWishlist(1000, 0);

      if (format === 'json') {
        return {
          success: true,
          data: wishlist.items,
          exported_at: new Date().toISOString()
        };
      }

      if (format === 'csv') {
        const csv = this.convertToCSV(wishlist.items);
        return {
          success: true,
          data: csv,
          format: 'csv',
          exported_at: new Date().toISOString()
        };
      }

      return { success: false, message: 'Formato não suportado' };
    } catch (error) {
      throw new Error(`Erro ao exportar lista: ${error.message}`);
    }
  }

  /**
   * Converter para CSV
   */
  convertToCSV(items) {
    const headers = ['Nome', 'Preço', 'Preço com Desconto', 'Loja', 'Avaliação', 'Adicionado em'];
    const rows = items.map(item => [
      item.name,
      item.price,
      item.discount_price || '',
      item.store_name,
      item.rating,
      item.added_date
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }
}

module.exports = Wishlist;
