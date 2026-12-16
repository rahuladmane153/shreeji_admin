const { DRIVER_DOC_TYPES, VERIFICATION_STATUS } = require('../../../config/constant.config');

module.exports = (sequelize, Sequelize) => {
  const DriverDocument = sequelize.define(
    'driver_documents',
    {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      uuid: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, allowNull: false, unique: true },
      // The driver (customer) the document belongs to
      customer_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      doc_type: { type: Sequelize.ENUM(...DRIVER_DOC_TYPES), allowNull: false },
      // Path relative to UPLOAD_DIR
      file_path: { type: Sequelize.STRING(500), allowNull: false },
      original_name: { type: Sequelize.STRING(255), allowNull: true },
      mime_type: { type: Sequelize.STRING(100), allowNull: false },
      file_size: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      sha256: { type: Sequelize.STRING(64), allowNull: true },
      doc_number: { type: Sequelize.STRING(60), allowNull: true },
      expires_on: { type: Sequelize.DATEONLY, allowNull: true },
      status: {
        type: Sequelize.ENUM(...VERIFICATION_STATUS),
        allowNull: false,
        defaultValue: 'pending',
      },
      review_remarks: { type: Sequelize.STRING(255), allowNull: true },
      reviewed_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      reviewed_at: { type: Sequelize.DATE, allowNull: true },
    },
    {
      tableName: 'driver_documents',
      timestamps: true,
      underscored: true,
      indexes: [{ fields: ['customer_id'] }, { fields: ['doc_type'] }],
    }
  );

  return DriverDocument;
};
