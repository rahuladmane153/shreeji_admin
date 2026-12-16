const { VEHICLE_TYPES, VERIFICATION_STATUS } = require('../../../config/constant.config');

module.exports = (sequelize, Sequelize) => {
  const Vehicle = sequelize.define(
    'vehicles',
    {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      uuid: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, allowNull: false, unique: true },
      // The driver (customer) who owns/operates the vehicle
      customer_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      registration_number: { type: Sequelize.STRING(20), allowNull: false },
      make: { type: Sequelize.STRING(50), allowNull: true },
      model: { type: Sequelize.STRING(50), allowNull: true },
      year: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true },
      color: { type: Sequelize.STRING(30), allowNull: true },
      vehicle_type: { type: Sequelize.ENUM(...VEHICLE_TYPES), allowNull: false, defaultValue: 'car' },
      notes: { type: Sequelize.STRING(255), allowNull: true },
      verification_status: {
        type: Sequelize.ENUM(...VERIFICATION_STATUS),
        allowNull: false,
        defaultValue: 'pending',
      },
    },
    {
      tableName: 'vehicles',
      timestamps: true,
      underscored: true,
      indexes: [{ fields: ['customer_id'] }, { fields: ['registration_number'] }],
    }
  );

  return Vehicle;
};
