/**
 * Cart Manager - Shopee Cart
 * Sistema de carrinho de compras moderno
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

class CartManager {
    constructor() {
        this.items = [];
        this.summary = null;
        this.isOpen = false;
        this.init();
    }

    /**
     * Inicializar gerenciador do carrinho
     */
    init() {
        this.bindEvents();
        this.loadCart();
    }

    /**
     * Vincular eventos
     */
    bindEvents() {
        // Botão do carrinho
        const cartIcon = document.getElementById('cart-icon');
        if (cartIcon) {
            cartIcon.addEventListener('click', () => this.toggleCart());
        }

        // Botão fechar carrinho
        const closeCart = document.getElementById('close-cart');
        if (closeCart) {
            closeCart.addEventListener('click', () => this.closeCart());
        }

        // Clique fora do carrinho para fechar
        document.addEventListener('click', (e) => {
            const cartSidebar = document.getElementById('cart-sidebar');
            if (this.isOpen && cartSidebar && !cartSidebar.contains(e.target) && !e.target.closest('#cart-icon')) {
                this.closeCart();
            }
        });

        // Event listeners para auth
        window.addEventListener('auth:login', () => this.loadCart());
        window.addEventListener('auth:logout', () => this.clear());
    }

    /**
     * Carregar carrinho do servidor
     */
    async loadCart() {
        if (!auth.isLoggedIn()) {
            this.clear();
            return;
        }

        try {
            const response = await api.getCart();
            this.summary = response.data.cart;
            this.items = this.summary.items || [];
            this.updateUI();
        } catch (error) {
            console.error('Erro ao carregar carrinho:', error);
            this.clear();
        }
    }

    /**
     * Adicionar item ao carrinho
     */
    async addItem(productId, quantity = 1) {
        if (!auth.isLoggedIn()) {
            UI.showToast('warning', 'Login necessário', 'Faça login para adicionar itens ao carrinho');
            UI.openModal('login-modal');
            return;
        }

        try {
            const response = await api.addToCart(productId, quantity);
            
            // Recarregar carrinho
            await this.loadCart();
            
            // Mostrar notificação
            const action = response.data.action === 'updated' ? 'atualizado' : 'adicionado';
            UI.showToast('success', 'Item ' + action, `Produto ${action} ao carrinho com sucesso!`);
            
            // Abrir carrinho se não estiver aberto
            if (!this.isOpen) {
                this.openCart();
            }

            return response;
        } catch (error) {
            UI.showToast('error', 'Erro ao adicionar item', error.message);
            throw error;
        }
    }

    /**
     * Atualizar quantidade de item
     */
    async updateItem(productId, quantity) {
        if (!auth.isLoggedIn()) return;

        try {
            await api.updateCartItem(productId, quantity);
            await this.loadCart();
            
            if (quantity === 0) {
                UI.showToast('info', 'Item removido', 'Item removido do carrinho');
            } else {
                UI.showToast('success', 'Quantidade atualizada', 'Quantidade do item atualizada');
            }
        } catch (error) {
            UI.showToast('error', 'Erro ao atualizar item', error.message);
            // Recarregar carrinho para reverter mudanças
            await this.loadCart();
        }
    }

    /**
     * Remover item do carrinho
     */
    async removeItem(productId) {
        if (!auth.isLoggedIn()) return;

        try {
            await api.removeFromCart(productId);
            await this.loadCart();
            UI.showToast('info', 'Item removido', 'Item removido do carrinho com sucesso');
        } catch (error) {
            UI.showToast('error', 'Erro ao remover item', error.message);
        }
    }

    /**
     * Limpar carrinho
     */
    async clearCart() {
        if (!auth.isLoggedIn()) return;

        if (!confirm('Tem certeza que deseja limpar todo o carrinho?')) {
            return;
        }

        try {
            await api.clearCart();
            await this.loadCart();
            UI.showToast('info', 'Carrinho limpo', 'Todos os itens foram removidos do carrinho');
        } catch (error) {
            UI.showToast('error', 'Erro ao limpar carrinho', error.message);
        }
    }

    /**
     * Finalizar compra
     */
    async checkout() {
        if (!auth.isLoggedIn()) {
            UI.showToast('warning', 'Login necessário', 'Faça login para finalizar a compra');
            UI.openModal('login-modal');
            return;
        }

        if (!this.items.length) {
            UI.showToast('warning', 'Carrinho vazio', 'Adicione itens ao carrinho antes de finalizar a compra');
            return;
        }

        try {
            // Validar carrinho antes do checkout
            const validation = await api.validateCart();
            if (!validation.data.valid) {
                UI.showToast('error', 'Itens indisponíveis', 'Alguns itens do seu carrinho não estão mais disponíveis');
                await this.loadCart(); // Recarregar para mostrar problemas
                return;
            }

            // Confirmar checkout
            if (!confirm(`Finalizar compra no valor de R$ ${this.summary.total.toFixed(2)}?`)) {
                return;
            }

            // Criar pedido
            const response = await api.createOrder();
            
            // Limpar carrinho local
            this.clear();
            
            // Fechar carrinho
            this.closeCart();
            
            // Mostrar sucesso
            UI.showToast('success', 'Pedido criado!', `Pedido #${response.data.order.id} criado com sucesso!`);
            
            // Opcional: redirecionar para página de pedidos
            // window.location.href = '/orders';

        } catch (error) {
            UI.showToast('error', 'Erro no checkout', error.message);
        }
    }

    /**
     * Abrir carrinho
     */
    openCart() {
        const cartSidebar = document.getElementById('cart-sidebar');
        if (cartSidebar) {
            cartSidebar.classList.add('open');
            this.isOpen = true;
            document.body.style.overflow = 'hidden'; // Prevenir scroll
        }
    }

    /**
     * Fechar carrinho
     */
    closeCart() {
        const cartSidebar = document.getElementById('cart-sidebar');
        if (cartSidebar) {
            cartSidebar.classList.remove('open');
            this.isOpen = false;
            document.body.style.overflow = ''; // Restaurar scroll
        }
    }

    /**
     * Alternar carrinho
     */
    toggleCart() {
        if (this.isOpen) {
            this.closeCart();
        } else {
            this.openCart();
        }
    }

    /**
     * Limpar dados locais
     */
    clear() {
        this.items = [];
        this.summary = null;
        this.updateUI();
    }

    /**
     * Atualizar interface do usuário
     */
    updateUI() {
        this.updateCartCount();
        this.updateCartContent();
    }

    /**
     * Atualizar contador do carrinho
     */
    updateCartCount() {
        const cartCount = document.getElementById('cart-count');
        if (cartCount) {
            const count = this.summary ? this.summary.totalQuantity : 0;
            cartCount.textContent = count;
            cartCount.style.display = count > 0 ? 'block' : 'none';
        }
    }

    /**
     * Atualizar conteúdo do carrinho
     */
    updateCartContent() {
        const cartContent = document.getElementById('cart-content');
        const cartFooter = document.getElementById('cart-footer');

        if (!cartContent || !cartFooter) return;

        // Limpar conteúdo
        cartContent.innerHTML = '';
        cartFooter.innerHTML = '';

        if (!this.items.length) {
            // Carrinho vazio
            cartContent.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-shopping-cart"></i>
                    <h3>Carrinho vazio</h3>
                    <p>Adicione produtos ao seu carrinho para começar suas compras</p>
                </div>
            `;
            return;
        }

        // Renderizar itens
        this.items.forEach(item => {
            const itemElement = this.createCartItemElement(item);
            cartContent.appendChild(itemElement);
        });

        // Renderizar resumo e botão de checkout
        cartFooter.innerHTML = this.createCartFooterHTML();

        // Vincular eventos dos itens
        this.bindCartItemEvents();
    }

    /**
     * Criar elemento de item do carrinho
     */
    createCartItemElement(item) {
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <img src="${item.product.image_url || '/images/placeholder.jpg'}" 
                 alt="${item.product.name}" 
                 class="cart-item-image"
                 onerror="this.src='/images/placeholder.jpg'">
            <div class="cart-item-info">
                <div class="cart-item-name">${item.product.name}</div>
                <div class="cart-item-price">R$ ${item.product.price.toFixed(2)}</div>
                <div class="cart-item-controls">
                    <div class="quantity-control">
                        <button type="button" class="quantity-btn" data-action="decrease" data-product-id="${item.product.id}">
                            <i class="fas fa-minus"></i>
                        </button>
                        <input type="number" value="${item.quantity}" min="1" max="99" 
                               class="quantity-input" data-product-id="${item.product.id}">
                        <button type="button" class="quantity-btn" data-action="increase" data-product-id="${item.product.id}">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                    <button type="button" class="remove-item" data-product-id="${item.product.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        return div;
    }

    /**
     * Criar HTML do rodapé do carrinho
     */
    createCartFooterHTML() {
        if (!this.summary) return '';

        return `
            <div class="cart-summary">
                <div class="cart-summary-row">
                    <span>Subtotal:</span>
                    <span>R$ ${this.summary.subtotal.toFixed(2)}</span>
                </div>
                <div class="cart-summary-row">
                    <span>Frete:</span>
                    <span>R$ ${this.summary.shipping.toFixed(2)}</span>
                </div>
                <div class="cart-summary-row">
                    <span>Taxa:</span>
                    <span>R$ ${this.summary.tax.toFixed(2)}</span>
                </div>
                <div class="cart-summary-row total">
                    <span>Total:</span>
                    <span>R$ ${this.summary.total.toFixed(2)}</span>
                </div>
            </div>
            <button type="button" class="checkout-btn" id="checkout-btn">
                <i class="fas fa-credit-card"></i>
                Finalizar Compra
            </button>
            <button type="button" class="btn btn-secondary mt-2" id="clear-cart-btn" style="width: 100%;">
                <i class="fas fa-trash"></i>
                Limpar Carrinho
            </button>
        `;
    }

    /**
     * Vincular eventos dos itens do carrinho
     */
    bindCartItemEvents() {
        // Botões de quantidade
        document.querySelectorAll('.quantity-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const productId = parseInt(e.currentTarget.dataset.productId);
                const action = e.currentTarget.dataset.action;
                const input = document.querySelector(`.quantity-input[data-product-id="${productId}"]`);
                
                if (!input) return;

                let newQuantity = parseInt(input.value);
                if (action === 'increase') {
                    newQuantity = Math.min(newQuantity + 1, 99);
                } else if (action === 'decrease') {
                    newQuantity = Math.max(newQuantity - 1, 0);
                }

                input.value = newQuantity;
                await this.updateItem(productId, newQuantity);
            });
        });

        // Inputs de quantidade
        document.querySelectorAll('.quantity-input').forEach(input => {
            input.addEventListener('change', async (e) => {
                const productId = parseInt(e.target.dataset.productId);
                const quantity = Math.max(0, Math.min(99, parseInt(e.target.value) || 0));
                e.target.value = quantity;
                await this.updateItem(productId, quantity);
            });
        });

        // Botões de remover
        document.querySelectorAll('.remove-item').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const productId = parseInt(e.currentTarget.dataset.productId);
                await this.removeItem(productId);
            });
        });

        // Botão de checkout
        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => this.checkout());
        }

        // Botão de limpar carrinho
        const clearCartBtn = document.getElementById('clear-cart-btn');
        if (clearCartBtn) {
            clearCartBtn.addEventListener('click', () => this.clearCart());
        }
    }

    /**
     * Obter resumo do carrinho
     */
    getSummary() {
        return this.summary;
    }

    /**
     * Obter itens do carrinho
     */
    getItems() {
        return this.items;
    }

    /**
     * Verificar se carrinho está vazio
     */
    isEmpty() {
        return this.items.length === 0;
    }

    /**
     * Obter quantidade total de itens
     */
    getTotalQuantity() {
        return this.summary ? this.summary.totalQuantity : 0;
    }

    /**
     * Obter valor total
     */
    getTotal() {
        return this.summary ? this.summary.total : 0;
    }
}

// Instância global do gerenciador do carrinho
const cart = new CartManager();
