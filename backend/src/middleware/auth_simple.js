const { User } = require('../models');

// Middleware de autenticação simplificado para demonstração
// Em produção, usar Firebase Admin SDK com credenciais reais
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Token de acesso requerido' });
    }

    // Para demonstração, vamos simular um usuário
    // Em produção, verificar o token do Firebase aqui
    let user = await User.findOne({ where: { email: 'demo@appcorrida.com' } });
    
    if (!user) {
      // Criar usuário de demonstração se não existir
      user = await User.create({
        firebase_uid: 'demo_user_123',
        email: 'demo@appcorrida.com',
        display_name: 'Usuário Demo',
        photo_url: null,
        level: 5,
        experience_points: 4500,
        total_distance: 25.5,
        total_time: 7200,
        total_calories: 1800,
        territories_count: 12,
        coins: 350,
      });
    } else {
      // Atualizar última atividade
      await user.update({ last_active: new Date() });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Erro na autenticação:', error);
    return res.status(403).json({ error: 'Token inválido' });
  }
};

module.exports = { authenticateToken };

