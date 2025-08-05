const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Territory = sequelize.define('Territory', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true,
  },
  geometry: {
    type: DataTypes.GEOMETRY('POLYGON'),
    allowNull: false,
  },
  center_point: {
    type: DataTypes.GEOMETRY('POINT'),
    allowNull: false,
  },
  owner_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  defense_level: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0,
      max: 100,
    },
  },
  last_activity: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  conquest_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  total_distance_run: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  coins_generated: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  region: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'territories',
  indexes: [
    {
      fields: ['owner_id'],
    },
    {
      fields: ['defense_level'],
    },
    {
      fields: ['last_activity'],
    },
    {
      fields: ['region'],
    },
    {
      type: 'GIST',
      fields: ['geometry'],
    },
    {
      type: 'GIST',
      fields: ['center_point'],
    },
  ],
});

module.exports = Territory;

