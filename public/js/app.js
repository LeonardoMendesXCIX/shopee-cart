/**
 * Main Application - Shopee Cart
 * Sistema de carrinho de compras moderno
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

class ShopeeCartApp {
    constructor() {
        this.isInitialized = false;
        this.version = '1.0.0';
        this.init();
    }

    /**
     * Inicializar aplicação
     */
    async init() {
        try {
            console.log('🚀 Iniciando Shopee Cart v' + this.version);
            
            // Mostrar loading
            UI.showLoading();
            
            // Verificar status da API
            await this.checkApiStatus();
            
            // Inicializar componentes
            await this.initializeComponents();
            
            // Configurar eventos globais
            this.setupGlobalEvents();
            
            // Marcar como inicializado
            this.isInitialized = true;
            
            console.log('✅ Shopee Cart inicializado com sucesso');
            
            // Esconder loading
            setTimeout(() => {
                UI.hideLoading();
            }, 1000);
            
        } catch (error) {
            console.error('❌ Erro ao inicializar aplicação:', error);
            this.handleInitializationError(error);
        }
    }

    /**
     * Verificar status da API
     */
    async checkApiStatus() {
        try {
            const response = await api.getStatus();
            console.log('📡 API Status:', response.message);
            return true;
        } catch (error) {
            console.warn('⚠️ API não está respondendo:', error.message);
            UI.showToast('warning', 'Conexão instável', 'Algumas funcionalidades podem não funcionar corretamente');
            return false;
        }
    }

    /**
     * Inicializar componentes
     */
    async initializeComponents() {
        // Os componentes já são inicializados automaticamente
        // quando seus arquivos são carregados, mas podemos
        // aguardar que estejam prontos
        
        // Aguardar autenticação
        if (auth && typeof auth.init === 'function') {
            await auth.init();
        }
        
        // Aguardar produtos (já inicializa automaticamente)
        // products já está inicializando
        
        // Aguardar carrinho (já inicializa automaticamente)
        // cart já está inicializando
        
        console.log('🔧 Componentes inicializados');
    }

    /**
     * Configurar eventos globais
     */
    setupGlobalEvents() {
        // Evento de resize da janela
        window.addEventListener('resize', UI.debounce(() => {
            this.handleWindowResize();
        }, 250));

        // Evento de scroll
        window.addEventListener('scroll', UI.throttle(() => {
            this.handleScroll();
        }, 100));

        // Eventos de conectividade
        window.addEventListener('online', () => {
            UI.showToast('success', 'Conectado', 'Conexão com a internet restaurada');
            this.handleOnline();
        });

        window.addEventListener('offline', () => {
            UI.showToast('warning', 'Desconectado', 'Você está offline. Algumas funcionalidades podem não funcionar');
            this.handleOffline();
        });

        // Eventos de autenticação
        window.addEventListener('auth:login', (e) => {
            this.handleUserLogin(e.detail.user);
        });

        window.addEventListener('auth:logout', () => {
            this.handleUserLogout();
        });

        // Evento de erro global
        window.addEventListener('error', (e) => {
            this.handleGlobalError(e);
        });

        // Evento de promise rejeitada não capturada
        window.addEventListener('unhandledrejection', (e) => {
            this.handleUnhandledRejection(e);
        });

        // Eventos de visibilidade da página
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.handlePageHidden();
            } else {
                this.handlePageVisible();
            }
        });

        // Evento antes de sair da página
        window.addEventListener('beforeunload', (e) => {
            this.handleBeforeUnload(e);
        });

        console.log('🎯 Eventos globais configurados');
    }

    /**
     * Lidar com redimensionamento da janela
     */
    handleWindowResize() {
        // Fechar carrinho em dispositivos móveis se necessário
        if (UI.isMobile() && cart.isOpen) {
            cart.closeCart();
        }

        // Fechar modais em dispositivos muito pequenos
        if (window.innerWidth < 480) {
            UI.closeAllModals();
        }
    }

    /**
     * Lidar com scroll
     */
    handleScroll() {
        // Adicionar classe ao header quando rolar
        const header = document.querySelector('.header');
        if (header) {
            if (window.scrollY > 100) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        }

        // Botão voltar ao topo (se implementado)
        const backToTop = document.getElementById('back-to-top');
        if (backToTop) {
            if (window.scrollY > 500) {
                backToTop.style.display = 'block';
            } else {
                backToTop.style.display = 'none';
            }
        }
    }

    /**
     * Lidar com conexão online
     */
    async handleOnline() {
        // Recarregar dados quando voltar online
        if (this.isInitialized) {
            try {
                await this.checkApiStatus();
                
                // Recarregar carrinho se usuário logado
                if (auth.isLoggedIn()) {
                    await cart.loadCart();
                }
                
                // Recarregar produtos se necessário
                // products.loadProducts();
                
            } catch (error) {
                console.error('Erro ao reconectar:', error);
            }
        }
    }

    /**
     * Lidar com conexão offline
     */
    handleOffline() {
        // Implementar cache offline se necessário
        console.log('📱 Modo offline ativado');
    }

    /**
     * Lidar com login do usuário
     */
    handleUserLogin(user) {
        console.log('👤 Usuário logado:', user.name);
        
        // Atualizar título da página
        document.title = `Shopee Cart - Bem-vindo, ${user.name}!`;
        
        // Recarregar dados do usuário
        setTimeout(() => {
            document.title = 'Shopee Cart - Sistema de Carrinho de Compras';
        }, 3000);
    }

    /**
     * Lidar com logout do usuário
     */
    handleUserLogout() {
        console.log('👤 Usuário deslogado');
        
        // Limpar dados sensíveis
        // (já é feito pelos componentes individuais)
        
        // Fechar modais
        UI.closeAllModals();
    }

    /**
     * Lidar com erro global
     */
    handleGlobalError(event) {
        console.error('🚨 Erro global capturado:', event.error);
        
        // Não mostrar toast para todos os erros, apenas os críticos
        if (event.error && event.error.message && 
            !event.error.message.includes('Script error') &&
            !event.error.message.includes('Non-Error promise rejection')) {
            
            UI.showToast('error', 'Erro inesperado', 'Ocorreu um erro inesperado. Tente recarregar a página.');
        }
    }

    /**
     * Lidar com promise rejeitada não capturada
     */
    handleUnhandledRejection(event) {
        console.error('🚨 Promise rejeitada não capturada:', event.reason);
        
        // Prevenir que o erro apareça no console do navegador
        event.preventDefault();
        
        // Mostrar toast apenas para erros relevantes
        if (event.reason && typeof event.reason === 'object' && event.reason.message) {
            UI.showToast('error', 'Erro de conexão', 'Verifique sua conexão com a internet');
        }
    }

    /**
     * Lidar com página oculta
     */
    handlePageHidden() {
        // Pausar timers, animações, etc.
        console.log('📱 Página oculta');
    }

    /**
     * Lidar com página visível
     */
    handlePageVisible() {
        // Retomar timers, verificar atualizações, etc.
        console.log('📱 Página visível');
        
        // Verificar se ainda está autenticado
        if (auth.isLoggedIn()) {
            auth.verifyToken().catch(() => {
                // Token expirou, fazer logout silencioso
                auth.logout();
            });
        }
    }

    /**
     * Lidar com antes de sair da página
     */
    handleBeforeUnload(event) {
        // Avisar se há itens no carrinho não finalizados
        if (cart && !cart.isEmpty()) {
            const message = 'Você tem itens no carrinho. Tem certeza que deseja sair?';
            event.returnValue = message;
            return message;
        }
    }

    /**
     * Lidar com erro de inicialização
     */
    handleInitializationError(error) {
        UI.hideLoading();
        
        // Mostrar erro na tela
        document.body.innerHTML = `
            <div class="error-state" style="
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
                padding: 2rem;
                text-align: center;
            ">
                <i class="fas fa-exclamation-triangle" style="
                    font-size: 4rem;
                    color: #ef4444;
                    margin-bottom: 2rem;
                "></i>
                <h1 style="
                    font-size: 2rem;
                    margin-bottom: 1rem;
                    color: #1f2937;
                ">Erro ao carregar aplicação</h1>
                <p style="
                    color: #6b7280;
                    margin-bottom: 2rem;
                    max-width: 500px;
                ">${error.message || 'Ocorreu um erro inesperado ao inicializar a aplicação.'}</p>
                <button onclick="window.location.reload()" style="
                    background: #ee4d2d;
                    color: white;
                    border: none;
                    padding: 1rem 2rem;
                    border-radius: 0.5rem;
                    font-size: 1rem;
                    cursor: pointer;
                    transition: background-color 0.3s;
                " onmouseover="this.style.backgroundColor='#d73211'" 
                   onmouseout="this.style.backgroundColor='#ee4d2d'">
                    <i class="fas fa-redo"></i>
                    Tentar Novamente
                </button>
            </div>
        `;
    }

    /**
     * Obter informações da aplicação
     */
    getAppInfo() {
        return {
            name: 'Shopee Cart',
            version: this.version,
            author: 'Leonardo Mendes',
            email: 'lbelodasilvamendes@outlook.com',
            initialized: this.isInitialized,
            components: {
                api: typeof api !== 'undefined',
                auth: typeof auth !== 'undefined',
                cart: typeof cart !== 'undefined',
                products: typeof products !== 'undefined',
                ui: typeof UI !== 'undefined'
            }
        };
    }

    /**
     * Método para debug
     */
    debug() {
        console.group('🔍 Shopee Cart Debug Info');
        console.log('App Info:', this.getAppInfo());
        console.log('Auth Status:', auth.isLoggedIn() ? 'Logged In' : 'Logged Out');
        console.log('Current User:', auth.getCurrentUser());
        console.log('Cart Items:', cart.getTotalQuantity());
        console.log('Cart Total:', UI.formatCurrency(cart.getTotal()));
        console.groupEnd();
    }
}

// Inicializar aplicação quando DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    // Criar instância global da aplicação
    window.shopeeCart = new ShopeeCartApp();
    
    // Adicionar método debug global
    window.debugShopeeCart = () => window.shopeeCart.debug();
    
    // Log de boas-vindas
    console.log(`
    🛒 Shopee Cart - Sistema de Carrinho de Compras
    
    👨‍💻 Desenvolvido por: Leonardo Mendes
    📧 Email: lbelodasilvamendes@outlook.com
    
    🚀 Versão: 1.0.0
    📅 Ano: 2025
    
    💡 Digite debugShopeeCart() no console para informações de debug
    `);
});

// Service Worker para cache (opcional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        // Implementar service worker se necessário
        // navigator.serviceWorker.register('/sw.js');
    });
}

// Exportar para uso global
window.ShopeeCartApp = ShopeeCartApp;
