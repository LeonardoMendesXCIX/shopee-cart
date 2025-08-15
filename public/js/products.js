/**
 * Products Manager - Shopee Cart
 * Sistema de carrinho de compras moderno
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

class ProductsManager {
    constructor() {
        this.products = [];
        this.categories = [];
        this.featuredProducts = [];
        this.currentPage = 1;
        this.totalPages = 1;
        this.currentFilters = {};
        this.init();
    }

    /**
     * Inicializar gerenciador de produtos
     */
    async init() {
        this.bindEvents();
        await this.loadCategories();
        await this.loadFeaturedProducts();
        await this.loadProducts();
    }

    /**
     * Vincular eventos
     */
    bindEvents() {
        // Busca
        const searchBtn = document.getElementById('search-btn');
        const searchInput = document.getElementById('search-input');
        
        if (searchBtn) {
            searchBtn.addEventListener('click', () => this.handleSearch());
        }
        
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.handleSearch();
                }
            });
        }

        // Filtros
        const categoryFilter = document.getElementById('category-filter');
        const sortFilter = document.getElementById('sort-filter');
        
        if (categoryFilter) {
            categoryFilter.addEventListener('change', () => this.handleFilterChange());
        }
        
        if (sortFilter) {
            sortFilter.addEventListener('change', () => this.handleFilterChange());
        }

        // Botão explorar
        const exploreBtn = document.getElementById('explore-btn');
        if (exploreBtn) {
            exploreBtn.addEventListener('click', () => {
                document.getElementById('products-section').scrollIntoView({ 
                    behavior: 'smooth' 
                });
            });
        }
    }

    /**
     * Carregar categorias
     */
    async loadCategories() {
        try {
            const response = await api.getCategories();
            this.categories = response.data.categories;
            this.renderCategories();
            this.populateCategoryFilter();
        } catch (error) {
            console.error('Erro ao carregar categorias:', error);
        }
    }

    /**
     * Carregar produtos em destaque
     */
    async loadFeaturedProducts() {
        try {
            const response = await api.getFeaturedProducts(6);
            this.featuredProducts = response.data.products;
            this.renderFeaturedProducts();
        } catch (error) {
            console.error('Erro ao carregar produtos em destaque:', error);
        }
    }

    /**
     * Carregar produtos
     */
    async loadProducts(page = 1) {
        try {
            const params = {
                page,
                limit: 12,
                ...this.currentFilters
            };

            const response = await api.getProducts(params);
            this.products = response.data.products;
            this.currentPage = response.data.pagination.page;
            this.totalPages = response.data.pagination.totalPages;
            
            this.renderProducts();
            this.renderPagination();
        } catch (error) {
            console.error('Erro ao carregar produtos:', error);
            this.renderError('Erro ao carregar produtos');
        }
    }

    /**
     * Buscar produtos
     */
    async searchProducts(query) {
        if (!query || query.trim().length < 2) {
            UI.showToast('warning', 'Busca inválida', 'Digite pelo menos 2 caracteres para buscar');
            return;
        }

        try {
            const response = await api.searchProducts(query.trim());
            this.products = response.data.products;
            this.currentPage = 1;
            this.totalPages = 1;
            
            this.renderProducts();
            this.renderPagination();
            
            // Scroll para produtos
            document.getElementById('products-section').scrollIntoView({ 
                behavior: 'smooth' 
            });
            
            UI.showToast('info', 'Busca realizada', `${this.products.length} produtos encontrados`);
        } catch (error) {
            console.error('Erro na busca:', error);
            UI.showToast('error', 'Erro na busca', error.message);
        }
    }

    /**
     * Obter produto por ID
     */
    async getProduct(id) {
        try {
            const response = await api.getProduct(id);
            return response.data.product;
        } catch (error) {
            console.error('Erro ao obter produto:', error);
            throw error;
        }
    }

    /**
     * Renderizar categorias
     */
    renderCategories() {
        const categoriesGrid = document.getElementById('categories-grid');
        if (!categoriesGrid) return;

        if (!this.categories.length) {
            categoriesGrid.innerHTML = '<p class="text-center">Nenhuma categoria encontrada</p>';
            return;
        }

        // Ícones para categorias
        const categoryIcons = {
            'Eletrônicos': 'fas fa-mobile-alt',
            'Informática': 'fas fa-laptop',
            'Áudio': 'fas fa-headphones',
            'Wearables': 'fas fa-watch',
            'Fotografia': 'fas fa-camera',
            'Games': 'fas fa-gamepad',
            'Casa': 'fas fa-home',
            'Moda': 'fas fa-tshirt',
            'Esportes': 'fas fa-dumbbell',
            'Livros': 'fas fa-book'
        };

        categoriesGrid.innerHTML = this.categories.map(category => `
            <div class="category-card" data-category="${category}">
                <i class="${categoryIcons[category] || 'fas fa-tag'}"></i>
                <h3>${category}</h3>
            </div>
        `).join('');

        // Vincular eventos das categorias
        categoriesGrid.querySelectorAll('.category-card').forEach(card => {
            card.addEventListener('click', () => {
                const category = card.dataset.category;
                this.filterByCategory(category);
            });
        });
    }

    /**
     * Renderizar produtos em destaque
     */
    renderFeaturedProducts() {
        const featuredGrid = document.getElementById('featured-products');
        if (!featuredGrid) return;

        if (!this.featuredProducts.length) {
            featuredGrid.innerHTML = '<p class="text-center">Nenhum produto em destaque</p>';
            return;
        }

        featuredGrid.innerHTML = this.featuredProducts.map(product => 
            this.createProductCardHTML(product)
        ).join('');

        this.bindProductEvents(featuredGrid);
    }

    /**
     * Renderizar produtos
     */
    renderProducts() {
        const productsGrid = document.getElementById('all-products');
        if (!productsGrid) return;

        if (!this.products.length) {
            productsGrid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <i class="fas fa-search"></i>
                    <h3>Nenhum produto encontrado</h3>
                    <p>Tente ajustar os filtros ou fazer uma nova busca</p>
                </div>
            `;
            return;
        }

        productsGrid.innerHTML = this.products.map(product => 
            this.createProductCardHTML(product)
        ).join('');

        this.bindProductEvents(productsGrid);
    }

    /**
     * Criar HTML do card de produto
     */
    createProductCardHTML(product) {
        const isAvailable = product.available && product.stock > 0;
        const stockText = product.stock > 0 ? `${product.stock} em estoque` : 'Fora de estoque';
        
        return `
            <div class="product-card ${!isAvailable ? 'out-of-stock' : ''}" data-product-id="${product.id}">
                <img src="${product.image_url || '/images/placeholder.jpg'}" 
                     alt="${product.name}" 
                     class="product-image"
                     onerror="this.src='/images/placeholder.jpg'">
                <div class="product-info">
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-description">${product.description || ''}</p>
                    <div class="product-price">R$ ${product.price.toFixed(2)}</div>
                    <div class="product-meta">
                        <span class="product-category">${product.category || 'Geral'}</span>
                        <span class="product-stock ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}">
                            ${stockText}
                        </span>
                    </div>
                    <div class="product-actions">
                        <button class="btn btn-outline view-product" data-product-id="${product.id}">
                            <i class="fas fa-eye"></i>
                            Ver Detalhes
                        </button>
                        <button class="btn btn-primary add-to-cart" 
                                data-product-id="${product.id}" 
                                ${!isAvailable ? 'disabled' : ''}>
                            <i class="fas fa-shopping-cart"></i>
                            ${!isAvailable ? 'Indisponível' : 'Adicionar'}
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Vincular eventos dos produtos
     */
    bindProductEvents(container) {
        // Botões de adicionar ao carrinho
        container.querySelectorAll('.add-to-cart').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const productId = parseInt(btn.dataset.productId);
                
                if (btn.disabled) return;
                
                const originalText = btn.innerHTML;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adicionando...';
                btn.disabled = true;
                
                try {
                    await cart.addItem(productId, 1);
                } catch (error) {
                    console.error('Erro ao adicionar ao carrinho:', error);
                } finally {
                    btn.innerHTML = originalText;
                    btn.disabled = false;
                }
            });
        });

        // Botões de ver detalhes
        container.querySelectorAll('.view-product').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const productId = parseInt(btn.dataset.productId);
                await this.showProductModal(productId);
            });
        });

        // Click no card do produto
        container.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('click', async () => {
                const productId = parseInt(card.dataset.productId);
                await this.showProductModal(productId);
            });
        });
    }

    /**
     * Mostrar modal do produto
     */
    async showProductModal(productId) {
        try {
            const product = await this.getProduct(productId);
            
            const modalTitle = document.getElementById('product-modal-title');
            const productDetails = document.getElementById('product-details');
            
            if (modalTitle) {
                modalTitle.textContent = product.name;
            }
            
            if (productDetails) {
                const isAvailable = product.available && product.stock > 0;
                
                productDetails.innerHTML = `
                    <div class="product-modal-content">
                        <div class="product-modal-image">
                            <img src="${product.image_url || '/images/placeholder.jpg'}" 
                                 alt="${product.name}"
                                 onerror="this.src='/images/placeholder.jpg'">
                        </div>
                        <div class="product-modal-info">
                            <h2>${product.name}</h2>
                            <p class="product-modal-description">${product.description || 'Sem descrição disponível'}</p>
                            <div class="product-modal-price">R$ ${product.price.toFixed(2)}</div>
                            <div class="product-modal-meta">
                                <p><strong>Categoria:</strong> ${product.category || 'Geral'}</p>
                                <p><strong>Estoque:</strong> 
                                    <span class="${product.stock > 0 ? 'text-success' : 'text-error'}">
                                        ${product.stock > 0 ? `${product.stock} unidades` : 'Fora de estoque'}
                                    </span>
                                </p>
                                <p><strong>Status:</strong> 
                                    <span class="${isAvailable ? 'text-success' : 'text-error'}">
                                        ${isAvailable ? 'Disponível' : 'Indisponível'}
                                    </span>
                                </p>
                            </div>
                            <div class="product-modal-actions">
                                <div class="quantity-selector">
                                    <label for="modal-quantity">Quantidade:</label>
                                    <div class="quantity-control">
                                        <button type="button" id="modal-qty-decrease">
                                            <i class="fas fa-minus"></i>
                                        </button>
                                        <input type="number" id="modal-quantity" value="1" min="1" max="${Math.min(product.stock, 99)}">
                                        <button type="button" id="modal-qty-increase">
                                            <i class="fas fa-plus"></i>
                                        </button>
                                    </div>
                                </div>
                                <button class="btn btn-primary btn-large" 
                                        id="modal-add-to-cart" 
                                        data-product-id="${product.id}"
                                        ${!isAvailable ? 'disabled' : ''}>
                                    <i class="fas fa-shopping-cart"></i>
                                    ${!isAvailable ? 'Indisponível' : 'Adicionar ao Carrinho'}
                                </button>
                            </div>
                        </div>
                    </div>
                `;
                
                // Vincular eventos do modal
                this.bindProductModalEvents(product);
            }
            
            UI.openModal('product-modal');
        } catch (error) {
            console.error('Erro ao carregar produto:', error);
            UI.showToast('error', 'Erro', 'Não foi possível carregar os detalhes do produto');
        }
    }

    /**
     * Vincular eventos do modal do produto
     */
    bindProductModalEvents(product) {
        const quantityInput = document.getElementById('modal-quantity');
        const decreaseBtn = document.getElementById('modal-qty-decrease');
        const increaseBtn = document.getElementById('modal-qty-increase');
        const addToCartBtn = document.getElementById('modal-add-to-cart');
        
        if (decreaseBtn) {
            decreaseBtn.addEventListener('click', () => {
                const current = parseInt(quantityInput.value);
                if (current > 1) {
                    quantityInput.value = current - 1;
                }
            });
        }
        
        if (increaseBtn) {
            increaseBtn.addEventListener('click', () => {
                const current = parseInt(quantityInput.value);
                const max = Math.min(product.stock, 99);
                if (current < max) {
                    quantityInput.value = current + 1;
                }
            });
        }
        
        if (addToCartBtn && !addToCartBtn.disabled) {
            addToCartBtn.addEventListener('click', async () => {
                const quantity = parseInt(quantityInput.value) || 1;
                const productId = parseInt(addToCartBtn.dataset.productId);
                
                const originalText = addToCartBtn.innerHTML;
                addToCartBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adicionando...';
                addToCartBtn.disabled = true;
                
                try {
                    await cart.addItem(productId, quantity);
                    UI.closeModal('product-modal');
                } catch (error) {
                    console.error('Erro ao adicionar ao carrinho:', error);
                } finally {
                    addToCartBtn.innerHTML = originalText;
                    addToCartBtn.disabled = false;
                }
            });
        }
    }

    /**
     * Renderizar paginação
     */
    renderPagination() {
        const pagination = document.getElementById('pagination');
        if (!pagination) return;

        if (this.totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '';
        
        // Botão anterior
        paginationHTML += `
            <button ${this.currentPage === 1 ? 'disabled' : ''} 
                    data-page="${this.currentPage - 1}">
                <i class="fas fa-chevron-left"></i>
            </button>
        `;
        
        // Páginas
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(this.totalPages, this.currentPage + 2);
        
        if (startPage > 1) {
            paginationHTML += `<button data-page="1">1</button>`;
            if (startPage > 2) {
                paginationHTML += `<span>...</span>`;
            }
        }
        
        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <button ${i === this.currentPage ? 'class="active"' : ''} 
                        data-page="${i}">
                    ${i}
                </button>
            `;
        }
        
        if (endPage < this.totalPages) {
            if (endPage < this.totalPages - 1) {
                paginationHTML += `<span>...</span>`;
            }
            paginationHTML += `<button data-page="${this.totalPages}">${this.totalPages}</button>`;
        }
        
        // Botão próximo
        paginationHTML += `
            <button ${this.currentPage === this.totalPages ? 'disabled' : ''} 
                    data-page="${this.currentPage + 1}">
                <i class="fas fa-chevron-right"></i>
            </button>
        `;
        
        pagination.innerHTML = paginationHTML;
        
        // Vincular eventos
        pagination.querySelectorAll('button[data-page]').forEach(btn => {
            btn.addEventListener('click', () => {
                const page = parseInt(btn.dataset.page);
                if (page !== this.currentPage) {
                    this.loadProducts(page);
                }
            });
        });
    }

    /**
     * Renderizar erro
     */
    renderError(message) {
        const productsGrid = document.getElementById('all-products');
        if (productsGrid) {
            productsGrid.innerHTML = `
                <div class="error-state" style="grid-column: 1 / -1;">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Erro ao carregar produtos</h3>
                    <p>${message}</p>
                    <button class="btn btn-primary" onclick="products.loadProducts()">
                        Tentar Novamente
                    </button>
                </div>
            `;
        }
    }

    /**
     * Popular filtro de categorias
     */
    populateCategoryFilter() {
        const categoryFilter = document.getElementById('category-filter');
        if (!categoryFilter) return;

        categoryFilter.innerHTML = '<option value="">Todas as Categorias</option>';
        this.categories.forEach(category => {
            categoryFilter.innerHTML += `<option value="${category}">${category}</option>`;
        });
    }

    /**
     * Filtrar por categoria
     */
    async filterByCategory(category) {
        this.currentFilters.category = category;
        this.currentPage = 1;
        
        // Atualizar filtro visual
        const categoryFilter = document.getElementById('category-filter');
        if (categoryFilter) {
            categoryFilter.value = category;
        }
        
        await this.loadProducts();
        
        // Scroll para produtos
        document.getElementById('products-section').scrollIntoView({ 
            behavior: 'smooth' 
        });
    }

    /**
     * Lidar com busca
     */
    handleSearch() {
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            const query = searchInput.value.trim();
            if (query) {
                this.searchProducts(query);
            }
        }
    }

    /**
     * Lidar com mudança de filtros
     */
    async handleFilterChange() {
        const categoryFilter = document.getElementById('category-filter');
        const sortFilter = document.getElementById('sort-filter');
        
        this.currentFilters = {};
        
        if (categoryFilter && categoryFilter.value) {
            this.currentFilters.category = categoryFilter.value;
        }
        
        if (sortFilter && sortFilter.value) {
            const [sortBy, sortOrder] = sortFilter.value.split('-');
            this.currentFilters.sortBy = sortBy;
            this.currentFilters.sortOrder = sortOrder;
        }
        
        this.currentPage = 1;
        await this.loadProducts();
    }
}

// Instância global do gerenciador de produtos
const products = new ProductsManager();
