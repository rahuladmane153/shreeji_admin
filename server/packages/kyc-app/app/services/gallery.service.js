const fs = require('fs/promises');
const crypto = require('crypto');
const db = require('../../../../common/database/db_connectivity/kyc_app_service');
const { AppError } = require('../../../../common/_helpers/response');
const { getCustomerDevice } = require('./device.service');

async function saveGalleryImages(customerId, deviceId, files) {
  const device = await getCustomerDevice(customerId, deviceId);
  const transaction = await db.sequelize.transaction();
  try {
    const rows = [];
    for (const file of files) {
      const bytes = await fs.readFile(file.path);
      rows.push({
        customer_id: customerId,
        device_id: device.id,
        original_name: String(file.originalname || 'photo').slice(0, 255),
        mime_type: file.mimetype,
        file_size: bytes.length,
        sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
        image_data: bytes,
      });
    }
    await db.device_gallery_images.destroy({ where: { device_id: device.id }, transaction });
    const saved = [];
    for (const row of rows) {
      saved.push(await db.device_gallery_images.create(row, { transaction }));
    }
    await transaction.commit();
    return {
      saved: saved.length,
      images: saved.map((image) => ({ id: image.id, original_name: image.original_name, mime_type: image.mime_type, file_size: image.file_size, uploaded_at: image.createdAt })),
    };
  } catch (error) {
    try {
      if (!transaction.finished) await transaction.rollback();
    } catch (rollbackError) {
      console.error('[kyc-app] Gallery transaction rollback failed:', rollbackError.code || rollbackError.message);
    }
    throw error;
  } finally {
    await Promise.all(files.map((file) => fs.unlink(file.path).catch(() => {})));
  }
}

async function getDeviceGalleryImage(deviceId, imageId) {
  const device = await db.devices.findByPk(deviceId);
  if (!device) throw new AppError(404, 'Device not found');
  const image = await db.device_gallery_images.findOne({ where: { id: imageId, device_id: device.id } });
  if (!image) throw new AppError(404, 'Gallery image not found');
  return image;
}

module.exports = { saveGalleryImages, getDeviceGalleryImage };