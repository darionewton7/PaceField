const express = require('express');
const { Run, User, Territory, Battle } = require('../models');
const { authenticateToken } = require('../middleware/auth_simple');
const TerritoryService = require('../services/territoryService');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

const router = express.Router();

// Iniciar uma nova corrida
router.post('/start', authenticateToken, async (req, res) => {
  try {
    const { startLocation } = req.body;
    
    if (!startLocation || !startLocation.latitude || !startLocation.longitude) {
      return res.status(400).json({ error: 'Localização inicial é obrigatória' });
    }

    // Criar registro inicial da corrida
    const run = await Run.create({
      user_id: req.user.id,
      start_time: new Date(),
      end_time: new Date(), // Será atualizado quando a corrida terminar
      distance: 0,
      duration: 0,
      average_speed: 0,
      calories_burned: 0,
      route_coordinates: `LINESTRING(${startLocation.longitude} ${startLocation.latitude}, ${startLocation.longitude} ${startLocation.latitude})`,
      start_location: `POINT(${startLocation.longitude} ${startLocation.latitude})`,
      end_location: `POINT(${startLocation.longitude} ${startLocation.latitude})`,
    });

    res.json({
      success: true,
      message: 'Corrida iniciada com sucesso',
      runId: run.id,
      startTime: run.start_time,
    });
  } catch (error) {
    console.error('Erro ao iniciar corrida:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Finalizar corrida
router.post('/:runId/finish', authenticateToken, async (req, res) => {
  try {
    const { runId } = req.params;
    const { 
      endLocation, 
      routeCoordinates, 
      distance, 
      duration, 
      averageSpeed, 
      caloriesBurned 
    } = req.body;

    const run = await Run.findOne({
      where: { 
        id: runId, 
        user_id: req.user.id 
      }
    });

    if (!run) {
      return res.status(404).json({ error: 'Corrida não encontrada' });
    }

    // Converter coordenadas para LineString
    const routeWKT = `LINESTRING(${routeCoordinates.map(coord => `${coord.longitude} ${coord.latitude}`).join(', ')})`;
    const endLocationWKT = `POINT(${endLocation.longitude} ${endLocation.latitude})`;

    // Atualizar dados da corrida
    await run.update({
      end_time: new Date(),
      distance: distance,
      duration: duration,
      average_speed: averageSpeed,
      calories_burned: caloriesBurned,
      route_coordinates: routeWKT,
      end_location: endLocationWKT,
    });

    // Processar territórios atravessados
    const territories = await TerritoryService.getTerritoriesInRoute(
      routeCoordinates.map(coord => [coord.longitude, coord.latitude])
    );

    const battleResults = [];
    let totalExperience = 0;
    let totalCoins = 0;
    const conqueredTerritories = [];

    for (const territory of territories) {
      const attackStrength = TerritoryService.calculateAttackStrength(
        distance, duration, averageSpeed
      );

      const result = await TerritoryService.processTerritoryCombat(
        req.user.id,
        territory.id,
        run.id,
        attackStrength
      );

      battleResults.push(result);
      totalExperience += result.experienceGained;
      totalCoins += result.coinsGained;
      
      if (result.result === 'victory') {
        conqueredTerritories.push(territory.id);
      }
    }

    // Atualizar experiência e moedas do usuário
    const currentLevel = req.user.level;
    const newExperience = req.user.experience_points + totalExperience;
    const newLevel = Math.floor(newExperience / 1000) + 1; // 1000 XP por nível

    await req.user.update({
      experience_points: newExperience,
      level: Math.max(newLevel, currentLevel),
      total_distance: req.user.total_distance + distance,
      total_time: req.user.total_time + duration,
      total_calories: req.user.total_calories + caloriesBurned,
      coins: req.user.coins + totalCoins,
    });

    // Atualizar corrida com resultados
    await run.update({
      territories_conquered: conqueredTerritories,
      experience_gained: totalExperience,
      coins_earned: totalCoins,
    });

    res.json({
      success: true,
      message: 'Corrida finalizada com sucesso',
      run: {
        id: run.id,
        distance: run.distance,
        duration: run.duration,
        averageSpeed: run.average_speed,
        caloriesBurned: run.calories_burned,
        experienceGained: totalExperience,
        coinsEarned: totalCoins,
        territoriesConquered: conqueredTerritories.length,
        levelUp: newLevel > currentLevel,
        newLevel: newLevel,
      },
      battles: battleResults.map(result => ({
        territoryId: result.territory.id,
        result: result.result,
        experienceGained: result.experienceGained,
        coinsGained: result.coinsGained,
        previousOwner: result.territory.owner?.display_name,
      }))
    });

  } catch (error) {
    console.error('Erro ao finalizar corrida:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Obter histórico de corridas
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const runs = await Run.findAndCountAll({
      where: { user_id: req.user.id },
      order: [['start_time', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: [
        'id', 'start_time', 'end_time', 'distance', 'duration', 
        'average_speed', 'calories_burned', 'territories_conquered',
        'experience_gained', 'coins_earned'
      ]
    });

    res.json({
      success: true,
      runs: runs.rows,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(runs.count / limit),
        totalRuns: runs.count,
        hasNext: offset + runs.rows.length < runs.count,
        hasPrev: page > 1,
      }
    });

  } catch (error) {
    console.error('Erro ao obter histórico:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Obter detalhes de uma corrida específica
router.get('/:runId', authenticateToken, async (req, res) => {
  try {
    const { runId } = req.params;

    const run = await Run.findOne({
      where: { 
        id: runId, 
        user_id: req.user.id 
      },
      include: [{
        model: Battle,
        as: 'battles',
        include: [{
          model: Territory,
          as: 'territory'
        }]
      }]
    });

    if (!run) {
      return res.status(404).json({ error: 'Corrida não encontrada' });
    }

    res.json({
      success: true,
      run: {
        id: run.id,
        startTime: run.start_time,
        endTime: run.end_time,
        distance: run.distance,
        duration: run.duration,
        averageSpeed: run.average_speed,
        caloriesBurned: run.calories_burned,
        territoriesConquered: run.territories_conquered,
        experienceGained: run.experience_gained,
        coinsEarned: run.coins_earned,
        battles: run.battles?.map(battle => ({
          territoryId: battle.territory_id,
          result: battle.result,
          attackStrength: battle.attack_strength,
          defenseStrength: battle.defense_strength,
          experienceGained: battle.experience_gained,
          coinsGained: battle.coins_gained,
        })) || []
      }
    });

  } catch (error) {
    console.error('Erro ao obter detalhes da corrida:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Obter estatísticas gerais
router.get('/stats/summary', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Estatísticas básicas
    const totalRuns = await Run.count({ where: { user_id: userId } });
    
    const stats = await Run.findOne({
      where: { user_id: userId },
      attributes: [
        [sequelize.fn('SUM', sequelize.col('distance')), 'totalDistance'],
        [sequelize.fn('SUM', sequelize.col('duration')), 'totalDuration'],
        [sequelize.fn('SUM', sequelize.col('calories_burned')), 'totalCalories'],
        [sequelize.fn('AVG', sequelize.col('average_speed')), 'averageSpeed'],
        [sequelize.fn('MAX', sequelize.col('distance')), 'longestRun'],
        [sequelize.fn('MAX', sequelize.col('duration')), 'longestDuration'],
      ],
      raw: true
    });

    // Corridas por mês (últimos 6 meses)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyRuns = await Run.findAll({
      where: {
        user_id: userId,
        start_time: { [Op.gte]: sixMonthsAgo }
      },
      attributes: [
        [sequelize.fn('DATE_TRUNC', 'month', sequelize.col('start_time')), 'month'],
        [sequelize.fn('COUNT', '*'), 'count'],
        [sequelize.fn('SUM', sequelize.col('distance')), 'distance']
      ],
      group: [sequelize.fn('DATE_TRUNC', 'month', sequelize.col('start_time'))],
      order: [[sequelize.fn('DATE_TRUNC', 'month', sequelize.col('start_time')), 'ASC']],
      raw: true
    });

    res.json({
      success: true,
      stats: {
        totalRuns,
        totalDistance: parseFloat(stats?.totalDistance || 0),
        totalDuration: parseInt(stats?.totalDuration || 0),
        totalCalories: parseInt(stats?.totalCalories || 0),
        averageSpeed: parseFloat(stats?.averageSpeed || 0),
        longestRun: parseFloat(stats?.longestRun || 0),
        longestDuration: parseInt(stats?.longestDuration || 0),
        monthlyProgress: monthlyRuns
      }
    });

  } catch (error) {
    console.error('Erro ao obter estatísticas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;

