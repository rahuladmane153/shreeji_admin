module.exports = (sequelize, Sequelize) => sequelize.define(
  'device_gallery_images',
  {
    id: { type: Sequelize.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    customer_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
    device_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
    original_name: { type: Sequelize.STRING(255), allowNull: false },
    mime_type: { type: Sequelize.STRING(100), allowNull: false },
    file_size: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
    sha256: { type: Sequelize.STRING(64), allowNull: false },
    image_data: { type: Sequelize.BLOB('long'), allowNull: false },
  },
  {
    tableName: 'device_gallery_images',
    timestamps: true,
    underscored: true,
    indexes: [{ fields: ['customer_id', 'device_id'] }, { fields: ['created_at'] }],
  }
);