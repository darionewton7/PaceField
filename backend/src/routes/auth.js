const express = require('express');
const { User } = require('../models');
const { authenticateToken } = require('../middleware/auth_simple');

const router = express.Router();

// Login/Registro via Firebase
router.post('/login', authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    
    res.json({
      success: true,
      message: 'Login realizado com sucesso',
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        photoUrl: user.photo_url,
        level: user.level,
        experiencePoints: user.experience_points,
        totalDistance: user.total_distance,
        totalTime: user.total_time,
        totalCalories: user.total_calories,
        territoriesCount: user.territories_count,
        coins: user.coins,
      }
    });
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Obter perfil do usuário
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    
    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        photoUrl: user.photo_url,
        level: user.level,
        experiencePoints: user.experience_points,
        totalDistance: user.total_distance,
        totalTime: user.total_time,
        totalCalories: user.total_calories,
        territoriesCount: user.territories_count,
        coins: user.coins,
        lastActive: user.last_active,
        createdAt: user.created_at,
      }
    });
  } catch (error) {
    console.error('Erro ao obter perfil:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Atualizar perfil do usuário
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { displayName } = req.body;
    const user = req.user;

    if (displayName) {
      await user.update({ display_name: displayName });
    }

    res.json({
      success: true,
      message: 'Perfil atualizado com sucesso',
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        photoUrl: user.photo_url,
        level: user.level,
        experiencePoints: user.experience_points,
        totalDistance: user.total_distance,
        totalTime: user.total_time,
        totalCalories: user.total_calories,
        territoriesCount: user.territories_count,
        coins: user.coins,
      }
    });
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;

