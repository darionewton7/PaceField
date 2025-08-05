const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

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

// Dados de demonstração em memória
let demoUsers = [
  {
    id: 1,
    firebase_uid: 'demo_user_1',
    email: 'joao@appcorrida.com',
    display_name: 'João Silva',
    photo_url: null,
    level: 8,
    experience_points: 7500,
    total_distance: 45.2,
    total_time: 12600,
    total_calories: 3200,
    territories_count: 18,
    coins: 520,
    created_at: new Date('2024-01-15'),
    last_active: new Date()
  },
  {
    id: 2,
    firebase_uid: 'demo_user_2',
    email: 'maria@appcorrida.com',
    display_name: 'Maria Santos',
    photo_url: null,
    level: 6,
    experience_points: 5200,
    total_distance: 32.8,
    total_time: 9800,
    total_calories: 2400,
    territories_count: 14,
    coins: 380,
    created_at: new Date('2024-02-10'),
    last_active: new Date()
  },
  {
    id: 3,
    firebase_uid: 'demo_user_3',
    email: 'pedro@appcorrida.com',
    display_name: 'Pedro Costa',
    photo_url: null,
    level: 4,
    experience_points: 3100,
    total_distance: 18.5,
    total_time: 5400,
    total_calories: 1350,
    territories_count: 8,
    coins: 210,
    created_at: new Date('2024-03-05'),
    last_active: new Date()
  }
];

let demoRuns = [
  {
    id: 1,
    user_id: 1,
    start_time: new Date('2024-08-04T08:00:00'),
    end_time: new Date('2024-08-04T08:45:00'),
    distance: 5.2,
    duration: 2700,
    average_speed: 6.9,
    calories_burned: 380,
    experience_gained: 150,
    coins_earned: 25,
    territories_conquered: ['hex_001', 'hex_002']
  },
  {
    id: 2,
    user_id: 1,
    start_time: new Date('2024-08-03T07:30:00'),
    end_time: new Date('2024-08-03T08:00:00'),
    distance: 3.8,
    duration: 1800,
    average_speed: 7.6,
    calories_burned: 280,
    experience_gained: 120,
    coins_earned: 18,
    territories_conquered: ['hex_003']
  }
];

let demoTerritories = [
  {
    id: 'hex_001',
    center_lat: -23.5505,
    center_lng: -46.6333,
    owner_id: 1,
    strength: 85,
    last_activity: new Date(),
    coins_generated: 120
  },
  {
    id: 'hex_002',
    center_lat: -23.5515,
    center_lng: -46.6343,
    owner_id: 2,
    strength: 72,
    last_activity: new Date(),
    coins_generated: 95
  },
  {
    id: 'hex_003',
    center_lat: -23.5525,
    center_lng: -46.6353,
    owner_id: null,
    strength: 0,
    last_activity: null,
    coins_generated: 0
  }
];

// Middleware de autenticação simplificado
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token de acesso requerido' });
  }

  // Para demonstração, sempre usar o primeiro usuário
  req.user = demoUsers[0];
  next();
};

// Rotas de autenticação
app.post('/api/auth/login', authenticateToken, (req, res) => {
  res.json({
    success: true,
    user: req.user,
    token: 'demo_token_123'
  });
});

