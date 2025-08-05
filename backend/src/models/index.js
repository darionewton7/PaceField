const User = require('./User');
const Run = require('./Run');
const Territory = require('./Territory');
const Battle = require('./Battle');

// Definindo associações
User.hasMany(Run, { foreignKey: 'user_id', as: 'runs' });
Run.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Territory, { foreignKey: 'owner_id', as: 'territories' });
Territory.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

User.hasMany(Battle, { foreignKey: 'attacker_id', as: 'attacks' });
User.hasMany(Battle, { foreignKey: 'defender_id', as: 'defenses' });
Battle.belongsTo(User, { foreignKey: 'attacker_id', as: 'attacker' });
Battle.belongsTo(User, { foreignKey: 'defender_id', as: 'defender' });

Territory.hasMany(Battle, { foreignKey: 'territory_id', as: 'battles' });
Battle.belongsTo(Territory, { foreignKey: 'territory_id', as: 'territory' });

Run.hasMany(Battle, { foreignKey: 'run_id', as: 'battles' });
Battle.belongsTo(Run, { foreignKey: 'run_id', as: 'run' });

module.exports = {
  User,
  Run,
  Territory,
  Battle,
};

