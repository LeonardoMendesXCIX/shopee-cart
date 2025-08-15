/**
 * Controlador de Autenticação
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const User = require('../models/User');
const { generateToken } = require('../middleware/auth');

class AuthController {
  /**
   * Registrar novo usuário
   */
  static async register(req, res) {
    try {
      const { name, email, password } = req.body;

      // Criar usuário
      const user = await User.create({ name, email, password });

      // Gerar token
      const token = generateToken(user.id);

      // Obter estatísticas do usuário
      const stats = await user.getStats();

      res.status(201).json({
        success: true,
        message: 'Usuário registrado com sucesso',
        data: {
          user: user.getPublicData(),
          stats: stats,
          token: token
        }
      });

    } catch (error) {
      console.error('Erro no registro:', error);

      if (error.message === 'Email já está em uso') {
        return res.status(409).json({
          error: 'Email já cadastrado',
          message: 'Este email já está sendo usado por outro usuário'
        });
      }

      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao registrar usuário'
      });
    }
  }

  /**
   * Login do usuário
   */
  static async login(req, res) {
    try {
      const { email, password } = req.body;

      // Buscar usuário por email
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({
          error: 'Credenciais inválidas',
          message: 'Email ou senha incorretos'
        });
      }

      // Verificar senha
      const isPasswordValid = await user.verifyPassword(password);
      if (!isPasswordValid) {
        return res.status(401).json({
          error: 'Credenciais inválidas',
          message: 'Email ou senha incorretos'
        });
      }

      // Gerar token
      const token = generateToken(user.id);

      // Obter estatísticas do usuário
      const stats = await user.getStats();

      res.json({
        success: true,
        message: 'Login realizado com sucesso',
        data: {
          user: user.getPublicData(),
          stats: stats,
          token: token
        }
      });

    } catch (error) {
      console.error('Erro no login:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao realizar login'
      });
    }
  }

  /**
   * Obter perfil do usuário logado
   */
  static async getProfile(req, res) {
    try {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({
          error: 'Usuário não encontrado',
          message: 'Perfil não encontrado'
        });
      }

      // Obter estatísticas do usuário
      const stats = await user.getStats();

      res.json({
        success: true,
        data: {
          user: user.getPublicData(),
          stats: stats
        }
      });

    } catch (error) {
      console.error('Erro ao obter perfil:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao obter perfil do usuário'
      });
    }
  }

  /**
   * Atualizar perfil do usuário
   */
  static async updateProfile(req, res) {
    try {
      const { name, email } = req.body;

      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({
          error: 'Usuário não encontrado',
          message: 'Perfil não encontrado'
        });
      }

      // Atualizar dados
      await user.update({ name, email });

      // Obter estatísticas atualizadas
      const stats = await user.getStats();

      res.json({
        success: true,
        message: 'Perfil atualizado com sucesso',
        data: {
          user: user.getPublicData(),
          stats: stats
        }
      });

    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);

      if (error.message === 'Email já está em uso') {
        return res.status(409).json({
          error: 'Email já cadastrado',
          message: 'Este email já está sendo usado por outro usuário'
        });
      }

      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao atualizar perfil'
      });
    }
  }

  /**
   * Alterar senha
   */
  static async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;

      // Validar dados
      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          error: 'Dados obrigatórios',
          message: 'Senha atual e nova senha são obrigatórias'
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          error: 'Senha inválida',
          message: 'Nova senha deve ter pelo menos 6 caracteres'
        });
      }

      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({
          error: 'Usuário não encontrado',
          message: 'Perfil não encontrado'
        });
      }

      // Alterar senha
      await user.changePassword(currentPassword, newPassword);

      res.json({
        success: true,
        message: 'Senha alterada com sucesso'
      });

    } catch (error) {
      console.error('Erro ao alterar senha:', error);

      if (error.message === 'Senha atual incorreta') {
        return res.status(400).json({
          error: 'Senha incorreta',
          message: 'A senha atual está incorreta'
        });
      }

      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao alterar senha'
      });
    }
  }

  /**
   * Logout (invalidar token - implementação básica)
   */
  static async logout(req, res) {
    try {
      // Em uma implementação mais robusta, você manteria uma blacklist de tokens
      // Por enquanto, apenas retornamos sucesso
      res.json({
        success: true,
        message: 'Logout realizado com sucesso'
      });

    } catch (error) {
      console.error('Erro no logout:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao realizar logout'
      });
    }
  }

  /**
   * Verificar se token é válido
   */
  static async verifyToken(req, res) {
    try {
      // Se chegou até aqui, o token é válido (middleware de auth passou)
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({
          error: 'Usuário não encontrado',
          message: 'Token válido mas usuário não existe'
        });
      }

      res.json({
        success: true,
        message: 'Token válido',
        data: {
          user: user.getPublicData()
        }
      });

    } catch (error) {
      console.error('Erro ao verificar token:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao verificar token'
      });
    }
  }

  /**
   * Deletar conta do usuário
   */
  static async deleteAccount(req, res) {
    try {
      const { password } = req.body;

      if (!password) {
        return res.status(400).json({
          error: 'Senha obrigatória',
          message: 'Confirme sua senha para deletar a conta'
        });
      }

      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({
          error: 'Usuário não encontrado',
          message: 'Conta não encontrada'
        });
      }

      // Verificar senha
      const isPasswordValid = await user.verifyPassword(password);
      if (!isPasswordValid) {
        return res.status(401).json({
          error: 'Senha incorreta',
          message: 'Senha incorreta para confirmar exclusão'
        });
      }

      // Deletar usuário (cascade irá deletar carrinho e pedidos)
      await user.delete();

      res.json({
        success: true,
        message: 'Conta deletada com sucesso'
      });

    } catch (error) {
      console.error('Erro ao deletar conta:', error);
      res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Erro ao deletar conta'
      });
    }
  }
}

module.exports = AuthController;
