/**
 * Configuração do Banco de Dados SQLite
 * Sistema de carrinho de compras - Shopee Cart
 * 
 * @author Leonardo Mendes
 * @email lbelodasilvamendes@outlook.com
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Caminho do banco de dados
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../database/shopee_cart.db');

// Garantir que o diretório do banco existe
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

/**
 * Criar conexão com o banco de dados
 */
function createConnection() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('❌ Erro ao conectar com o banco:', err.message);
        reject(err);
      } else {
        console.log('✅ Conectado ao banco SQLite');
        resolve(db);
      }
    });
  });
}

/**
 * Inicializar tabelas do banco de dados
 */
async function initializeDatabase() {
  const db = await createConnection();
  
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Tabela de usuários
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Tabela de produtos
      db.run(`
        CREATE TABLE IF NOT EXISTS products (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          description TEXT,
          price DECIMAL(10,2) NOT NULL,
          image_url TEXT,
          category TEXT,
          stock INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Tabela de carrinho
      db.run(`
        CREATE TABLE IF NOT EXISTS cart_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          product_id INTEGER NOT NULL,
          quantity INTEGER NOT NULL DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
          FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
          UNIQUE(user_id, product_id)
        )
      `);

      // Tabela de pedidos
      db.run(`
        CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          total_amount DECIMAL(10,2) NOT NULL,
          status TEXT DEFAULT 'pending',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
      `);

      // Tabela de itens do pedido
      db.run(`
        CREATE TABLE IF NOT EXISTS order_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id INTEGER NOT NULL,
          product_id INTEGER NOT NULL,
          quantity INTEGER NOT NULL,
          price DECIMAL(10,2) NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
          FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
        )
      `);

      // Inserir produtos de exemplo
      const sampleProducts = [
        {
          name: 'Smartphone Samsung Galaxy A54',
          description: 'Smartphone com tela de 6.4", 128GB, câmera tripla 50MP',
          price: 1299.99,
          image_url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=300',
          category: 'Eletrônicos',
          stock: 15
        },
        {
          name: 'Notebook Lenovo IdeaPad 3',
          description: 'Notebook Intel Core i5, 8GB RAM, SSD 256GB, Tela 15.6"',
          price: 2499.99,
          image_url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=300',
          category: 'Informática',
          stock: 8
        },
        {
          name: 'Fone de Ouvido JBL Tune 510BT',
          description: 'Fone Bluetooth com cancelamento de ruído, bateria 40h',
          price: 199.99,
          image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300',
          category: 'Áudio',
          stock: 25
        },
        {
          name: 'Smartwatch Apple Watch SE',
          description: 'Relógio inteligente com GPS, monitor cardíaco, resistente à água',
          price: 1899.99,
          image_url: 'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=300',
          category: 'Wearables',
          stock: 12
        },
        {
          name: 'Câmera Canon EOS Rebel T7',
          description: 'Câmera DSLR 24.1MP, lente 18-55mm, ideal para iniciantes',
          price: 1799.99,
          image_url: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=300',
          category: 'Fotografia',
          stock: 6
        },
        {
          name: 'Console PlayStation 5',
          description: 'Console de última geração com SSD ultra-rápido, 4K, Ray Tracing',
          price: 4199.99,
          image_url: 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=300',
          category: 'Games',
          stock: 3
        }
      ];

      // Verificar se já existem produtos
      db.get('SELECT COUNT(*) as count FROM products', (err, row) => {
        if (err) {
          console.error('Erro ao verificar produtos:', err);
          reject(err);
          return;
        }

        if (row.count === 0) {
          console.log('📦 Inserindo produtos de exemplo...');
          
          const stmt = db.prepare(`
            INSERT INTO products (name, description, price, image_url, category, stock)
            VALUES (?, ?, ?, ?, ?, ?)
          `);

          sampleProducts.forEach(product => {
            stmt.run([
              product.name,
              product.description,
              product.price,
              product.image_url,
              product.category,
              product.stock
            ]);
          });

          stmt.finalize();
          console.log('✅ Produtos de exemplo inseridos com sucesso!');
        }

        db.close((err) => {
          if (err) {
            console.error('Erro ao fechar banco:', err);
            reject(err);
          } else {
            console.log('✅ Banco de dados inicializado com sucesso');
            resolve();
          }
        });
      });
    });
  });
}

/**
 * Executar query no banco de dados
 */
function runQuery(query, params = []) {
  return new Promise(async (resolve, reject) => {
    const db = await createConnection();
    
    db.run(query, params, function(err) {
      if (err) {
        reject(err);
      } else {
        resolve({ id: this.lastID, changes: this.changes });
      }
      db.close();
    });
  });
}

/**
 * Buscar dados no banco
 */
function getQuery(query, params = []) {
  return new Promise(async (resolve, reject) => {
    const db = await createConnection();
    
    db.get(query, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
      db.close();
    });
  });
}

/**
 * Buscar múltiplos registros
 */
function getAllQuery(query, params = []) {
  return new Promise(async (resolve, reject) => {
    const db = await createConnection();
    
    db.all(query, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
      db.close();
    });
  });
}

module.exports = {
  initializeDatabase,
  runQuery,
  getQuery,
  getAllQuery,
  createConnection
};
