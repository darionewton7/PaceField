const express = require('express');
const { Territory, User, Battle } = require('../models');
const { authenticateToken } = require('../middleware/auth_simple');
const TerritoryService = require('../services/territoryService');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

const router = express.Router();

// Inicializar territórios para uma região
router.post('/initialize', authenticateToken, async (req, res) => {
  try {
    const { regionName, bbox, cellSide = 0.5 } = req.body;

    if (!regionName || !bbox || bbox.length !== 4) {
      return res.status(400).json({ 
        error: 'Nome da região e bbox [minLng, minLat, maxLng, maxLat] são obrigatórios' 
      });
    }

    const territoriesCount = await TerritoryService.initializeRegion(regionName, bbox, cellSide);

    res.json({
      success: true,
      message: `Região ${regionName} inicializada com sucesso`,
      territoriesCreated: territoriesCount
    });

  } catch (error) {
    console.error('Erro ao inicializar territórios:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Obter territórios próximos
router.get('/nearby', authenticateToken, async (req, res) => {
  try {
    const { latitude, longitude, radius = 5 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Latitude e longitude são obrigatórias' });
    }

    const territories = await TerritoryService.getNearbyTerritories(
      parseFloat(latitude), 
      parseFloat(longitude), 
      parseFloat(radius)
    );

    res.json({
      success: true,
      territories: territories.map(territory => ({
        id: territory.id,
        centerPoint: territory.center_point,
        geometry: territory.geometry,
        owner: territory.owner ? {
          id: territory.owner.id,
          displayName: territory.owner.display_name,
          level: territory.owner.level,
          photoUrl: territory.owner.photo_url
        } : null,
        defenseLevel: territory.defense_level,
        lastActivity: territory.last_activity,
        conquestCount: territory.conquest_count,
        region: territory.region
      }))
    });

  } catch (error) {
    console.error('Erro ao obter territórios próximos:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Obter territórios do usuário
router.get('/my-territories', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const territories = await Territory.findAndCountAll({
      where: { owner_id: req.user.id },
      order: [['defense_level', 'DESC'], ['last_activity', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: [
        'id', 'center_point', 'defense_level', 'last_activity', 
        'conquest_count', 'total_distance_run', 'region'
      ]
    });

    res.json({
      success: true,
      territories: territories.rows,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(territories.count / limit),
        totalTerritories: territories.count,
        hasNext: offset + territories.rows.length < territories.count,
        hasPrev: page > 1,
      }
    });

  } catch (error) {
    console.error('Erro ao obter territórios do usuário:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Obter detalhes de um território específico
router.get('/:territoryId', authenticateToken, async (req, res) => {
  try {
    const { territoryId } = req.params;

    const territory = await Territory.findByPk(territoryId, {
      include: [
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'display_name', 'level', 'photo_url']
        },
        {
          model: Battle,
          as: 'battles',
          limit: 10,
          order: [['battle_time', 'DESC']],
          include: [
            {
              model: User,
              as: 'attacker',
              attributes: ['id', 'display_name', 'level']
            },
            {
              model: User,
              as: 'defender',
              attributes: ['id', 'display_name', 'level']
            }
          ]
        }
      ]
    });

    if (!territory) {
      return res.status(404).json({ error: 'Território não encontrado' });
    }

    res.json({
      success: true,
      territory: {
        id: territory.id,
        centerPoint: territory.center_point,
        geometry: territory.geometry,
        owner: territory.owner ? {
          id: territory.owner.id,
          displayName: territory.owner.display_name,
          level: territory.owner.level,
          photoUrl: territory.owner.photo_url
        } : null,
        defenseLevel: territory.defense_level,
        lastActivity: territory.last_activity,
        conquestCount: territory.conquest_count,
        totalDistanceRun: territory.total_distance_run,
        coinsGenerated: territory.coins_generated,
        region: territory.region,
        recentBattles: territory.battles?.map(battle => ({
          id: battle.id,
          attacker: battle.attacker,
          defender: battle.defender,
          result: battle.result,
          attackStrength: battle.attack_strength,
          defenseStrength: battle.defense_strength,
          battleTime: battle.battle_time
        })) || []
      }
    });

  } catch (error) {
    console.error('Erro ao obter detalhes do território:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Obter estatísticas de territórios
router.get('/stats/overview', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Territórios do usuário
    const myTerritories = await Territory.count({ where: { owner_id: userId } });
    
    // Território com maior defesa
    const strongestTerritory = await Territory.findOne({
      where: { owner_id: userId },
      order: [['defense_level', 'DESC']],
      attributes: ['id', 'defense_level', 'region']
    });

    // Batalhas recentes
    const recentBattles = await Battle.count({
      where: {
        [Op.or]: [
          { attacker_id: userId },
          { defender_id: userId }
        ],
        battle_time: {
          [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Última semana
        }
      }
    });

    // Vitórias e derrotas
    const victories = await Battle.count({
      where: {
        attacker_id: userId,
        result: 'victory'
      }
    });

    const defeats = await Battle.count({
      where: {
        attacker_id: userId,
        result: 'defeat'
      }
    });

    // Territórios por região
    const territoriesByRegion = await Territory.findAll({
      where: { owner_id: userId },
      attributes: [
        'region',
        [sequelize.fn('COUNT', '*'), 'count']
      ],
      group: ['region'],
      raw: true
    });

    res.json({
      success: true,
      stats: {
        totalTerritories: myTerritories,
        strongestTerritory,
        recentBattles,
        victories,
        defeats,
        winRate: victories + defeats > 0 ? (victories / (victories + defeats) * 100).toFixed(1) : 0,
        territoriesByRegion
      }
    });

  } catch (error) {
    console.error('Erro ao obter estatísticas de territórios:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Buscar territórios por região
router.get('/region/:regionName', authenticateToken, async (req, res) => {
  try {
    const { regionName } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const territories = await Territory.findAndCountAll({
      where: { region: regionName },
      include: [{
        model: User,
        as: 'owner',
        attributes: ['id', 'display_name', 'level', 'photo_url']
      }],
      order: [['defense_level', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      region: regionName,
      territories: territories.rows.map(territory => ({
        id: territory.id,
        centerPoint: territory.center_point,
        geometry: territory.geometry,
        owner: territory.owner ? {
          id: territory.owner.id,
          displayName: territory.owner.display_name,
          level: territory.owner.level,
          photoUrl: territory.owner.photo_url
        } : null,
        defenseLevel: territory.defense_level,
        lastActivity: territory.last_activity,
        conquestCount: territory.conquest_count
      })),
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(territories.count / limit),
        totalTerritories: territories.count,
        hasNext: offset + territories.rows.length < territories.count,
        hasPrev: page > 1,
      }
    });

  } catch (error) {
    console.error('Erro ao buscar territórios por região:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;

