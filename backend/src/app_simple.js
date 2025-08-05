const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const sequelize = require('./config/database');
const { User, Run, Territory, Battle } = require('./models');

// Importar rotas
const authRoutes = require('./routes/auth');
const runRoutes = require('./routes/runs');
const territoryRoutes = require('./routes/territories');
const rankingRoutes = require('./routes/ranking');

const app = express();

// Middlewares de segurança e logging
app.use(helmet());
app.use(morgan('combined'));

// CORS - permitir todas as origens para desenvolvimento
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Middleware para parsing JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware para logging de requisições
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Rotas da API
app.use('/api/auth', authRoutes);
app.use('/api/runs', runRoutes);
app.use('/api/territories', territoryRoutes);
app.use('/api/ranking', rankingRoutes);

// Rota de health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Rota raiz
app.get('/', (req, res) => {
  res.json({
    message: 'App Corrida API',
    version: '1.0.0',
    description: 'API para aplicativo de corrida gamificado',
    endpoints: {
      auth: '/api/auth',
      runs: '/api/runs',
      territories: '/api/territories',
      ranking: '/api/ranking',
      health: '/health'
    }
  });
});

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
  console.error('Erro na aplicação:', err);
  
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' 
      ? 'Erro interno do servidor' 
      : err.message,
    timestamp: new Date().toISOString()
  });
});

// Middleware para rotas não encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Rota não encontrada',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

// Função para inicializar o banco de dados
async function initializeDatabase() {
  try {
    // Testar conexão
    await sequelize.authenticate();
    console.log('Conexão com o banco de dados estabelecida com sucesso.');

    // Sincronizar modelos (criar tabelas se não existirem)
    await sequelize.sync({ alter: true });
    console.log('Modelos sincronizados com o banco de dados.');

    // Criar alguns dados de exemplo
    const existingUsers = await User.count();
    if (existingUsers === 0) {
      console.log('Criando dados de exemplo...');
      
      // Criar usuários de exemplo
      const users = await User.bulkCreate([
        {
          firebase_uid: 'demo_user_1',
          email: 'joao@appcorrida.com',
          display_name: 'João Silva',
          level: 8,
          experience_points: 7500,
          total_distance: 45.2,
          total_time: 12600,
          total_calories: 3200,
          territories_count: 18,
          coins: 520,
        },
        {
          firebase_uid: 'demo_user_2',
          email: 'maria@appcorrida.com',
          display_name: 'Maria Santos',
          level: 6,
          experience_points: 5200,
          total_distance: 32.8,
          total_time: 9800,
          total_calories: 2400,
          territories_count: 14,
          coins: 380,
        },
        {
          firebase_uid: 'demo_user_3',
          email: 'pedro@appcorrida.com',
          display_name: 'Pedro Costa',
          level: 4,
          experience_points: 3100,
          total_distance: 18.5,
          total_time: 5400,
          total_calories: 1350,
          territories_count: 8,
          coins: 210,
        }
      ]);
      
      console.log('Dados de exemplo criados.');
    }

  } catch (error) {
    console.error('Erro ao inicializar banco de dados:', error);
    process.exit(1);
  }
}

// Função para iniciar o servidor
async function startServer() {
  try {
    await initializeDatabase();
    
    const PORT = process.env.PORT || 3000;
    
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`
🚀 Servidor App Corrida iniciado!
📍 Porta: ${PORT}
🌍 Ambiente: ${process.env.NODE_ENV || 'development'}
📊 Health Check: http://localhost:${PORT}/health
📚 API Docs: http://localhost:${PORT}/
      `);
    });

  } catch (error) {
    console.error('Erro ao iniciar servidor:', error);
    process.exit(1);
  }
}

// Iniciar aplicação
if (require.main === module) {
  startServer();
}

module.exports = app;

