const { success, asyncHandler } = require('../../../../common/_helpers/response');
const svc = require('../services/device.admin.service');
const galleryService = require('../services/gallery.service');

exports.list = asyncHandler(async (req, res) => success(res, await svc.listDevices(req.query)));
exports.stats = asyncHandler(async (req, res) => success(res, await svc.getStats()));
exports.get = asyncHandler(async (req, res) => success(res, await svc.getDevice(Number(req.params.id))));
exports.galleryImage = asyncHandler(async (req, res) => {
  const image = await galleryService.getDeviceGalleryImage(Number(req.params.id), Number(req.params.imageId));
  res.set('Content-Type', image.mime_type);
  res.set('Content-Length', String(image.file_size));
  res.set('Cache-Control', 'private, no-store');
  res.send(image.image_data);
});
exports.issueCommand = asyncHandler(async (req, res) =>
  success(res, await svc.issueCommand(Number(req.params.id), req.body, req.admin, req), 'Command queued')
);
exports.commandHistory = asyncHandler(async (req, res) =>
  success(res, await svc.commandHistory(Number(req.params.id)))
);
