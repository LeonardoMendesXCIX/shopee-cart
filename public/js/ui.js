/**
 * UI Manager - Shopee Cart
 * Sistema de carrinho de compras moderno
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

class UIManager {
    constructor() {
        this.toasts = [];
        this.modals = new Map();
        this.init();
    }

    /**
     * Inicializar gerenciador de UI
     */
    init() {
        this.bindGlobalEvents();
        this.initModals();
        this.initTooltips();
    }

    /**
     * Vincular eventos globais
     */
    bindGlobalEvents() {
        // Fechar modais com ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });

        // Fechar modais clicando no backdrop
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal(e.target.id);
            }
        });

        // Botões de fechar modal
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modalId = btn.dataset.modal;
                if (modalId) {
                    this.closeModal(modalId);
                }
            });
        });

        // Smooth scroll para links internos
        document.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', (e) => {
                const href = link.getAttribute('href');
                if (href !== '#') {
                    const target = document.querySelector(href);
                    if (target) {
                        e.preventDefault();
                        target.scrollIntoView({ behavior: 'smooth' });
                    }
                }
            });
        });
    }

    /**
     * Inicializar modais
     */
    initModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            this.modals.set(modal.id, {
                element: modal,
                isOpen: false
            });
        });
    }

    /**
     * Inicializar tooltips
     */
    initTooltips() {
        // Implementação básica de tooltips
        document.querySelectorAll('[data-tooltip]').forEach(element => {
            element.addEventListener('mouseenter', (e) => {
                this.showTooltip(e.target, e.target.dataset.tooltip);
            });
            
            element.addEventListener('mouseleave', () => {
                this.hideTooltip();
            });
        });
    }

    // ===== MODAL METHODS =====

    /**
     * Abrir modal
     */
    openModal(modalId) {
        const modal = this.modals.get(modalId);
        if (!modal) {
            console.error(`Modal ${modalId} não encontrado`);
            return;
        }

        modal.element.classList.add('open');
        modal.isOpen = true;
        document.body.style.overflow = 'hidden';

        // Focar no primeiro input se existir
        const firstInput = modal.element.querySelector('input, textarea, select');
        if (firstInput) {
            setTimeout(() => firstInput.focus(), 100);
        }

        // Disparar evento customizado
        window.dispatchEvent(new CustomEvent('modal:open', {
            detail: { modalId }
        }));
    }

    /**
     * Fechar modal
     */
    closeModal(modalId) {
        const modal = this.modals.get(modalId);
        if (!modal) {
            console.error(`Modal ${modalId} não encontrado`);
            return;
        }

        modal.element.classList.remove('open');
        modal.isOpen = false;
        document.body.style.overflow = '';

        // Limpar formulários se existirem
        const forms = modal.element.querySelectorAll('form');
        forms.forEach(form => {
            // Não limpar automaticamente - deixar para o código específico
            // form.reset();
        });

        // Disparar evento customizado
        window.dispatchEvent(new CustomEvent('modal:close', {
            detail: { modalId }
        }));
    }

    /**
     * Fechar todos os modais
     */
    closeAllModals() {
        this.modals.forEach((modal, modalId) => {
            if (modal.isOpen) {
                this.closeModal(modalId);
            }
        });
    }

    /**
     * Verificar se modal está aberto
     */
    isModalOpen(modalId) {
        const modal = this.modals.get(modalId);
        return modal ? modal.isOpen : false;
    }

    // ===== TOAST METHODS =====

    /**
     * Mostrar toast
     */
    showToast(type = 'info', title = '', message = '', duration = 5000) {
        const toast = this.createToast(type, title, message);
        const container = this.getToastContainer();
        
        container.appendChild(toast);
        this.toasts.push(toast);

        // Animar entrada
        setTimeout(() => {
            toast.classList.add('show');
        }, 100);

        // Auto remover
        if (duration > 0) {
            setTimeout(() => {
                this.removeToast(toast);
            }, duration);
        }

        return toast;
    }

    /**
     * Criar elemento toast
     */
    createToast(type, title, message) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };

        toast.innerHTML = `
            <div class="toast-icon">
                <i class="${icons[type] || icons.info}"></i>
            </div>
            <div class="toast-content">
                ${title ? `<div class="toast-title">${title}</div>` : ''}
                ${message ? `<div class="toast-message">${message}</div>` : ''}
            </div>
            <button class="toast-close" type="button">
                <i class="fas fa-times"></i>
            </button>
        `;

        // Vincular evento de fechar
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => {
            this.removeToast(toast);
        });

        return toast;
    }

    /**
     * Obter container de toasts
     */
    getToastContainer() {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        return container;
    }

    /**
     * Remover toast
     */
    removeToast(toast) {
        if (!toast || !toast.parentNode) return;

        toast.classList.remove('show');
        
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
            
            const index = this.toasts.indexOf(toast);
            if (index > -1) {
                this.toasts.splice(index, 1);
            }
        }, 300);
    }

    /**
     * Limpar todos os toasts
     */
    clearToasts() {
        this.toasts.forEach(toast => {
            this.removeToast(toast);
        });
    }

    // ===== LOADING METHODS =====

    /**
     * Mostrar loading screen
     */
    showLoading() {
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.classList.remove('hidden');
        }
    }

    /**
     * Esconder loading screen
     */
    hideLoading() {
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
    }

    /**
     * Adicionar estado de loading a elemento
     */
    addLoading(element) {
        if (element) {
            element.classList.add('loading');
            element.disabled = true;
        }
    }

    /**
     * Remover estado de loading de elemento
     */
    removeLoading(element) {
        if (element) {
            element.classList.remove('loading');
            element.disabled = false;
        }
    }

    // ===== TOOLTIP METHODS =====

    /**
     * Mostrar tooltip
     */
    showTooltip(element, text) {
        this.hideTooltip(); // Esconder tooltip anterior

        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip';
        tooltip.textContent = text;
        tooltip.id = 'active-tooltip';

        document.body.appendChild(tooltip);

        // Posicionar tooltip
        const rect = element.getBoundingClientRect();
        const tooltipRect = tooltip.getBoundingClientRect();
        
        let top = rect.top - tooltipRect.height - 10;
        let left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);

        // Ajustar se sair da tela
        if (top < 0) {
            top = rect.bottom + 10;
        }
        if (left < 0) {
            left = 10;
        }
        if (left + tooltipRect.width > window.innerWidth) {
            left = window.innerWidth - tooltipRect.width - 10;
        }

        tooltip.style.top = `${top + window.scrollY}px`;
        tooltip.style.left = `${left}px`;
        tooltip.style.opacity = '1';
    }

    /**
     * Esconder tooltip
     */
    hideTooltip() {
        const tooltip = document.getElementById('active-tooltip');
        if (tooltip) {
            tooltip.remove();
        }
    }

    // ===== UTILITY METHODS =====

    /**
     * Animar elemento
     */
    animate(element, animationClass, duration = 1000) {
        return new Promise((resolve) => {
            element.classList.add(animationClass);
            
            setTimeout(() => {
                element.classList.remove(animationClass);
                resolve();
            }, duration);
        });
    }

    /**
     * Scroll suave para elemento
     */
    scrollTo(element, offset = 0) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        
        if (element) {
            const top = element.offsetTop - offset;
            window.scrollTo({
                top,
                behavior: 'smooth'
            });
        }
    }

    /**
     * Debounce function
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * Throttle function
     */
    throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    /**
     * Formatar moeda
     */
    formatCurrency(value) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    }

    /**
     * Formatar data
     */
    formatDate(date, options = {}) {
        const defaultOptions = {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        };
        
        return new Intl.DateTimeFormat('pt-BR', {
            ...defaultOptions,
            ...options
        }).format(new Date(date));
    }

    /**
     * Validar email
     */
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    /**
     * Validar senha
     */
    isValidPassword(password) {
        // Pelo menos 6 caracteres, 1 maiúscula, 1 minúscula, 1 número
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
        return passwordRegex.test(password);
    }

    /**
     * Copiar texto para clipboard
     */
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('success', 'Copiado!', 'Texto copiado para a área de transferência');
            return true;
        } catch (error) {
            console.error('Erro ao copiar:', error);
            this.showToast('error', 'Erro', 'Não foi possível copiar o texto');
            return false;
        }
    }

    /**
     * Detectar dispositivo móvel
     */
    isMobile() {
        return window.innerWidth <= 768;
    }

    /**
     * Obter parâmetros da URL
     */
    getUrlParams() {
        return new URLSearchParams(window.location.search);
    }

    /**
     * Atualizar parâmetro da URL
     */
    updateUrlParam(key, value) {
        const url = new URL(window.location);
        if (value) {
            url.searchParams.set(key, value);
        } else {
            url.searchParams.delete(key);
        }
        window.history.replaceState({}, '', url);
    }

    /**
     * Lazy load de imagens
     */
    initLazyLoading() {
        const images = document.querySelectorAll('img[data-src]');
        
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.classList.remove('lazy');
                    observer.unobserve(img);
                }
            });
        });

        images.forEach(img => imageObserver.observe(img));
    }

    /**
     * Confirmar ação
     */
    confirm(message, title = 'Confirmar') {
        return new Promise((resolve) => {
            // Implementação simples com confirm nativo
            // Em uma versão mais avançada, poderia usar um modal customizado
            const result = window.confirm(`${title}\n\n${message}`);
            resolve(result);
        });
    }

    /**
     * Prompt para input
     */
    prompt(message, defaultValue = '', title = 'Digite') {
        return new Promise((resolve) => {
            // Implementação simples com prompt nativo
            // Em uma versão mais avançada, poderia usar um modal customizado
            const result = window.prompt(`${title}\n\n${message}`, defaultValue);
            resolve(result);
        });
    }
}

