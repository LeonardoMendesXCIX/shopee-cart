/**
 * API Client - Shopee Cart
 * Sistema de carrinho de compras moderno
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

class ApiClient {
    constructor() {
        this.baseURL = '/api';
        this.token = localStorage.getItem('token');
    }

    /**
     * Configurar token de autenticação
     */
    setToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('token', token);
        } else {
            localStorage.removeItem('token');
        }
    }

    /**
     * Obter headers padrão
     */
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        return headers;
    }

    /**
     * Fazer requisição HTTP
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: this.getHeaders(),
            ...options
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.error || 'Erro na requisição');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    /**
     * GET request
     */
    async get(endpoint, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = queryString ? `${endpoint}?${queryString}` : endpoint;
        
        return this.request(url, {
            method: 'GET'
        });
    }

    /**
     * POST request
     */
    async post(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    /**
     * PUT request
     */
    async put(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    /**
     * DELETE request
     */
    async delete(endpoint) {
        return this.request(endpoint, {
            method: 'DELETE'
        });
    }

    // ===== AUTH ENDPOINTS =====

    /**
     * Registrar usuário
     */
    async register(userData) {
        return this.post('/auth/register', userData);
    }

    /**
     * Login
     */
    async login(credentials) {
        return this.post('/auth/login', credentials);
    }

    /**
     * Obter perfil
     */
    async getProfile() {
        return this.get('/auth/profile');
    }

    /**
     * Atualizar perfil
     */
    async updateProfile(userData) {
        return this.put('/auth/profile', userData);
    }

    /**
     * Alterar senha
     */
    async changePassword(passwordData) {
        return this.put('/auth/change-password', passwordData);
    }

    /**
     * Logout
     */
    async logout() {
        return this.post('/auth/logout');
    }

    /**
     * Verificar token
     */
    async verifyToken() {
        return this.get('/auth/verify');
    }

    // ===== PRODUCT ENDPOINTS =====

    /**
     * Listar produtos
     */
    async getProducts(params = {}) {
        return this.get('/products', params);
    }

    /**
     * Obter produto por ID
     */
    async getProduct(id) {
        return this.get(`/products/${id}`);
    }

    /**
     * Obter produtos em destaque
     */
    async getFeaturedProducts(limit = 6) {
        return this.get('/products/featured', { limit });
    }

    /**
     * Obter produtos por categoria
     */
    async getProductsByCategory(category, limit = 20) {
        return this.get(`/products/category/${category}`, { limit });
    }

    /**
     * Obter categorias
     */
    async getCategories() {
        return this.get('/products/categories');
    }

    /**
     * Buscar produtos
     */
    async searchProducts(query, params = {}) {
        return this.get('/products/search', { q: query, ...params });
    }

    // ===== CART ENDPOINTS =====

    /**
     * Obter carrinho
     */
    async getCart() {
        return this.get('/cart');
    }

    /**
     * Adicionar item ao carrinho
     */
    async addToCart(productId, quantity = 1) {
        return this.post('/cart/add', {
            product_id: productId,
            quantity
        });
    }

    /**
     * Atualizar item do carrinho
     */
    async updateCartItem(productId, quantity) {
        return this.put(`/cart/item/${productId}`, { quantity });
    }

    /**
     * Remover item do carrinho
     */
    async removeFromCart(productId) {
        return this.delete(`/cart/item/${productId}`);
    }

    /**
     * Limpar carrinho
     */
    async clearCart() {
        return this.delete('/cart/clear');
    }

    /**
     * Obter contagem do carrinho
     */
    async getCartCount() {
        return this.get('/cart/count');
    }

    /**
     * Validar carrinho
     */
    async validateCart() {
        return this.get('/cart/validate');
    }

    // ===== ORDER ENDPOINTS =====

    /**
     * Criar pedido
     */
    async createOrder() {
        return this.post('/orders');
    }

    /**
     * Obter pedidos do usuário
     */
    async getUserOrders(params = {}) {
        return this.get('/orders', params);
    }

    /**
     * Obter pedido por ID
     */
    async getOrder(id) {
        return this.get(`/orders/${id}`);
    }

    /**
     * Cancelar pedido
     */
    async cancelOrder(id) {
        return this.put(`/orders/${id}/cancel`);
    }

    /**
     * Obter estatísticas dos pedidos
     */
    async getOrderStats() {
        return this.get('/orders/stats');
    }

    // ===== STATUS ENDPOINT =====

    /**
     * Verificar status da API
     */
    async getStatus() {
        return this.get('/status');
    }
}

// Instância global da API
const api = new ApiClient();

// Interceptor para lidar com erros de autenticação
const originalRequest = api.request.bind(api);
api.request = async function(endpoint, options = {}) {
    try {
        return await originalRequest(endpoint, options);
    } catch (error) {
        // Se erro 401 (não autorizado), limpar token e redirecionar para login
        if (error.message.includes('401') || error.message.includes('Token')) {
            this.setToken(null);
            // Disparar evento customizado para atualizar UI
            window.dispatchEvent(new CustomEvent('auth:logout'));
        }
        throw error;
    }
};
