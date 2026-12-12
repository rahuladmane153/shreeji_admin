const db = require('../../../../common/database/db_connectivity/device_service');
const { AppError } = require('../../../../common/_helpers/response');

async function getDeviceGalleryImage(deviceId, imageId) {
  const device = await db.devices.findByPk(deviceId);
  if (!device) throw new AppError(404, 'Device not found');
  const image = await db.device_gallery_images.findOne({ where: { id: imageId, device_id: device.id } });
  if (!image) throw new AppError(404, 'Gallery image not found');
  return image;
}

module.exports = { getDeviceGalleryImage };