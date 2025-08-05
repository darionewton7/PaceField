const turf = require('turf');
const { Territory, User, Battle } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

class TerritoryService {
  // Gerar grade hexagonal para uma área
  static generateHexGrid(bbox, cellSide = 0.5) {
    try {
      const options = {
        units: 'kilometers'
      };
      
      const hexGrid = turf.hexGrid(bbox, cellSide, options);
      return hexGrid.features;
    } catch (error) {
      console.error('Erro ao gerar grade hexagonal:', error);
      return [];
    }
  }

  // Inicializar territórios para uma região
  static async initializeRegion(regionName, bbox, cellSide = 0.5) {
    try {
      const hexagons = this.generateHexGrid(bbox, cellSide);
      const territories = [];

      for (let i = 0; i < hexagons.length; i++) {
        const hex = hexagons[i];
        const centroid = turf.centroid(hex);
        
        const territoryId = `${regionName}_${i}`;
        
        // Converter coordenadas para formato PostGIS
        const geometryWKT = `POLYGON((${hex.geometry.coordinates[0].map(coord => `${coord[0]} ${coord[1]}`).join(', ')}))`;
        const centerWKT = `POINT(${centroid.geometry.coordinates[0]} ${centroid.geometry.coordinates[1]})`;

        territories.push({
          id: territoryId,
          geometry: geometryWKT,
          center_point: centerWKT,
          region: regionName,
        });
      }

      // Inserir territórios no banco
      await Territory.bulkCreate(territories, { ignoreDuplicates: true });
      
      return territories.length;
    } catch (error) {
      console.error('Erro ao inicializar região:', error);
      throw error;
    }
  }

  // Verificar quais territórios uma rota atravessa
  static async getTerritoriesInRoute(routeCoordinates) {
    try {
      // Converter coordenadas para LineString WKT
      const lineWKT = `LINESTRING(${routeCoordinates.map(coord => `${coord[0]} ${coord[1]}`).join(', ')})`;
      
      // Buscar territórios que intersectam com a rota
      const territories = await Territory.findAll({
        where: {
          geometry: {
            [Op.overlap]: lineWKT
          }
        },
        include: [{
          model: User,
          as: 'owner',
          attributes: ['id', 'display_name', 'level']
        }]
      });

      return territories;
    } catch (error) {
      console.error('Erro ao buscar territórios na rota:', error);
      return [];
    }
  }

  // Calcular força de ataque baseada na corrida
  static calculateAttackStrength(distance, duration, avgSpeed) {
    const baseStrength = distance * 10; // 10 pontos por km
    const speedBonus = avgSpeed > 10 ? (avgSpeed - 10) * 5 : 0; // Bônus por velocidade
    const durationPenalty = duration > 3600 ? (duration - 3600) / 60 * 0.1 : 0; // Penalidade por corridas muito longas
    
    return Math.max(baseStrength + speedBonus - durationPenalty, 1);
  }

  // Processar conquista/ataque de território
  static async processTerritoryCombat(userId, territoryId, runId, attackStrength) {
    try {
      const territory = await Territory.findByPk(territoryId, {
        include: [{
          model: User,
          as: 'owner',
          attributes: ['id', 'display_name']
        }]
      });

      if (!territory) {
        throw new Error('Território não encontrado');
      }

      let result;
      let experienceGained = 0;
      let coinsGained = 0;

      if (!territory.owner_id) {
        // Território neutro - conquista automática
        await territory.update({
          owner_id: userId,
          defense_level: Math.min(attackStrength, 100),
          last_activity: new Date(),
          conquest_count: territory.conquest_count + 1,
        });

        result = 'victory';
        experienceGained = 50;
        coinsGained = 25;

        // Atualizar contador de territórios do usuário
        await User.increment('territories_count', { where: { id: userId } });

      } else if (territory.owner_id === userId) {
        // Reforçar próprio território
        const newDefenseLevel = Math.min(territory.defense_level + attackStrength * 0.5, 100);
        await territory.update({
          defense_level: newDefenseLevel,
          last_activity: new Date(),
        });

        result = 'defended';
        experienceGained = 20;
        coinsGained = 10;

      } else {
        // Atacar território inimigo
        const defenseStrength = territory.defense_level;
        
        if (attackStrength > defenseStrength) {
          // Vitória do atacante
          await territory.update({
            owner_id: userId,
            defense_level: Math.min(attackStrength - defenseStrength, 100),
            last_activity: new Date(),
            conquest_count: territory.conquest_count + 1,
          });

          result = 'victory';
          experienceGained = 100;
          coinsGained = 50;

          // Atualizar contadores
          await User.increment('territories_count', { where: { id: userId } });
          await User.decrement('territories_count', { where: { id: territory.owner_id } });

        } else {
          // Defesa bem-sucedida
          await territory.update({
            defense_level: Math.max(defenseStrength - attackStrength * 0.3, 0),
            last_activity: new Date(),
          });

          result = 'defeat';
          experienceGained = 10;
          coinsGained = 5;
        }
      }

      // Registrar batalha
      const battle = await Battle.create({
        territory_id: territoryId,
        attacker_id: userId,
        defender_id: territory.owner_id,
        run_id: runId,
        attack_strength: attackStrength,
        defense_strength: territory.defense_level,
        result,
        experience_gained: experienceGained,
        coins_gained: coinsGained,
      });

      return {
        battle,
        result,
        experienceGained,
        coinsGained,
        territory: await Territory.findByPk(territoryId, {
          include: [{
            model: User,
            as: 'owner',
            attributes: ['id', 'display_name', 'level']
          }]
        })
      };

    } catch (error) {
      console.error('Erro no combate territorial:', error);
      throw error;
    }
  }

  // Decair defesa dos territórios ao longo do tempo
  static async decayTerritoryDefense() {
    try {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      await Territory.update(
        {
          defense_level: sequelize.literal('GREATEST(defense_level - 5, 0)')
        },
        {
          where: {
            last_activity: {
              [Op.lt]: oneDayAgo
            },
            defense_level: {
              [Op.gt]: 0
            }
          }
        }
      );

      console.log('Decaimento de defesa aplicado');
    } catch (error) {
      console.error('Erro no decaimento de defesa:', error);
    }
  }

  // Buscar territórios próximos a uma localização
  static async getNearbyTerritories(latitude, longitude, radiusKm = 5) {
    try {
      const point = `POINT(${longitude} ${latitude})`;
      
      const territories = await Territory.findAll({
        where: sequelize.where(
          sequelize.fn('ST_DWithin', 
            sequelize.col('center_point'), 
            sequelize.literal(`'${point}'::geography`),
            radiusKm * 1000
          ),
          true
        ),
        include: [{
          model: User,
          as: 'owner',
          attributes: ['id', 'display_name', 'level', 'photo_url']
        }],
        order: [
          [sequelize.fn('ST_Distance', 
            sequelize.col('center_point'), 
            sequelize.literal(`'${point}'::geography`)
          ), 'ASC']
        ],
        limit: 50
      });

      return territories;
    } catch (error) {
      console.error('Erro ao buscar territórios próximos:', error);
      return [];
    }
  }
}

module.exports = TerritoryService;

