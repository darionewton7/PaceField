const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Run = sequelize.define('Run', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  start_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  end_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  distance: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  duration: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  average_speed: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  calories_burned: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  route_coordinates: {
    type: DataTypes.GEOMETRY('LINESTRING'),
    allowNull: false,
  },
  start_location: {
    type: DataTypes.GEOMETRY('POINT'),
    allowNull: false,
  },
  end_location: {
    type: DataTypes.GEOMETRY('POINT'),
    allowNull: false,
  },
  territories_conquered: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    defaultValue: [],
  },
  experience_gained: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  coins_earned: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
}, {
  tableName: 'runs',
  indexes: [
    {
      fields: ['user_id'],
    },
    {
      fields: ['start_time'],
    },
    {
      fields: ['distance'],
    },
    {
      type: 'GIST',
      fields: ['route_coordinates'],
    },
    {
      type: 'GIST',
      fields: ['start_location'],
    },
    {
      type: 'GIST',
      fields: ['end_location'],
    },
  ],
});

module.exports = Run;

