/**
 * Modelo de Carrinho
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const { runQuery, getQuery, getAllQuery } = require('../config/database');
const Product = require('./Product');

class Cart {
  constructor(userId) {
    this.userId = userId;
  }

  /**
   * Adicionar item ao carrinho
   */
  async addItem(productId, quantity = 1) {
    try {
      // Verificar se produto existe e está disponível
      const product = await Product.findById(productId);
      if (!product) {
        throw new Error('Produto não encontrado');
      }

      if (!product.isAvailable(quantity)) {
        throw new Error('Produto indisponível ou quantidade insuficiente em estoque');
      }

      // Verificar se item já existe no carrinho
      const existingItem = await getQuery(
        'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?',
        [this.userId, productId]
      );

      if (existingItem) {
        // Atualizar quantidade
        const newQuantity = existingItem.quantity + quantity;
        
        if (!product.isAvailable(newQuantity)) {
          throw new Error(`Quantidade máxima disponível: ${product.stock}`);
        }

        await runQuery(
          'UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND product_id = ?',
          [newQuantity, this.userId, productId]
        );

        return { updated: true, quantity: newQuantity };
      } else {
        // Adicionar novo item
        await runQuery(
          'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
          [this.userId, productId, quantity]
        );

        return { added: true, quantity };
      }
    } catch (error) {
      console.error('Erro ao adicionar item ao carrinho:', error);
      throw error;
    }
  }

  /**
   * Atualizar quantidade de um item
   */
  async updateItem(productId, quantity) {
    try {
      if (quantity <= 0) {
        return await this.removeItem(productId);
      }

      // Verificar se produto existe e está disponível
      const product = await Product.findById(productId);
      if (!product) {
        throw new Error('Produto não encontrado');
      }

      if (!product.isAvailable(quantity)) {
        throw new Error('Quantidade indisponível em estoque');
      }

      // Verificar se item existe no carrinho
      const existingItem = await getQuery(
        'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?',
        [this.userId, productId]
      );

      if (!existingItem) {
        throw new Error('Item não encontrado no carrinho');
      }

      // Atualizar quantidade
      await runQuery(
        'UPDATE cart_items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND product_id = ?',
        [quantity, this.userId, productId]
      );

      return { updated: true, quantity };
    } catch (error) {
      console.error('Erro ao atualizar item do carrinho:', error);
      throw error;
    }
  }

  /**
   * Remover item do carrinho
   */
  async removeItem(productId) {
    try {
      const result = await runQuery(
        'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
        [this.userId, productId]
      );

      if (result.changes === 0) {
        throw new Error('Item não encontrado no carrinho');
      }

      return { removed: true };
    } catch (error) {
      console.error('Erro ao remover item do carrinho:', error);
      throw error;
    }
  }

  /**
   * Obter todos os itens do carrinho
   */
  async getItems() {
    try {
      const items = await getAllQuery(
        `SELECT 
           ci.id,
           ci.product_id,
           ci.quantity,
           ci.created_at,
           ci.updated_at,
           p.name,
           p.description,
           p.price,
           p.image_url,
           p.category,
           p.stock,
           p.is_active,
           (ci.quantity * p.price) as subtotal
         FROM cart_items ci
         JOIN products p ON ci.product_id = p.id
         WHERE ci.user_id = ?
         ORDER BY ci.created_at DESC`,
        [this.userId]
      );

      return items.map(item => ({
        id: item.id,
        product: {
          id: item.product_id,
          name: item.name,
          description: item.description,
          price: parseFloat(item.price),
          image_url: item.image_url,
          category: item.category,
          stock: item.stock,
          is_active: Boolean(item.is_active),
          available: Boolean(item.is_active) && item.stock >= item.quantity
        },
        quantity: item.quantity,
        subtotal: parseFloat(item.subtotal),
        created_at: item.created_at,
        updated_at: item.updated_at
      }));
    } catch (error) {
      console.error('Erro ao obter itens do carrinho:', error);
      throw error;
    }
  }

  /**
   * Obter resumo do carrinho
   */
  async getSummary() {
    try {
      const items = await this.getItems();
      
      const summary = {
        items: items,
        itemCount: items.length,
        totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
        subtotal: items.reduce((sum, item) => sum + item.subtotal, 0),
        unavailableItems: items.filter(item => !item.product.available),
        availableItems: items.filter(item => item.product.available)
      };

      // Calcular taxas e total (pode ser expandido futuramente)
      summary.shipping = summary.subtotal > 100 ? 0 : 15.00; // Frete grátis acima de R$ 100
      summary.tax = summary.subtotal * 0.05; // 5% de taxa
      summary.total = summary.subtotal + summary.shipping + summary.tax;

      return summary;
    } catch (error) {
      console.error('Erro ao obter resumo do carrinho:', error);
      throw error;
    }
  }

  /**
   * Limpar carrinho
   */
  async clear() {
    try {
      const result = await runQuery(
        'DELETE FROM cart_items WHERE user_id = ?',
        [this.userId]
      );

      return { cleared: true, itemsRemoved: result.changes };
    } catch (error) {
      console.error('Erro ao limpar carrinho:', error);
      throw error;
    }
  }

  /**
   * Verificar se carrinho está vazio
   */
  async isEmpty() {
    try {
      const count = await getQuery(
        'SELECT COUNT(*) as count FROM cart_items WHERE user_id = ?',
        [this.userId]
      );

      return count.count === 0;
    } catch (error) {
      console.error('Erro ao verificar se carrinho está vazio:', error);
      throw error;
    }
  }

  /**
   * Validar itens do carrinho antes do checkout
   */
  async validateItems() {
    try {
      const items = await this.getItems();
      const issues = [];

      for (const item of items) {
        if (!item.product.is_active) {
          issues.push({
            productId: item.product.id,
            productName: item.product.name,
            issue: 'Produto não está mais disponível'
          });
        } else if (item.product.stock < item.quantity) {
          issues.push({
            productId: item.product.id,
            productName: item.product.name,
            issue: `Estoque insuficiente. Disponível: ${item.product.stock}, Solicitado: ${item.quantity}`
          });
        }
      }

      return {
        valid: issues.length === 0,
        issues: issues,
        validItems: items.filter(item => 
          item.product.is_active && item.product.stock >= item.quantity
        )
      };
    } catch (error) {
      console.error('Erro ao validar itens do carrinho:', error);
      throw error;
    }
  }

  /**
   * Mover carrinho para pedido (usado durante checkout)
   */
  async moveToOrder(orderId) {
    try {
      const validation = await this.validateItems();
      
      if (!validation.valid) {
        throw new Error('Carrinho contém itens inválidos');
      }

      const items = validation.validItems;
      
      // Inserir itens no pedido
      for (const item of items) {
        await runQuery(
          'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
          [orderId, item.product.id, item.quantity, item.product.price]
        );

        // Reduzir estoque
        await runQuery(
          'UPDATE products SET stock = stock - ? WHERE id = ?',
          [item.quantity, item.product.id]
        );
      }

      // Limpar carrinho
      await this.clear();

      return { success: true, itemsMoved: items.length };
    } catch (error) {
      console.error('Erro ao mover carrinho para pedido:', error);
      throw error;
    }
  }

  /**
   * Obter estatísticas do carrinho
   */
  async getStats() {
    try {
      const summary = await this.getSummary();
      
      return {
        totalItems: summary.itemCount,
        totalQuantity: summary.totalQuantity,
        totalValue: summary.total,
        averageItemPrice: summary.itemCount > 0 ? summary.subtotal / summary.totalQuantity : 0,
        hasUnavailableItems: summary.unavailableItems.length > 0,
        readyForCheckout: summary.availableItems.length > 0 && summary.unavailableItems.length === 0
      };
    } catch (error) {
      console.error('Erro ao obter estatísticas do carrinho:', error);
      throw error;
    }
  }
}

module.exports = Cart;
