/**
 * Modelo de Usuário
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const bcrypt = require('bcryptjs');
const { runQuery, getQuery, getAllQuery } = require('../config/database');

class User {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.email = data.email;
    this.password = data.password;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  /**
   * Criar novo usuário
   */
  static async create(userData) {
    try {
      const { name, email, password } = userData;

      // Verificar se email já existe
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        throw new Error('Email já está em uso');
      }

      // Hash da senha
      const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // Inserir usuário no banco
      const result = await runQuery(
        `INSERT INTO users (name, email, password) VALUES (?, ?, ?)`,
        [name, email, hashedPassword]
      );

      // Buscar usuário criado
      const newUser = await User.findById(result.id);
      return new User(newUser);

    } catch (error) {
      console.error('Erro ao criar usuário:', error);
      throw error;
    }
  }

  /**
   * Buscar usuário por ID
   */
  static async findById(id) {
    try {
      const user = await getQuery(
        'SELECT * FROM users WHERE id = ?',
        [id]
      );
      return user ? new User(user) : null;
    } catch (error) {
      console.error('Erro ao buscar usuário por ID:', error);
      throw error;
    }
  }

  /**
   * Buscar usuário por email
   */
  static async findByEmail(email) {
    try {
      const user = await getQuery(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );
      return user ? new User(user) : null;
    } catch (error) {
      console.error('Erro ao buscar usuário por email:', error);
      throw error;
    }
  }

  /**
   * Listar todos os usuários (sem senha)
   */
  static async findAll() {
    try {
      const users = await getAllQuery(
        'SELECT id, name, email, created_at, updated_at FROM users ORDER BY created_at DESC'
      );
      return users.map(user => new User(user));
    } catch (error) {
      console.error('Erro ao listar usuários:', error);
      throw error;
    }
  }

  /**
   * Verificar senha
   */
  async verifyPassword(password) {
    try {
      return await bcrypt.compare(password, this.password);
    } catch (error) {
      console.error('Erro ao verificar senha:', error);
      throw error;
    }
  }

  /**
   * Atualizar dados do usuário
   */
  async update(updateData) {
    try {
      const { name, email } = updateData;
      
      // Verificar se novo email já existe (se foi alterado)
      if (email && email !== this.email) {
        const existingUser = await User.findByEmail(email);
        if (existingUser) {
          throw new Error('Email já está em uso');
        }
      }

      await runQuery(
        `UPDATE users SET name = ?, email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [name || this.name, email || this.email, this.id]
      );

      // Atualizar dados locais
      this.name = name || this.name;
      this.email = email || this.email;
      this.updated_at = new Date().toISOString();

      return this;
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error);
      throw error;
    }
  }

  /**
   * Alterar senha
   */
  async changePassword(currentPassword, newPassword) {
    try {
      // Verificar senha atual
      const isCurrentPasswordValid = await this.verifyPassword(currentPassword);
      if (!isCurrentPasswordValid) {
        throw new Error('Senha atual incorreta');
      }

      // Hash da nova senha
      const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
      const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

      // Atualizar senha no banco
      await runQuery(
        `UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [hashedNewPassword, this.id]
      );

      this.password = hashedNewPassword;
      this.updated_at = new Date().toISOString();

      return true;
    } catch (error) {
      console.error('Erro ao alterar senha:', error);
      throw error;
    }
  }

  /**
   * Deletar usuário
   */
  async delete() {
    try {
      await runQuery('DELETE FROM users WHERE id = ?', [this.id]);
      return true;
    } catch (error) {
      console.error('Erro ao deletar usuário:', error);
      throw error;
    }
  }

  /**
   * Obter estatísticas do usuário
   */
  async getStats() {
    try {
      // Total de pedidos
      const ordersResult = await getQuery(
        'SELECT COUNT(*) as total_orders, COALESCE(SUM(total_amount), 0) as total_spent FROM orders WHERE user_id = ?',
        [this.id]
      );

      // Itens no carrinho
      const cartResult = await getQuery(
        'SELECT COUNT(*) as cart_items FROM cart_items WHERE user_id = ?',
        [this.id]
      );

      return {
        total_orders: ordersResult.total_orders || 0,
        total_spent: parseFloat(ordersResult.total_spent) || 0,
        cart_items: cartResult.cart_items || 0
      };
    } catch (error) {
      console.error('Erro ao obter estatísticas do usuário:', error);
      throw error;
    }
  }

  /**
   * Converter para JSON (sem senha)
   */
  toJSON() {
    const { password, ...userWithoutPassword } = this;
    return userWithoutPassword;
  }

  /**
   * Obter dados públicos do usuário
   */
  getPublicData() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      created_at: this.created_at
    };
  }
}

module.exports = User;