app.get('/api/auth/profile', authenticateToken, (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

// Rotas de corridas
app.post('/api/runs/start', authenticateToken, (req, res) => {
  const runId = `run_${Date.now()}`;
  res.json({
    success: true,
    runId: runId,
    startTime: new Date().toISOString(),
    message: 'Corrida iniciada com sucesso!'
  });
});

app.post('/api/runs/:runId/finish', authenticateToken, (req, res) => {
  const { distance, duration, averageSpeed, caloriesBurned } = req.body;
  
  const experienceGained = Math.floor(distance * 30);
  const coinsEarned = Math.floor(distance * 5);
  const territoriesConquered = Math.floor(distance / 2);
  
  const newRun = {
    id: demoRuns.length + 1,
    user_id: req.user.id,
    start_time: new Date(Date.now() - duration * 1000),
    end_time: new Date(),
    distance: distance,
    duration: duration,
    average_speed: averageSpeed,
    calories_burned: caloriesBurned,
    experience_gained: experienceGained,
    coins_earned: coinsEarned,
    territories_conquered: territoriesConquered
  };
  
  demoRuns.push(newRun);
  
  // Atualizar usuário
  req.user.experience_points += experienceGained;
  req.user.coins += coinsEarned;
  req.user.total_distance += distance;
  req.user.total_time += duration;
  req.user.total_calories += caloriesBurned;
  req.user.territories_count += territoriesConquered;
  
  // Verificar level up
  const newLevel = Math.floor(req.user.experience_points / 1000) + 1;
  const levelUp = newLevel > req.user.level;
  if (levelUp) {
    req.user.level = newLevel;
  }
  
  res.json({
    success: true,
    run: {
      ...newRun,
      experienceGained,
      coinsEarned,
      territoriesConquered,
      levelUp,
      newLevel: req.user.level
    }
  });
});

app.get('/api/runs/history', authenticateToken, (req, res) => {
  const userRuns = demoRuns.filter(run => run.user_id === req.user.id);
  res.json({
    success: true,
    runs: userRuns,
    total: userRuns.length
  });
});

app.get('/api/runs/stats/summary', authenticateToken, (req, res) => {
  const userRuns = demoRuns.filter(run => run.user_id === req.user.id);
  
  const stats = {
    totalRuns: userRuns.length,
    totalDistance: userRuns.reduce((sum, run) => sum + run.distance, 0),
    totalDuration: userRuns.reduce((sum, run) => sum + run.duration, 0),
    totalCalories: userRuns.reduce((sum, run) => sum + run.calories_burned, 0),
    averageSpeed: userRuns.length > 0 
      ? userRuns.reduce((sum, run) => sum + run.average_speed, 0) / userRuns.length 
      : 0,
    longestRun: userRuns.length > 0 
      ? Math.max(...userRuns.map(run => run.distance)) 
      : 0,
    longestDuration: userRuns.length > 0 
      ? Math.max(...userRuns.map(run => run.duration)) 
      : 0
  };
  
  res.json({
    success: true,
    stats
  });
});

// Rotas de territórios
app.get('/api/territories/nearby', authenticateToken, (req, res) => {
  res.json({
    success: true,
    territories: demoTerritories
  });
});

app.get('/api/territories/my-territories', authenticateToken, (req, res) => {
  const myTerritories = demoTerritories.filter(t => t.owner_id === req.user.id);
  res.json({
    success: true,
    territories: myTerritories
  });
});

// Rotas de ranking
app.get('/api/ranking/global', authenticateToken, (req, res) => {
  const ranking = demoUsers
    .sort((a, b) => b.experience_points - a.experience_points)
    .map((user, index) => ({
      ...user,
      position: index + 1,
      isCurrentUser: user.id === req.user.id
    }));
  
  res.json({
    success: true,
    ranking
  });
});

app.get('/api/ranking/distance', authenticateToken, (req, res) => {
  const ranking = demoUsers
    .sort((a, b) => b.total_distance - a.total_distance)
    .map((user, index) => ({
      ...user,
      position: index + 1,
      isCurrentUser: user.id === req.user.id
    }));
  
  res.json({
    success: true,
    ranking
  });
});

app.get('/api/ranking/territories', authenticateToken, (req, res) => {
  const ranking = demoUsers
    .sort((a, b) => b.territories_count - a.territories_count)
    .map((user, index) => ({
      ...user,
      position: index + 1,
      isCurrentUser: user.id === req.user.id
    }));
  
  res.json({
    success: true,
    ranking
  });
});

app.get('/api/ranking/weekly', authenticateToken, (req, res) => {
  // Simular ranking semanal
  const weeklyData = demoUsers.map(user => ({
    ...user,
    totalExperience: Math.floor(user.experience_points * 0.1),
    runsCount: Math.floor(Math.random() * 5) + 1,
    totalCoins: Math.floor(user.coins * 0.2)
  }));
  
  const ranking = weeklyData
    .sort((a, b) => b.totalExperience - a.totalExperience)
    .map((user, index) => ({
      ...user,
      position: index + 1,
      isCurrentUser: user.id === req.user.id
    }));
  
  res.json({
    success: true,
    ranking
  });
});

// Rota de health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    mode: 'demo'
  });
});

// Rota raiz
app.get('/', (req, res) => {
  res.json({
    message: 'App Corrida API - Modo Demonstração',
    version: '1.0.0',
    description: 'API para aplicativo de corrida gamificado (dados simulados)',
    endpoints: {
      auth: '/api/auth',
      runs: '/api/runs',
      territories: '/api/territories',
      ranking: '/api/ranking',
      health: '/health'
    },
    note: 'Esta é uma versão de demonstração com dados simulados em memória'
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

// Função para iniciar o servidor
function startServer() {
  const PORT = process.env.PORT || 3000;
  
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`
🚀 Servidor App Corrida (Demo) iniciado!
📍 Porta: ${PORT}
🌍 Ambiente: ${process.env.NODE_ENV || 'development'}
📊 Health Check: http://localhost:${PORT}/health
📚 API Docs: http://localhost:${PORT}/
🎮 Modo: Demonstração (dados simulados)
    `);
  });
}

// Iniciar aplicação
if (require.main === module) {
  startServer();
}

module.exports = app;

