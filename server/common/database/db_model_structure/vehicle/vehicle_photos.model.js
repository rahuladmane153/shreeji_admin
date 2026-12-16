module.exports = (sequelize, Sequelize) => {
  const VehiclePhoto = sequelize.define(
    'vehicle_photos',
    {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      vehicle_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      customer_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      // Path relative to UPLOAD_DIR
      file_path: { type: Sequelize.STRING(500), allowNull: false },
      original_name: { type: Sequelize.STRING(255), allowNull: true },
      mime_type: { type: Sequelize.STRING(100), allowNull: false },
      file_size: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      sha256: { type: Sequelize.STRING(64), allowNull: true },
    },
    {
      tableName: 'vehicle_photos',
      timestamps: true,
      updatedAt: false,
      underscored: true,
      indexes: [{ fields: ['vehicle_id'] }, { fields: ['customer_id'] }],
    }
  );

  return VehiclePhoto;
};
