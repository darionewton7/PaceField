const express = require('express');
const { User, Territory, Run, Battle } = require('../models');
const { authenticateToken } = require('../middleware/auth_simple');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

const router = express.Router();

// Ranking global por experiência
router.get('/global', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const users = await User.findAndCountAll({
      order: [
        ['experience_points', 'DESC'],
        ['level', 'DESC'],
        ['territories_count', 'DESC']
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: [
        'id', 'display_name', 'photo_url', 'level', 
        'experience_points', 'total_distance', 'territories_count'
      ]
    });

    // Encontrar posição do usuário atual
    const userPosition = await User.count({
      where: {
        [Op.or]: [
          { experience_points: { [Op.gt]: req.user.experience_points } },
          {
            experience_points: req.user.experience_points,
            level: { [Op.gt]: req.user.level }
          },
          {
            experience_points: req.user.experience_points,
            level: req.user.level,
            territories_count: { [Op.gt]: req.user.territories_count }
          }
        ]
      }
    }) + 1;

    res.json({
      success: true,
      ranking: users.rows.map((user, index) => ({
        position: offset + index + 1,
        id: user.id,
        displayName: user.display_name,
        photoUrl: user.photo_url,
        level: user.level,
        experiencePoints: user.experience_points,
        totalDistance: user.total_distance,
        territoriesCount: user.territories_count,
        isCurrentUser: user.id === req.user.id
      })),
      userPosition,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(users.count / limit),
        totalUsers: users.count,
        hasNext: offset + users.rows.length < users.count,
        hasPrev: page > 1,
      }
    });

  } catch (error) {
    console.error('Erro ao obter ranking global:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Ranking por distância total
router.get('/distance', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const users = await User.findAndCountAll({
      order: [
        ['total_distance', 'DESC'],
        ['total_time', 'ASC']
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: [
        'id', 'display_name', 'photo_url', 'level', 
        'total_distance', 'total_time', 'total_calories'
      ]
    });

    const userPosition = await User.count({
      where: {
        total_distance: { [Op.gt]: req.user.total_distance }
      }
    }) + 1;

    res.json({
      success: true,
      ranking: users.rows.map((user, index) => ({
        position: offset + index + 1,
        id: user.id,
        displayName: user.display_name,
        photoUrl: user.photo_url,
        level: user.level,
        totalDistance: user.total_distance,
        totalTime: user.total_time,
        totalCalories: user.total_calories,
        averageSpeed: user.total_time > 0 ? (user.total_distance / (user.total_time / 3600)).toFixed(2) : 0,
        isCurrentUser: user.id === req.user.id
      })),
      userPosition,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(users.count / limit),
        totalUsers: users.count,
        hasNext: offset + users.rows.length < users.count,
        hasPrev: page > 1,
      }
    });

  } catch (error) {
    console.error('Erro ao obter ranking por distância:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Ranking por territórios conquistados
router.get('/territories', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const users = await User.findAndCountAll({
      order: [
        ['territories_count', 'DESC'],
        ['experience_points', 'DESC']
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: [
        'id', 'display_name', 'photo_url', 'level', 
        'territories_count', 'experience_points'
      ]
    });

    const userPosition = await User.count({
      where: {
        territories_count: { [Op.gt]: req.user.territories_count }
      }
    }) + 1;

    res.json({
      success: true,
      ranking: users.rows.map((user, index) => ({
        position: offset + index + 1,
        id: user.id,
        displayName: user.display_name,
        photoUrl: user.photo_url,
        level: user.level,
        territoriesCount: user.territories_count,
        experiencePoints: user.experience_points,
        isCurrentUser: user.id === req.user.id
      })),
      userPosition,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(users.count / limit),
        totalUsers: users.count,
        hasNext: offset + users.rows.length < users.count,
        hasPrev: page > 1,
      }
    });

  } catch (error) {
    console.error('Erro ao obter ranking por territórios:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Ranking semanal (baseado em atividade da última semana)
router.get('/weekly', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Buscar estatísticas da semana para cada usuário
    const weeklyStats = await Run.findAll({
      where: {
        start_time: { [Op.gte]: oneWeekAgo }
      },
      attributes: [
        'user_id',
        [sequelize.fn('COUNT', '*'), 'runs_count'],
        [sequelize.fn('SUM', sequelize.col('distance')), 'total_distance'],
        [sequelize.fn('SUM', sequelize.col('experience_gained')), 'total_experience'],
        [sequelize.fn('SUM', sequelize.col('coins_earned')), 'total_coins']
      ],
      group: ['user_id'],
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'display_name', 'photo_url', 'level']
      }],
      order: [
        [sequelize.fn('SUM', sequelize.col('experience_gained')), 'DESC'],
        [sequelize.fn('SUM', sequelize.col('distance')), 'DESC']
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      raw: false
    });

    // Encontrar posição do usuário atual
    const userWeeklyStats = await Run.findOne({
      where: {
        user_id: req.user.id,
        start_time: { [Op.gte]: oneWeekAgo }
      },
      attributes: [
        [sequelize.fn('SUM', sequelize.col('experience_gained')), 'total_experience']
      ],
      raw: true
    });

    const userExperience = userWeeklyStats?.total_experience || 0;
    
    const userPosition = await Run.count({
      where: {
        start_time: { [Op.gte]: oneWeekAgo }
      },
      attributes: ['user_id'],
      group: ['user_id'],
      having: sequelize.where(
        sequelize.fn('SUM', sequelize.col('experience_gained')),
        Op.gt,
        userExperience
      )
    }) + 1;

    res.json({
      success: true,
      ranking: weeklyStats.map((stat, index) => ({
        position: offset + index + 1,
        id: stat.user.id,
        displayName: stat.user.display_name,
        photoUrl: stat.user.photo_url,
        level: stat.user.level,
        runsCount: parseInt(stat.dataValues.runs_count),
        totalDistance: parseFloat(stat.dataValues.total_distance || 0),
        totalExperience: parseInt(stat.dataValues.total_experience || 0),
        totalCoins: parseInt(stat.dataValues.total_coins || 0),
        isCurrentUser: stat.user.id === req.user.id
      })),
      userPosition,
      weekPeriod: {
        startDate: oneWeekAgo,
        endDate: new Date()
      }
    });

  } catch (error) {
    console.error('Erro ao obter ranking semanal:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Ranking de batalhas (vitórias)
router.get('/battles', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    // Contar vitórias por usuário
    const battleStats = await Battle.findAll({
      where: { result: 'victory' },
      attributes: [
        'attacker_id',
        [sequelize.fn('COUNT', '*'), 'victories'],
        [sequelize.fn('SUM', sequelize.col('experience_gained')), 'battle_experience']
      ],
      group: ['attacker_id'],
      include: [{
        model: User,
        as: 'attacker',
        attributes: ['id', 'display_name', 'photo_url', 'level']
      }],
      order: [
        [sequelize.fn('COUNT', '*'), 'DESC'],
        [sequelize.fn('SUM', sequelize.col('experience_gained')), 'DESC']
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      raw: false
    });

    // Posição do usuário atual
    const userVictories = await Battle.count({
      where: {
        attacker_id: req.user.id,
        result: 'victory'
      }
    });

    const userPosition = await Battle.count({
      where: { result: 'victory' },
      attributes: ['attacker_id'],
      group: ['attacker_id'],
      having: sequelize.where(
        sequelize.fn('COUNT', '*'),
        Op.gt,
        userVictories
      )
    }) + 1;

    res.json({
      success: true,
      ranking: battleStats.map((stat, index) => ({
        position: offset + index + 1,
        id: stat.attacker.id,
        displayName: stat.attacker.display_name,
        photoUrl: stat.attacker.photo_url,
        level: stat.attacker.level,
        victories: parseInt(stat.dataValues.victories),
        battleExperience: parseInt(stat.dataValues.battle_experience || 0),
        isCurrentUser: stat.attacker.id === req.user.id
      })),
      userPosition,
      userVictories
    });

  } catch (error) {
    console.error('Erro ao obter ranking de batalhas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Ranking local (por região/proximidade)
router.get('/local', authenticateToken, async (req, res) => {
  try {
    const { latitude, longitude, radius = 10, page = 1, limit = 50 } = req.query;
    
    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Latitude e longitude são obrigatórias para ranking local' });
    }

    const offset = (page - 1) * limit;
    const point = `POINT(${longitude} ${latitude})`;

    // Buscar usuários que têm territórios próximos
    const localUsers = await Territory.findAll({
      where: sequelize.where(
        sequelize.fn('ST_DWithin', 
          sequelize.col('center_point'), 
          sequelize.literal(`'${point}'::geography`),
          parseFloat(radius) * 1000
        ),
        true
      ),
      attributes: [
        'owner_id',
        [sequelize.fn('COUNT', '*'), 'local_territories'],
        [sequelize.fn('AVG', sequelize.col('defense_level')), 'avg_defense']
      ],
      group: ['owner_id'],
      include: [{
        model: User,
        as: 'owner',
        attributes: ['id', 'display_name', 'photo_url', 'level', 'experience_points', 'territories_count']
      }],
      order: [
        [sequelize.fn('COUNT', '*'), 'DESC'],
        [sequelize.fn('AVG', sequelize.col('defense_level')), 'DESC']
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      raw: false
    });

    res.json({
      success: true,
      ranking: localUsers.map((user, index) => ({
        position: offset + index + 1,
        id: user.owner.id,
        displayName: user.owner.display_name,
        photoUrl: user.owner.photo_url,
        level: user.owner.level,
        experiencePoints: user.owner.experience_points,
        totalTerritories: user.owner.territories_count,
        localTerritories: parseInt(user.dataValues.local_territories),
        averageDefense: parseFloat(user.dataValues.avg_defense || 0).toFixed(1),
        isCurrentUser: user.owner.id === req.user.id
      })),
      location: {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        radius: parseFloat(radius)
      }
    });

  } catch (error) {
    console.error('Erro ao obter ranking local:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;

