/**
 * Modelo de Carrinhos Salvos
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const db = require('../config/database');
const Cart = require('./Cart');

class SavedCart {
  constructor(userId) {
    this.userId = userId;
  }

  /**
   * Salvar carrinho atual
   */
  async save(name, description = '') {
    try {
      const cart = new Cart(this.userId);
      const summary = await cart.getSummary();

      if (summary.items.length === 0) {
        return { success: false, message: 'Carrinho está vazio' };
      }

      const savedCart = await db.query(
        'INSERT INTO saved_carts (user_id, name, description, items, total_amount, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [this.userId, name, description, JSON.stringify(summary.items), summary.total]
      );

      return { 
        success: true, 
        message: 'Carrinho salvo com sucesso',
        savedCartId: savedCart.insertId 
      };
    } catch (error) {
      throw new Error(`Erro ao salvar carrinho: ${error.message}`);
    }
  }

  /**
   * Obter carrinhos salvos do usuário
   */
  async getSavedCarts() {
    try {
      const carts = await db.query(`
        SELECT 
          id,
          name,
          description,
          items,
          total_amount,
          created_at,
          updated_at
        FROM saved_carts
        WHERE user_id = ?
        ORDER BY created_at DESC
      `, [this.userId]);

      return carts.map(cart => ({
        id: cart.id,
        name: cart.name,
        description: cart.description,
        items: JSON.parse(cart.items),
        totalAmount: parseFloat(cart.total_amount),
        createdAt: cart.created_at,
        updatedAt: cart.updated_at,
        itemCount: JSON.parse(cart.items).length
      }));
    } catch (error) {
      throw new Error(`Erro ao obter carrinhos salvos: ${error.message}`);
    }
  }

  /**
   * Carregar carrinho salvo
   */
  async load(savedCartId) {
    try {
      const [savedCart] = await db.query(
        'SELECT items FROM saved_carts WHERE id = ? AND user_id = ?',
        [savedCartId, this.userId]
      );

      if (!savedCart) {
        return { success: false, message: 'Carrinho salvo não encontrado' };
      }

      const items = JSON.parse(savedCart.items);
      const cart = new Cart(this.userId);
      
      // Limpar carrinho atual
      await cart.clear();
      
      // Adicionar itens do carrinho salvo
      for (const item of items) {
        await cart.addItem(item.product.id, item.quantity);
      }

      return { 
        success: true, 
        message: 'Carrinho carregado com sucesso',
        itemsLoaded: items.length 
      };
    } catch (error) {
      throw new Error(`Erro ao carregar carrinho salvo: ${error.message}`);
    }
  }

  /**
   * Atualizar carrinho salvo
   */
  async update(savedCartId, name, description) {
    try {
      const result = await db.query(
        'UPDATE saved_carts SET name = ?, description = ?, updated_at = NOW() WHERE id = ? AND user_id = ?',
        [name, description, savedCartId, this.userId]
      );

      if (result.affectedRows === 0) {
        return { success: false, message: 'Carrinho salvo não encontrado' };
      }

      return { success: true, message: 'Carrinho salvo atualizado com sucesso' };
    } catch (error) {
      throw new Error(`Erro ao atualizar carrinho salvo: ${error.message}`);
    }
  }

  /**
   * Deletar carrinho salvo
   */
  async delete(savedCartId) {
    try {
      const result = await db.query(
        'DELETE FROM saved_carts WHERE id = ? AND user_id = ?',
        [savedCartId, this.userId]
      );

      if (result.affectedRows === 0) {
        return { success: false, message: 'Carrinho salvo não encontrado' };
      }

      return { success: true, message: 'Carrinho salvo deletado com sucesso' };
    } catch (error) {
      throw new Error(`Erro ao deletar carrinho salvo: ${error.message}`);
    }
  }

  /**
   * Obter detalhes de um carrinho salvo
   */
  async getSavedCart(savedCartId) {
    try {
      const [cart] = await db.query(`
        SELECT 
          id,
          name,
          description,
          items,
          total_amount,
          created_at,
          updated_at
        FROM saved_carts
        WHERE id = ? AND user_id = ?
      `, [savedCartId, this.userId]);

      if (!cart) {
        return null;
      }

      return {
        id: cart.id,
        name: cart.name,
        description: cart.description,
        items: JSON.parse(cart.items),
        totalAmount: parseFloat(cart.total_amount),
        createdAt: cart.created_at,
        updatedAt: cart.updated_at,
        itemCount: JSON.parse(cart.items).length
      };
    } catch (error) {
      throw new Error(`Erro ao obter detalhes do carrinho salvo: ${error.message}`);
    }
  }
}

module.exports = SavedCart;
