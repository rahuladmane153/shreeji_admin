const fs = require('fs/promises');
const db = require('../../../../common/database/db_connectivity/kyc_app_service');
const { AppError } = require('../../../../common/_helpers/response');
const { toRelativePath, sha256File } = require('../../../../common/_helpers/upload');

const Vehicle = db.vehicles;
const VehiclePhoto = db.vehicle_photos;
const DriverDocument = db.driver_documents;

const MAX_PHOTOS_PER_VEHICLE = 10;

function vehicleJson(v) {
  return {
    id: v.id,
    uuid: v.uuid,
    registration_number: v.registration_number,
    make: v.make,
    model: v.model,
    year: v.year,
    color: v.color,
    vehicle_type: v.vehicle_type,
    notes: v.notes,
    verification_status: v.verification_status,
    created_at: v.createdAt,
    photos: (v.photos || []).map(photoJson),
  };
}

function photoJson(p) {
  return {
    id: p.id,
    url: `/uploads/${p.file_path}`,
    original_name: p.original_name,
    mime_type: p.mime_type,
    file_size: p.file_size,
    uploaded_at: p.createdAt,
  };
}

function documentJson(d) {
  return {
    id: d.id,
    uuid: d.uuid,
    doc_type: d.doc_type,
    url: `/uploads/${d.file_path}`,
    original_name: d.original_name,
    mime_type: d.mime_type,
    file_size: d.file_size,
    doc_number: d.doc_number,
    expires_on: d.expires_on,
    status: d.status,
    review_remarks: d.review_remarks,
    uploaded_at: d.createdAt,
  };
}

/** Driver adds a vehicle with its basic info. */
async function addVehicle(customerId, body) {
  const vehicle = await Vehicle.create({
    customer_id: customerId,
    registration_number: body.registration_number.trim().toUpperCase(),
    make: body.make ?? null,
    model: body.model ?? null,
    year: body.year ?? null,
    color: body.color ?? null,
    vehicle_type: body.vehicle_type ?? 'car',
    notes: body.notes ?? null,
  });
  return vehicleJson(vehicle);
}

/** All of the driver's own vehicles, each with its photos. */
async function listVehicles(customerId) {
  const vehicles = await Vehicle.findAll({
    where: { customer_id: customerId },
    include: [{ model: VehiclePhoto, as: 'photos' }],
    order: [['created_at', 'DESC']],
  });
  return { items: vehicles.map(vehicleJson) };
}

async function getOwnedVehicle(customerId, vehicleId) {
  const vehicle = await Vehicle.findOne({ where: { id: vehicleId, customer_id: customerId } });
  if (!vehicle) throw new AppError(404, 'Vehicle not found');
  return vehicle;
}

/** Attaches uploaded photos (already on disk via multer) to a vehicle. */
async function addVehiclePhotos(customerId, vehicleId, files) {
  if (!files || !files.length) throw new AppError(400, 'No photos uploaded');
  const vehicle = await getOwnedVehicle(customerId, vehicleId);

  const existing = await VehiclePhoto.count({ where: { vehicle_id: vehicle.id } });
  if (existing + files.length > MAX_PHOTOS_PER_VEHICLE) {
    // Clean up the just-uploaded files we are rejecting
    await Promise.all(files.map((f) => fs.unlink(f.path).catch(() => {})));
    throw new AppError(400, `A vehicle can have at most ${MAX_PHOTOS_PER_VEHICLE} photos`);
  }

  const saved = [];
  for (const file of files) {
    // eslint-disable-next-line no-await-in-loop
    const sha256 = await sha256File(file.path).catch(() => null);
    // eslint-disable-next-line no-await-in-loop
    const photo = await VehiclePhoto.create({
      vehicle_id: vehicle.id,
      customer_id: customerId,
      file_path: toRelativePath(file.path),
      original_name: String(file.originalname || 'photo').slice(0, 255),
      mime_type: file.mimetype,
      file_size: file.size,
      sha256,
    });
    saved.push(photo);
  }
  return { saved: saved.length, photos: saved.map(photoJson) };
}

// ---- Driver documents (for driver verification) ----

async function listDriverDocuments(customerId) {
  const docs = await DriverDocument.findAll({
    where: { customer_id: customerId },
    order: [['created_at', 'DESC']],
  });
  return { items: docs.map(documentJson) };
}

/** Driver uploads a document for verification (file already on disk via multer). */
async function addDriverDocument(customerId, file, meta) {
  if (!file) throw new AppError(400, 'No file uploaded');
  const sha256 = await sha256File(file.path).catch(() => null);
  const doc = await DriverDocument.create({
    customer_id: customerId,
    doc_type: meta.doc_type,
    file_path: toRelativePath(file.path),
    original_name: String(file.originalname || 'document').slice(0, 255),
    mime_type: file.mimetype,
    file_size: file.size,
    sha256,
    doc_number: meta.doc_number || null,
    expires_on: meta.expires_on || null,
  });
  return documentJson(doc);
}

module.exports = {
  addVehicle,
  listVehicles,
  addVehiclePhotos,
  listDriverDocuments,
  addDriverDocument,
};
