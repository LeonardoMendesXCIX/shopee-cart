/**
 * Authentication Manager - Shopee Cart
 * Sistema de carrinho de compras moderno
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

class AuthManager {
    constructor() {
        this.currentUser = null;
        this.isAuthenticated = false;
        this.init();
    }

    /**
     * Inicializar gerenciador de autenticação
     */
    async init() {
        const token = localStorage.getItem('token');
        if (token) {
            try {
                await this.verifyToken();
            } catch (error) {
                console.log('Token inválido, fazendo logout...');
                this.logout();
            }
        }
        this.updateUI();
    }

    /**
     * Verificar token atual
     */
    async verifyToken() {
        try {
            const response = await api.verifyToken();
            this.currentUser = response.data.user;
            this.isAuthenticated = true;
            return true;
        } catch (error) {
            this.currentUser = null;
            this.isAuthenticated = false;
            throw error;
        }
    }

    /**
     * Fazer login
     */
    async login(email, password) {
        try {
            const response = await api.login({ email, password });
            
            // Armazenar token e dados do usuário
            api.setToken(response.data.token);
            this.currentUser = response.data.user;
            this.isAuthenticated = true;

            // Atualizar UI
            this.updateUI();

            // Disparar evento de login
            window.dispatchEvent(new CustomEvent('auth:login', {
                detail: { user: this.currentUser }
            }));

            // Mostrar notificação de sucesso
            UI.showToast('success', 'Login realizado com sucesso!', `Bem-vindo, ${this.currentUser.name}!`);

            return response;
        } catch (error) {
            UI.showToast('error', 'Erro no login', error.message);
            throw error;
        }
    }

    /**
     * Registrar usuário
     */
    async register(name, email, password) {
        try {
            const response = await api.register({ name, email, password });
            
            // Armazenar token e dados do usuário
            api.setToken(response.data.token);
            this.currentUser = response.data.user;
            this.isAuthenticated = true;

            // Atualizar UI
            this.updateUI();

            // Disparar evento de registro
            window.dispatchEvent(new CustomEvent('auth:register', {
                detail: { user: this.currentUser }
            }));

            // Mostrar notificação de sucesso
            UI.showToast('success', 'Conta criada com sucesso!', `Bem-vindo, ${this.currentUser.name}!`);

            return response;
        } catch (error) {
            UI.showToast('error', 'Erro no cadastro', error.message);
            throw error;
        }
    }

    /**
     * Fazer logout
     */
    async logout() {
        try {
            if (this.isAuthenticated) {
                await api.logout();
            }
        } catch (error) {
            console.error('Erro no logout:', error);
        } finally {
            // Limpar dados locais
            api.setToken(null);
            this.currentUser = null;
            this.isAuthenticated = false;

            // Atualizar UI
            this.updateUI();

            // Disparar evento de logout
            window.dispatchEvent(new CustomEvent('auth:logout'));

            // Mostrar notificação
            UI.showToast('info', 'Logout realizado', 'Você foi desconectado com sucesso');
        }
    }

    /**
     * Atualizar perfil do usuário
     */
    async updateProfile(userData) {
        try {
            const response = await api.updateProfile(userData);
            this.currentUser = response.data.user;
            
            // Atualizar UI
            this.updateUI();

            // Mostrar notificação de sucesso
            UI.showToast('success', 'Perfil atualizado', 'Suas informações foram atualizadas com sucesso');

            return response;
        } catch (error) {
            UI.showToast('error', 'Erro ao atualizar perfil', error.message);
            throw error;
        }
    }

    /**
     * Alterar senha
     */
    async changePassword(currentPassword, newPassword) {
        try {
            await api.changePassword({ currentPassword, newPassword });
            UI.showToast('success', 'Senha alterada', 'Sua senha foi alterada com sucesso');
        } catch (error) {
            UI.showToast('error', 'Erro ao alterar senha', error.message);
            throw error;
        }
    }

    /**
     * Atualizar interface do usuário
     */
    updateUI() {
        const userInfo = document.getElementById('user-info');
        const userName = document.getElementById('user-name');
        const userEmail = document.getElementById('user-email');
        const loginLink = document.getElementById('login-link');
        const registerLink = document.getElementById('register-link');
        const profileLink = document.getElementById('profile-link');
        const ordersLink = document.getElementById('orders-link');
        const logoutLink = document.getElementById('logout-link');

        if (this.isAuthenticated && this.currentUser) {
            // Mostrar informações do usuário
            if (userInfo) userInfo.style.display = 'block';
            if (userName) userName.textContent = this.currentUser.name;
            if (userEmail) userEmail.textContent = this.currentUser.email;

            // Mostrar links autenticados
            if (profileLink) profileLink.style.display = 'block';
            if (ordersLink) ordersLink.style.display = 'block';
            if (logoutLink) logoutLink.style.display = 'block';

            // Esconder links não autenticados
            if (loginLink) loginLink.style.display = 'none';
            if (registerLink) registerLink.style.display = 'none';
        } else {
            // Esconder informações do usuário
            if (userInfo) userInfo.style.display = 'none';

            // Esconder links autenticados
            if (profileLink) profileLink.style.display = 'none';
            if (ordersLink) ordersLink.style.display = 'none';
            if (logoutLink) logoutLink.style.display = 'none';

            // Mostrar links não autenticados
            if (loginLink) loginLink.style.display = 'block';
            if (registerLink) registerLink.style.display = 'block';
        }
    }

    /**
     * Verificar se usuário está autenticado
     */
    isLoggedIn() {
        return this.isAuthenticated;
    }

    /**
     * Obter usuário atual
     */
    getCurrentUser() {
        return this.currentUser;
    }

    /**
     * Obter token atual
     */
    getToken() {
        return api.token;
    }

    /**
     * Middleware para verificar autenticação
     */
    requireAuth(callback) {
        if (this.isAuthenticated) {
            callback();
        } else {
            UI.showToast('warning', 'Login necessário', 'Você precisa estar logado para realizar esta ação');
            UI.openModal('login-modal');
        }
    }
}

