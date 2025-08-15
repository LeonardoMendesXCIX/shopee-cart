# 🛒 Shopee Cart - Sistema de Carrinho de Compras Moderno

<div align="center">

![Node.js](https://img.shields.io/badge/Node.js-18+-green?style=for-the-badge&logo=node.js)
![Express](https://img.shields.io/badge/Express-4.18+-blue?style=for-the-badge&logo=express)
![SQLite](https://img.shields.io/badge/SQLite-3.0+-orange?style=for-the-badge&logo=sqlite)
![JWT](https://img.shields.io/badge/JWT-Auth-red?style=for-the-badge&logo=jsonwebtokens)
![Status](https://img.shields.io/badge/Status-Completo-success?style=for-the-badge)

**Sistema completo de carrinho de compras inspirado na Shopee, desenvolvido com Node.js, Express, SQLite e interface web moderna.**

[🚀 Demo Online](#-como-executar) • [📖 Documentação](#-funcionalidades) • [🛠️ Tecnologias](#-tecnologias-utilizadas) • [👨‍💻 Desenvolvedor](#-autor)

</div>

---

## 📋 Tabela de Conteúdos

- [🎯 Sobre o Projeto](#-sobre-o-projeto)
- [✨ Funcionalidades](#-funcionalidades)
- [🛠️ Tecnologias Utilizadas](#️-tecnologias-utilizadas)
- [🚀 Como Executar](#-como-executar)
- [📁 Estrutura do Projeto](#-estrutura-do-projeto)
- [🔧 API Endpoints](#-api-endpoints)
- [💡 Melhorias Implementadas](#-melhorias-implementadas)
- [🔮 Evoluções Futuras](#-evoluções-futuras)
- [📸 Screenshots](#-screenshots)
- [🤝 Contribuição](#-contribuição)
- [👨‍💻 Autor](#-autor)

---

## 🎯 Sobre o Projeto

O **Shopee Cart** é um sistema completo de carrinho de compras desenvolvido como projeto educacional de alto impacto para portfólio. Inspirado na interface e funcionalidades da Shopee, o projeto demonstra conhecimentos avançados em desenvolvimento full-stack com Node.js.

### 🎨 Design Inspirado na Shopee
- Interface moderna e responsiva
- Cores e layout similares à Shopee
- Experiência de usuário otimizada
- Componentes reutilizáveis e modulares

### 🏗️ Arquitetura Profissional
- **Backend**: API REST robusta com Express.js
- **Autenticação**: JWT com middleware de segurança
- **Banco de Dados**: SQLite com queries otimizadas
- **Frontend**: JavaScript vanilla com padrões modernos
- **Segurança**: Rate limiting, validação de dados, sanitização

---

## ✨ Funcionalidades

### 🔐 **Sistema de Autenticação**
- [x] Registro de usuários com validação
- [x] Login/logout com JWT
- [x] Middleware de autenticação
- [x] Gerenciamento de sessão
- [x] Validação de senhas seguras

### 🛍️ **Gerenciamento de Produtos**
- [x] Catálogo completo de produtos
- [x] Categorização automática
- [x] Sistema de busca avançada
- [x] Filtros por categoria e preço
- [x] Produtos em destaque
- [x] Controle de estoque em tempo real

### 🛒 **Carrinho de Compras**
- [x] Adicionar/remover itens
- [x] Atualização de quantidades
- [x] Cálculo automático de totais
- [x] Validação de estoque
- [x] Persistência no banco de dados
- [x] Interface lateral deslizante

### 📦 **Sistema de Pedidos**
- [x] Criação de pedidos
- [x] Histórico de compras
- [x] Status de pedidos
- [x] Cancelamento de pedidos
- [x] Controle de estoque automático

### 🎨 **Interface de Usuário**
- [x] Design responsivo (mobile-first)
- [x] Notificações toast
- [x] Modais interativos
- [x] Loading states
- [x] Animações suaves
- [x] Tema inspirado na Shopee

---

## 🛠️ Tecnologias Utilizadas

### **Backend**
- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web minimalista
- **SQLite** - Banco de dados relacional
- **JWT** - Autenticação stateless
- **bcryptjs** - Hash de senhas
- **express-validator** - Validação de dados
- **helmet** - Segurança HTTP
- **cors** - Cross-Origin Resource Sharing
- **express-rate-limit** - Rate limiting

### **Frontend**
- **HTML5** - Estrutura semântica
- **CSS3** - Estilização moderna (Grid, Flexbox, Custom Properties)
- **JavaScript ES6+** - Lógica da aplicação
- **Font Awesome** - Ícones
- **Google Fonts** - Tipografia (Inter)

### **Ferramentas de Desenvolvimento**
- **nodemon** - Auto-reload do servidor
- **dotenv** - Gerenciamento de variáveis de ambiente
- **Git** - Controle de versão

---

## 🚀 Como Executar

### **Pré-requisitos**
- Node.js 16+ instalado
- npm ou yarn
- Git

### **Instalação**

1. **Baixe o projeto**
```bash
# Baixe e extraia o projeto para uma pasta local
cd shopee-cart-nodejs
```

2. **Instale as dependências**
```bash
npm install
```

3. **Configure as variáveis de ambiente**
```bash
cp .env.example .env
# Edite o arquivo .env com suas configurações
```

4. **Inicie o servidor**
```bash
# Desenvolvimento
npm run dev

# Produção
npm start
```

5. **Acesse a aplicação**
```
http://localhost:3000
```

### **Scripts Disponíveis**
```bash
npm start      # Iniciar em produção
npm run dev    # Iniciar em desenvolvimento
npm run build  # Build da aplicação
npm test       # Executar testes (futuro)
```

---

## 📁 Estrutura do Projeto

```
shopee-cart-nodejs/
├── 📁 src/                    # Código fonte do backend
│   ├── 📁 config/            # Configurações (banco, etc.)
│   ├── 📁 controllers/       # Controladores da API
│   ├── 📁 middleware/        # Middlewares (auth, validation)
│   ├── 📁 models/           # Modelos de dados
│   └── 📁 routes/           # Rotas da API
├── 📁 public/               # Frontend da aplicação
│   ├── 📁 css/             # Estilos CSS
│   ├── 📁 js/              # JavaScript do frontend
│   └── index.html          # Página principal
├── 📁 database/            # Banco de dados SQLite
├── 📁 docs/               # Documentação
├── 📄 server.js           # Servidor principal
├── 📄 package.json        # Dependências e scripts
├── 📄 .env.example        # Exemplo de variáveis de ambiente
├── 📄 Procfile           # Deploy Heroku
└── 📄 README.md          # Este arquivo
```

---

## 🔧 API Endpoints

### **Autenticação**
```http
POST   /api/auth/register     # Registrar usuário
POST   /api/auth/login        # Login
GET    /api/auth/profile      # Obter perfil
PUT    /api/auth/profile      # Atualizar perfil
POST   /api/auth/logout       # Logout
```

### **Produtos**
```http
GET    /api/products          # Listar produtos
GET    /api/products/:id      # Obter produto
GET    /api/products/featured # Produtos em destaque
GET    /api/products/search   # Buscar produtos
GET    /api/products/categories # Listar categorias
```

### **Carrinho**
```http
GET    /api/cart             # Obter carrinho
POST   /api/cart/add         # Adicionar item
PUT    /api/cart/item/:id    # Atualizar item
DELETE /api/cart/item/:id    # Remover item
DELETE /api/cart/clear       # Limpar carrinho
```

### **Pedidos**
```http
POST   /api/orders           # Criar pedido
GET    /api/orders           # Listar pedidos
GET    /api/orders/:id       # Obter pedido
PUT    /api/orders/:id/cancel # Cancelar pedido
```

---

## 💡 Melhorias Implementadas

### **🔒 Segurança Avançada**
- Rate limiting para prevenir ataques
- Sanitização de dados de entrada
- Headers de segurança com Helmet
- Validação robusta com express-validator
- Hash de senhas com bcrypt (12 rounds)

### **🎨 Interface Moderna**
- Design system consistente
- Componentes reutilizáveis
- Animações e transições suaves
- Feedback visual em tempo real
- Responsividade completa

### **⚡ Performance**
- Queries otimizadas no banco
- Lazy loading de imagens
- Debounce em buscas
- Cache de dados estáticos
- Compressão de assets

### **🛠️ Arquitetura**
- Separação clara de responsabilidades
- Padrão MVC implementado
- Middleware customizados
- Error handling centralizado
- Logging estruturado

---

## 🔮 Evoluções Futuras

### **📈 Funcionalidades Planejadas**
- [ ] Sistema de cupons de desconto
- [ ] Ranking de produtos mais vendidos
- [ ] Notificações push em tempo real
- [ ] Chat de suporte ao cliente
- [ ] Sistema de avaliações e comentários
- [ ] Integração com gateway de pagamento
- [ ] Dashboard administrativo
- [ ] Relatórios e analytics
- [ ] API de terceiros (CEP, frete)
- [ ] PWA (Progressive Web App)

### **🔧 Melhorias Técnicas**
- [ ] Testes unitários e integração
- [ ] Docker containerization
- [ ] CI/CD pipeline
- [ ] Monitoramento e logs
- [ ] Cache Redis
- [ ] WebSockets para real-time
- [ ] GraphQL API
- [ ] Microserviços

---

## 📸 Screenshots

### 🏠 **Página Inicial**
Interface moderna com produtos em destaque e categorias organizadas.

### 🛒 **Carrinho de Compras**
Sidebar deslizante com resumo completo e cálculos automáticos.

### 📱 **Versão Mobile**
Design totalmente responsivo otimizado para dispositivos móveis.

### 🔐 **Sistema de Login**
Modais elegantes para autenticação com validação em tempo real.

---

## 🤝 Contribuição

Contribuições são sempre bem-vindas! Para contribuir:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

### **📋 Guidelines**
- Siga os padrões de código existentes
- Adicione testes para novas funcionalidades
- Atualize a documentação quando necessário
- Use commits semânticos

---

## 👨‍💻 Autor

<div align="center">

### **Leonardo Mendes**

**Desenvolvedor Full-Stack apaixonado por criar soluções inovadoras**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/leonardo-mendes)
[![Email](https://img.shields.io/badge/Email-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:lbelodasilvamendes@outlook.com)

</div>

### **🎯 Sobre Mim**
Estudante Fullstack em desenvolvimento web, com foco em tecnologias modernas e boas práticas de desenvolvimento. Aprendendo Node.js, React e arquiteturas escaláveis. Sempre buscando aprender e compartilhar conhecimento com a comunidade.

### **💼 Projetos em Destaque**
- 🛒 **Shopee Cart** - Sistema de e-commerce completo
- 🎮 **Game Hub** - Plataforma de jogos online
- 📊 **Dashboard Analytics** - Sistema de métricas em tempo real
- 🏦 **Banking API** - API bancária com segurança avançada

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 🙏 Agradecimentos

- **Digital Innovation One (DIO)** - Pela inspiração e desafio
- **Shopee** - Pela referência de design e UX
- **Comunidade Open Source** - Pelas ferramentas incríveis
- **Você** - Por conferir este projeto!

---

<div align="center">

**⭐ Se este projeto te ajudou, considere dar uma estrela!**

**🚀 Desenvolvido com ❤️ por Leonardo Mendes - 2025**

</div>
