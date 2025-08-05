const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Battle = sequelize.define('Battle', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  territory_id: {
    type: DataTypes.STRING,
    allowNull: false,
    references: {
      model: 'territories',
      key: 'id',
    },
  },
  attacker_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  defender_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  run_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'runs',
      key: 'id',
    },
  },
  attack_strength: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  defense_strength: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  result: {
    type: DataTypes.ENUM('victory', 'defeat', 'defended'),
    allowNull: false,
  },
  experience_gained: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  coins_gained: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  battle_time: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'battles',
  indexes: [
    {
      fields: ['territory_id'],
    },
    {
      fields: ['attacker_id'],
    },
    {
      fields: ['defender_id'],
    },
    {
      fields: ['battle_time'],
    },
    {
      fields: ['result'],
    },
  ],
});

module.exports = Battle;