// Instância global do gerenciador de autenticação
const auth = new AuthManager();

// Event Listeners para formulários de autenticação
document.addEventListener('DOMContentLoaded', function() {
    // Formulário de login
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            
            try {
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Entrando...';
                submitBtn.disabled = true;
                
                await auth.login(email, password);
                
                // Fechar modal
                UI.closeModal('login-modal');
                
                // Limpar formulário
                loginForm.reset();
                
            } catch (error) {
                console.error('Erro no login:', error);
            } finally {
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Formulário de registro
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const name = document.getElementById('register-name').value;
            const email = document.getElementById('register-email').value;
            const password = document.getElementById('register-password').value;
            
            const submitBtn = registerForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            
            try {
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Cadastrando...';
                submitBtn.disabled = true;
                
                await auth.register(name, email, password);
                
                // Fechar modal
                UI.closeModal('register-modal');
                
                // Limpar formulário
                registerForm.reset();
                
            } catch (error) {
                console.error('Erro no registro:', error);
            } finally {
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Links de autenticação
    const loginLink = document.getElementById('login-link');
    if (loginLink) {
        loginLink.addEventListener('click', function(e) {
            e.preventDefault();
            UI.openModal('login-modal');
        });
    }

    const registerLink = document.getElementById('register-link');
    if (registerLink) {
        registerLink.addEventListener('click', function(e) {
            e.preventDefault();
            UI.openModal('register-modal');
        });
    }

    const logoutLink = document.getElementById('logout-link');
    if (logoutLink) {
        logoutLink.addEventListener('click', function(e) {
            e.preventDefault();
            auth.logout();
        });
    }

    // Switch entre modais
    const switchToRegister = document.getElementById('switch-to-register');
    if (switchToRegister) {
        switchToRegister.addEventListener('click', function(e) {
            e.preventDefault();
            UI.closeModal('login-modal');
            UI.openModal('register-modal');
        });
    }

    const switchToLogin = document.getElementById('switch-to-login');
    if (switchToLogin) {
        switchToLogin.addEventListener('click', function(e) {
            e.preventDefault();
            UI.closeModal('register-modal');
            UI.openModal('login-modal');
        });
    }
});

// Event listener para logout automático
window.addEventListener('auth:logout', function() {
    // Recarregar carrinho (limpar dados do usuário)
    if (typeof cart !== 'undefined') {
        cart.clear();
    }
});

// Event listener para login automático
window.addEventListener('auth:login', function(e) {
    // Recarregar carrinho do usuário
    if (typeof cart !== 'undefined') {
        cart.loadCart();
    }
});
