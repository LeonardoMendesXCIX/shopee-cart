/**
 * Modelo de Cupons de Desconto
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const db = require('../config/database');

class Coupon {
  constructor() {
    this.table = 'coupons';
  }

  /**
   * Criar novo cupom
   */
  async create(couponData) {
    try {
      const {
        code,
        discount_type,
        discount_value,
        min_purchase_amount,
        max_discount_amount,
        valid_from,
        valid_until,
        usage_limit,
        usage_count = 0,
        is_active = true,
        description = ''
      } = couponData;

      // Validar código único
      const existing = await this.findByCode(code);
      if (existing) {
        throw new Error('Código de cupom já existe');
      }

      const result = await db.query(
        `INSERT INTO coupons 
         (code, discount_type, discount_value, min_purchase_amount, max_discount_amount, 
          valid_from, valid_until, usage_limit, usage_count, is_active, description, created_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [code, discount_type, discount_value, min_purchase_amount, max_discount_amount,
         valid_from, valid_until, usage_limit, usage_count, is_active, description]
      );

      return { id: result.insertId, ...couponData };
    } catch (error) {
      throw new Error(`Erro ao criar cupom: ${error.message}`);
    }
  }

  /**
   * Buscar cupom por código
   */
  async findByCode(code) {
    try {
      const [coupon] = await db.query(
        'SELECT * FROM coupons WHERE code = ? AND is_active = 1',
        [code]
      );
      return coupon || null;
    } catch (error) {
      throw new Error(`Erro ao buscar cupom: ${error.message}`);
    }
  }

  /**
   * Validar cupom
   */
  async validate(code, purchaseAmount) {
    try {
      const coupon = await this.findByCode(code);
      
      if (!coupon) {
        return { valid: false, message: 'Cupom não encontrado ou inativo' };
      }

      // Verificar validade
      const now = new Date();
      if (now < new Date(coupon.valid_from) || now > new Date(coupon.valid_until)) {
        return { valid: false, message: 'Cupom expirado ou ainda não válido' };
      }

      // Verificar limite de uso
      if (coupon.usage_limit && coupon.usage_count >= coupon.usage_limit) {
        return { valid: false, message: 'Limite de uso do cupom atingido' };
      }

      // Verificar valor mínimo de compra
      if (purchaseAmount < coupon.min_purchase_amount) {
        return { 
          valid: false, 
          message: `Valor mínimo de compra: R$ ${coupon.min_purchase_amount.toFixed(2)}` 
        };
      }

      // Calcular desconto
      let discount = 0;
      if (coupon.discount_type === 'percentage') {
        discount = (purchaseAmount * coupon.discount_value) / 100;
      } else if (coupon.discount_type === 'fixed') {
        discount = coupon.discount_value;
      }

      // Aplicar limite máximo de desconto
      if (coupon.max_discount_amount && discount > coupon.max_discount_amount) {
        discount = coupon.max_discount_amount;
      }

      return {
        valid: true,
        discount,
        coupon: {
          id: coupon.id,
          code: coupon.code,
          discount_type: coupon.discount_type,
          discount_value: coupon.discount_value,
          description: coupon.description
        }
      };
    } catch (error) {
      throw new Error(`Erro ao validar cupom: ${error.message}`);
    }
  }

  /**
   * Aplicar cupom ao carrinho
   */
  async applyCoupon(code, cartTotal) {
    const validation = await this.validate(code, cartTotal);
    
    if (!validation.valid) {
      return validation;
    }

    return {
      success: true,
      discount: validation.discount,
      finalTotal: cartTotal - validation.discount,
      coupon: validation.coupon
    };
  }

  /**
   * Incrementar contador de uso
   */
  async incrementUsage(code) {
    try {
      await db.query(
        'UPDATE coupons SET usage_count = usage_count + 1 WHERE code = ?',
        [code]
      );
    } catch (error) {
      throw new Error(`Erro ao incrementar uso do cupom: ${error.message}`);
    }
  }

  /**
   * Obter todos os cupons ativos
   */
  async getAllActive() {
    try {
      const now = new Date();
      const coupons = await db.query(
        `SELECT * FROM coupons 
         WHERE is_active = 1 
         AND valid_from <= ? 
         AND valid_until >= ?
         AND (usage_limit IS NULL OR usage_count < usage_limit)
         ORDER BY created_at DESC`,
        [now, now]
      );

      return coupons.map(coupon => ({
        ...coupon,
        discount_value: parseFloat(coupon.discount_value),
        min_purchase_amount: parseFloat(coupon.min_purchase_amount),
        max_discount_amount: coupon.max_discount_amount ? parseFloat(coupon.max_discount_amount) : null
      }));
    } catch (error) {
      throw new Error(`Erro ao obter cupons ativos: ${error.message}`);
    }
  }

  /**
   * Obter estatísticas de uso de cupons
   */
  async getUsageStats() {
    try {
      const stats = await db.query(`
        SELECT 
          COUNT(*) as total_coupons,
          SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_coupons,
          SUM(usage_count) as total_usage,
          AVG(usage_count) as avg_usage
        FROM coupons
      `);

      return stats[0];
    } catch (error) {
      throw new Error(`Erro ao obter estatísticas de cupons: ${error.message}`);
    }
  }

  /**
   * Deletar cupom
   */
  async delete(couponId) {
    try {
      const result = await db.query(
        'DELETE FROM coupons WHERE id = ?',
        [couponId]
      );

      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Erro ao deletar cupom: ${error.message}`);
    }
  }

  /**
   * Atualizar cupom
   */
  async update(couponId, updateData) {
    try {
      const fields = [];
      const values = [];

      Object.keys(updateData).forEach(key => {
        if (updateData[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(updateData[key]);
        }
      });

      if (fields.length === 0) {
        throw new Error('Nenhum campo para atualizar');
      }

      values.push(couponId);

      await db.query(
        `UPDATE coupons SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
        values
      );

      return { success: true, message: 'Cupom atualizado com sucesso' };
    } catch (error) {
      throw new Error(`Erro ao atualizar cupom: ${error.message}`);
    }
  }
}

module.exports = Coupon;
