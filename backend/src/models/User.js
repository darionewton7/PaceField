const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  firebase_uid: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    },
  },
  display_name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  photo_url: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  level: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
  },
  experience_points: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  total_distance: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  total_time: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  total_calories: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  territories_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  coins: {
    type: DataTypes.INTEGER,
    defaultValue: 100,
  },
  last_active: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'users',
  indexes: [
    {
      fields: ['firebase_uid'],
    },
    {
      fields: ['email'],
    },
    {
      fields: ['level'],
    },
    {
      fields: ['experience_points'],
    },
  ],
});

module.exports = User;