// Instância global do gerenciador de UI
const UI = new UIManager();

// Adicionar estilos CSS para tooltips e outros elementos dinâmicos
const dynamicStyles = `
    .tooltip {
        position: absolute;
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 8px 12px;
        border-radius: 4px;
        font-size: 14px;
        z-index: 10000;
        opacity: 0;
        transition: opacity 0.3s;
        pointer-events: none;
        max-width: 200px;
        word-wrap: break-word;
    }

    .out-of-stock {
        opacity: 0.6;
    }

    .out-of-stock .product-image {
        filter: grayscale(100%);
    }

    .product-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: var(--spacing-3);
        font-size: var(--font-size-sm);
    }

    .product-category {
        background: var(--gray-100);
        color: var(--gray-600);
        padding: var(--spacing-1) var(--spacing-2);
        border-radius: var(--border-radius);
        font-size: var(--font-size-xs);
    }

    .product-stock.in-stock {
        color: var(--success);
    }

    .product-stock.out-of-stock {
        color: var(--error);
    }

    .product-modal-content {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--spacing-6);
        padding: var(--spacing-6);
    }

    .product-modal-image img {
        width: 100%;
        height: 300px;
        object-fit: cover;
        border-radius: var(--border-radius-lg);
    }

    .product-modal-info h2 {
        font-size: var(--font-size-2xl);
        margin-bottom: var(--spacing-4);
        color: var(--gray-800);
    }

    .product-modal-description {
        color: var(--gray-600);
        margin-bottom: var(--spacing-4);
        line-height: 1.6;
    }

    .product-modal-price {
        font-size: var(--font-size-3xl);
        font-weight: 700;
        color: var(--primary-color);
        margin-bottom: var(--spacing-4);
    }

    .product-modal-meta {
        margin-bottom: var(--spacing-6);
    }

    .product-modal-meta p {
        margin-bottom: var(--spacing-2);
    }

    .quantity-selector {
        margin-bottom: var(--spacing-4);
    }

    .quantity-selector label {
        display: block;
        margin-bottom: var(--spacing-2);
        font-weight: 500;
    }

    .btn-large {
        padding: var(--spacing-4) var(--spacing-6);
        font-size: var(--font-size-lg);
        width: 100%;
    }

    @media (max-width: 768px) {
        .product-modal-content {
            grid-template-columns: 1fr;
        }
        
        .product-modal-image img {
            height: 250px;
        }
    }
`;

// Adicionar estilos ao documento
const styleSheet = document.createElement('style');
styleSheet.textContent = dynamicStyles;
document.head.appendChild(styleSheet);
