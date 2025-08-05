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

    // Criar alguns territórios de exemplo para São Paulo
    const existingTerritories = await Territory.count();
    if (existingTerritories === 0) {
      console.log('Criando territórios de exemplo para São Paulo...');
      
      // Bbox aproximado do centro de São Paulo
      const saoPauloBbox = [-46.7, -23.6, -46.6, -23.5];
      
      const TerritoryService = require('./services/territoryService');
      await TerritoryService.initializeRegion('sao_paulo_centro', saoPauloBbox, 0.3);
      
      console.log('Territórios de exemplo criados.');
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

