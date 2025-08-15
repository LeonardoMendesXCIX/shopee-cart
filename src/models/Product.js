/**
 * Modelo de Produto
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const { runQuery, getQuery, getAllQuery } = require('../config/database');

class Product {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.description = data.description;
    this.price = parseFloat(data.price);
    this.image_url = data.image_url;
    this.category = data.category;
    this.stock = parseInt(data.stock) || 0;
    this.is_active = Boolean(data.is_active);
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  /**
   * Criar novo produto
   */
  static async create(productData) {
    try {
      const { name, description, price, image_url, category, stock = 0 } = productData;

      const result = await runQuery(
        `INSERT INTO products (name, description, price, image_url, category, stock) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [name, description, price, image_url, category, stock]
      );

      const newProduct = await Product.findById(result.id);
      return new Product(newProduct);

    } catch (error) {
      console.error('Erro ao criar produto:', error);
      throw error;
    }
  }

  /**
   * Buscar produto por ID
   */
  static async findById(id) {
    try {
      const product = await getQuery(
        'SELECT * FROM products WHERE id = ?',
        [id]
      );
      return product ? new Product(product) : null;
    } catch (error) {
      console.error('Erro ao buscar produto por ID:', error);
      throw error;
    }
  }

  /**
   * Listar todos os produtos ativos
   */
  static async findAll(options = {}) {
    try {
      const { 
        category, 
        search, 
        minPrice, 
        maxPrice, 
        inStock = true, 
        limit = 50, 
        offset = 0,
        sortBy = 'created_at',
        sortOrder = 'DESC'
      } = options;

      let query = 'SELECT * FROM products WHERE is_active = 1';
      const params = [];

      // Filtros
      if (category) {
        query += ' AND category = ?';
        params.push(category);
      }

      if (search) {
        query += ' AND (name LIKE ? OR description LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
      }

      if (minPrice !== undefined) {
        query += ' AND price >= ?';
        params.push(minPrice);
      }

      if (maxPrice !== undefined) {
        query += ' AND price <= ?';
        params.push(maxPrice);
      }

      if (inStock) {
        query += ' AND stock > 0';
      }

      // Ordenação
      const validSortFields = ['name', 'price', 'created_at', 'stock'];
      const validSortOrders = ['ASC', 'DESC'];
      
      if (validSortFields.includes(sortBy) && validSortOrders.includes(sortOrder.toUpperCase())) {
        query += ` ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;
      }

      // Paginação
      query += ' LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const products = await getAllQuery(query, params);
      return products.map(product => new Product(product));

    } catch (error) {
      console.error('Erro ao listar produtos:', error);
      throw error;
    }
  }

  /**
   * Buscar produtos por categoria
   */
  static async findByCategory(category) {
    try {
      const products = await getAllQuery(
        'SELECT * FROM products WHERE category = ? AND is_active = 1 ORDER BY name',
        [category]
      );
      return products.map(product => new Product(product));
    } catch (error) {
      console.error('Erro ao buscar produtos por categoria:', error);
      throw error;
    }
  }

  /**
   * Obter todas as categorias
   */
  static async getCategories() {
    try {
      const categories = await getAllQuery(
        'SELECT DISTINCT category FROM products WHERE is_active = 1 AND category IS NOT NULL ORDER BY category'
      );
      return categories.map(row => row.category);
    } catch (error) {
      console.error('Erro ao obter categorias:', error);
      throw error;
    }
  }

  /**
   * Buscar produtos em destaque (mais vendidos ou com maior estoque)
   */
  static async getFeatured(limit = 6) {
    try {
      const products = await getAllQuery(
        `SELECT p.*, COALESCE(sales.total_sold, 0) as total_sold
         FROM products p
         LEFT JOIN (
           SELECT product_id, SUM(quantity) as total_sold
           FROM order_items oi
           JOIN orders o ON oi.order_id = o.id
           WHERE o.status = 'completed'
           GROUP BY product_id
         ) sales ON p.id = sales.product_id
         WHERE p.is_active = 1 AND p.stock > 0
         ORDER BY total_sold DESC, p.stock DESC
         LIMIT ?`,
        [limit]
      );
      return products.map(product => new Product(product));
    } catch (error) {
      console.error('Erro ao buscar produtos em destaque:', error);
      throw error;
    }
  }

  /**
   * Atualizar produto
   */
  async update(updateData) {
    try {
      const { name, description, price, image_url, category, stock, is_active } = updateData;

      await runQuery(
        `UPDATE products SET 
         name = ?, description = ?, price = ?, image_url = ?, 
         category = ?, stock = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [
          name || this.name,
          description !== undefined ? description : this.description,
          price !== undefined ? price : this.price,
          image_url !== undefined ? image_url : this.image_url,
          category !== undefined ? category : this.category,
          stock !== undefined ? stock : this.stock,
          is_active !== undefined ? is_active : this.is_active,
          this.id
        ]
      );

      // Atualizar dados locais
      this.name = name || this.name;
      this.description = description !== undefined ? description : this.description;
      this.price = price !== undefined ? parseFloat(price) : this.price;
      this.image_url = image_url !== undefined ? image_url : this.image_url;
      this.category = category !== undefined ? category : this.category;
      this.stock = stock !== undefined ? parseInt(stock) : this.stock;
      this.is_active = is_active !== undefined ? Boolean(is_active) : this.is_active;
      this.updated_at = new Date().toISOString();

      return this;
    } catch (error) {
      console.error('Erro ao atualizar produto:', error);
      throw error;
    }
  }

  /**
   * Atualizar estoque
   */
  async updateStock(quantity, operation = 'set') {
    try {
      let newStock;

      switch (operation) {
        case 'add':
          newStock = this.stock + quantity;
          break;
        case 'subtract':
          newStock = this.stock - quantity;
          break;
        case 'set':
        default:
          newStock = quantity;
          break;
      }

      if (newStock < 0) {
        throw new Error('Estoque não pode ser negativo');
      }

      await runQuery(
        'UPDATE products SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newStock, this.id]
      );

      this.stock = newStock;
      this.updated_at = new Date().toISOString();

      return this;
    } catch (error) {
      console.error('Erro ao atualizar estoque:', error);
      throw error;
    }
  }

  /**
   * Verificar disponibilidade
   */
  isAvailable(quantity = 1) {
    return this.is_active && this.stock >= quantity;
  }

  /**
   * Desativar produto
   */
  async deactivate() {
    try {
      await this.update({ is_active: false });
      return this;
    } catch (error) {
      console.error('Erro ao desativar produto:', error);
      throw error;
    }
  }

  /**
   * Ativar produto
   */
  async activate() {
    try {
      await this.update({ is_active: true });
      return this;
    } catch (error) {
      console.error('Erro ao ativar produto:', error);
      throw error;
    }
  }

  /**
   * Deletar produto
   */
  async delete() {
    try {
      // Verificar se produto está em carrinho ou pedidos
      const inCart = await getQuery(
        'SELECT COUNT(*) as count FROM cart_items WHERE product_id = ?',
        [this.id]
      );

      const inOrders = await getQuery(
        'SELECT COUNT(*) as count FROM order_items WHERE product_id = ?',
        [this.id]
      );

      if (inCart.count > 0 || inOrders.count > 0) {
        // Se está sendo usado, apenas desativar
        await this.deactivate();
        return { deleted: false, deactivated: true };
      } else {
        // Se não está sendo usado, pode deletar
        await runQuery('DELETE FROM products WHERE id = ?', [this.id]);
        return { deleted: true, deactivated: false };
      }
    } catch (error) {
      console.error('Erro ao deletar produto:', error);
      throw error;
    }
  }

  /**
   * Obter estatísticas do produto
   */
  async getStats() {
    try {
      const stats = await getQuery(
        `SELECT 
           COALESCE(SUM(oi.quantity), 0) as total_sold,
           COALESCE(COUNT(DISTINCT o.id), 0) as total_orders,
           COALESCE(SUM(oi.quantity * oi.price), 0) as total_revenue
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE oi.product_id = ? AND o.status = 'completed'`,
        [this.id]
      );

      const cartCount = await getQuery(
        'SELECT COALESCE(SUM(quantity), 0) as in_cart FROM cart_items WHERE product_id = ?',
        [this.id]
      );

      return {
        total_sold: parseInt(stats.total_sold) || 0,
        total_orders: parseInt(stats.total_orders) || 0,
        total_revenue: parseFloat(stats.total_revenue) || 0,
        in_cart: parseInt(cartCount.in_cart) || 0,
        current_stock: this.stock
      };
    } catch (error) {
      console.error('Erro ao obter estatísticas do produto:', error);
      throw error;
    }
  }

  /**
   * Converter para JSON
   */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      price: this.price,
      image_url: this.image_url,
      category: this.category,
      stock: this.stock,
      is_active: this.is_active,
      available: this.isAvailable(),
      created_at: this.created_at,
      updated_at: this.updated_at
    };
  }
}

module.exports = Product;
