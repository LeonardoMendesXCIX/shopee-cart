/**
 * Controlador de Produtos
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const Product = require('../models/Product');

class ProductController {
  /**
   * Listar todos os produtos
   */
  static async getProducts(req, res) {
    try {
      const {
        category,
        search,
        minPrice,
        maxPrice,
        inStock,
        page = 1,
        limit = 12,
        sortBy = 'created_at',
        sortOrder = 'DESC'
      } = req.query;

      const offset = (parseInt(page) - 1) * parseInt(limit);

      const options = {
        category,
        search,
        minPrice: minPrice ? parseFloat(minPrice) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
        inStock: inStock !== 'false',
        limit: parseInt(limit),
        offset,
        sortBy,
        sortOrder
      };

      const products = await Product.findAll(options);

      // Contar total de produtos para paginação
      const totalQuery = await Product.findAll({ ...options, limit: 1000, offset: 0 });
      const total = totalQuery.length;

      res.json({
        success: true,
        data: {
          products: products.map(product => product.toJSON()),
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            hasNext: offset + parseInt(limit) < total,
            hasPrev: parseInt(page) > 1
          }
        }
      });

    } catch (error) {
      console.error('Erro ao listar produtos:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao buscar produtos'
      });
    }
  }

  /**
   * Obter produto por ID
   */
  static async getProduct(req, res) {
    try {
      const { id } = req.params;

      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({
          error: 'Produto não encontrado',
          message: 'O produto solicitado não existe'
        });
      }

      // Obter estatísticas do produto
      const stats = await product.getStats();

      res.json({
        success: true,
        data: {
          product: product.toJSON(),
          stats
        }
      });

    } catch (error) {
      console.error('Erro ao obter produto:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao buscar produto'
      });
    }
  }

  /**
   * Obter produtos em destaque
   */
  static async getFeaturedProducts(req, res) {
    try {
      const { limit = 6 } = req.query;

      const products = await Product.getFeatured(parseInt(limit));

      res.json({
        success: true,
        data: {
          products: products.map(product => product.toJSON())
        }
      });

    } catch (error) {
      console.error('Erro ao obter produtos em destaque:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao buscar produtos em destaque'
      });
    }
  }

  /**
   * Obter produtos por categoria
   */
  static async getProductsByCategory(req, res) {
    try {
      const { category } = req.params;
      const { limit = 20 } = req.query;

      const products = await Product.findByCategory(category);
      const limitedProducts = products.slice(0, parseInt(limit));

      res.json({
        success: true,
        data: {
          category,
          products: limitedProducts.map(product => product.toJSON()),
          total: products.length
        }
      });

    } catch (error) {
      console.error('Erro ao obter produtos por categoria:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao buscar produtos da categoria'
      });
    }
  }

  /**
   * Obter todas as categorias
   */
  static async getCategories(req, res) {
    try {
      const categories = await Product.getCategories();

      res.json({
        success: true,
        data: {
          categories
        }
      });

    } catch (error) {
      console.error('Erro ao obter categorias:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao buscar categorias'
      });
    }
  }

  /**
   * Criar novo produto (admin)
   */
  static async createProduct(req, res) {
    try {
      const { name, description, price, image_url, category, stock } = req.body;

      const product = await Product.create({
        name,
        description,
        price,
        image_url,
        category,
        stock
      });

      res.status(201).json({
        success: true,
        message: 'Produto criado com sucesso',
        data: {
          product: product.toJSON()
        }
      });

    } catch (error) {
      console.error('Erro ao criar produto:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao criar produto'
      });
    }
  }

  /**
   * Atualizar produto (admin)
   */
  static async updateProduct(req, res) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({
          error: 'Produto não encontrado',
          message: 'O produto solicitado não existe'
        });
      }

      await product.update(updateData);

      res.json({
        success: true,
        message: 'Produto atualizado com sucesso',
        data: {
          product: product.toJSON()
        }
      });

    } catch (error) {
      console.error('Erro ao atualizar produto:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao atualizar produto'
      });
    }
  }

  /**
   * Atualizar estoque do produto
   */
  static async updateStock(req, res) {
    try {
      const { id } = req.params;
      const { quantity, operation = 'set' } = req.body;

      if (quantity === undefined || quantity < 0) {
        return res.status(400).json({
          error: 'Quantidade inválida',
          message: 'Quantidade deve ser um número não negativo'
        });
      }

      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({
          error: 'Produto não encontrado',
          message: 'O produto solicitado não existe'
        });
      }

      await product.updateStock(quantity, operation);

      res.json({
        success: true,
        message: 'Estoque atualizado com sucesso',
        data: {
          product: product.toJSON(),
          previous_stock: operation === 'set' ? 'N/A' : 
                         operation === 'add' ? product.stock - quantity :
                         product.stock + quantity,
          new_stock: product.stock
        }
      });

    } catch (error) {
      console.error('Erro ao atualizar estoque:', error);

      if (error.message === 'Estoque não pode ser negativo') {
        return res.status(400).json({
          error: 'Estoque insuficiente',
          message: 'A operação resultaria em estoque negativo'
        });
      }

      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao atualizar estoque'
      });
    }
  }

  /**
   * Ativar/Desativar produto
   */
  static async toggleProductStatus(req, res) {
    try {
      const { id } = req.params;

      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({
          error: 'Produto não encontrado',
          message: 'O produto solicitado não existe'
        });
      }

      if (product.is_active) {
        await product.deactivate();
      } else {
        await product.activate();
      }

      res.json({
        success: true,
        message: `Produto ${product.is_active ? 'ativado' : 'desativado'} com sucesso`,
        data: {
          product: product.toJSON()
        }
      });

    } catch (error) {
      console.error('Erro ao alterar status do produto:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao alterar status do produto'
      });
    }
  }

  /**
   * Deletar produto (admin)
   */
  static async deleteProduct(req, res) {
    try {
      const { id } = req.params;

      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({
          error: 'Produto não encontrado',
          message: 'O produto solicitado não existe'
        });
      }

      const result = await product.delete();

      if (result.deleted) {
        res.json({
          success: true,
          message: 'Produto deletado com sucesso'
        });
      } else {
        res.json({
          success: true,
          message: 'Produto desativado (estava sendo usado em carrinho/pedidos)',
          data: {
            product: product.toJSON()
          }
        });
      }

    } catch (error) {
      console.error('Erro ao deletar produto:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao deletar produto'
      });
    }
  }

  /**
   * Buscar produtos
   */
  static async searchProducts(req, res) {
    try {
      const { q: search, category, minPrice, maxPrice, limit = 20 } = req.query;

      if (!search || search.trim().length < 2) {
        return res.status(400).json({
          error: 'Termo de busca inválido',
          message: 'Digite pelo menos 2 caracteres para buscar'
        });
      }

      const options = {
        search: search.trim(),
        category,
        minPrice: minPrice ? parseFloat(minPrice) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
        limit: parseInt(limit),
        offset: 0
      };

      const products = await Product.findAll(options);

      res.json({
        success: true,
        data: {
          query: search.trim(),
          products: products.map(product => product.toJSON()),
          total: products.length
        }
      });

    } catch (error) {
      console.error('Erro ao buscar produtos:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao buscar produtos'
      });
    }
  }

  /**
   * Obter estatísticas dos produtos (admin)
   */
  static async getProductStats(req, res) {
    try {
      const { id } = req.params;

      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({
          error: 'Produto não encontrado',
          message: 'O produto solicitado não existe'
        });
      }

      const stats = await product.getStats();

      res.json({
        success: true,
        data: {
          product: product.toJSON(),
          stats
        }
      });

    } catch (error) {
      console.error('Erro ao obter estatísticas do produto:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao obter estatísticas'
      });
    }
  }
}

module.exports = ProductController;
