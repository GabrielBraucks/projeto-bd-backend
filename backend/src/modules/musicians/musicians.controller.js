const musiciansService = require('./musicians.service');
const { asyncHandler } = require('../../utils/asyncHandler');
const { sendSuccess, sendPaginated } = require('../../utils/response');

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await musiciansService.listMusicians(req.query);
  return sendPaginated(res, items, meta);
});

const getById = asyncHandler(async (req, res) => {
  const musician = await musiciansService.getMusicianById(req.params.id);
  return sendSuccess(res, musician);
});

const create = asyncHandler(async (req, res) => {
  const musician = await musiciansService.createMusician(req.body);
  return sendSuccess(res, musician, 201);
});

const update = asyncHandler(async (req, res) => {
  const musician = await musiciansService.updateMusician(req.params.id, req.body);
  return sendSuccess(res, musician);
});

const updateStatus = asyncHandler(async (req, res) => {
  const musician = await musiciansService.updateMusicianStatus(req.params.id, req.body.status);
  return sendSuccess(res, musician);
});

const remove = asyncHandler(async (req, res) => {
  await musiciansService.deleteMusician(req.params.id);
  return res.status(204).send();
});

const listInstruments = asyncHandler(async (req, res) => {
  const instruments = await musiciansService.listMusicianInstruments(req.params.id);
  return sendSuccess(res, instruments);
});

const addInstrument = asyncHandler(async (req, res) => {
  const instruments = await musiciansService.addMusicianInstrument(
    req.params.id,
    req.body.instrumentoId
  );
  return sendSuccess(res, instruments, 201);
});

const removeInstrument = asyncHandler(async (req, res) => {
  await musiciansService.removeMusicianInstrument(req.params.id, req.params.instrumentId);
  return res.status(204).send();
});

module.exports = {
  list,
  getById,
  create,
  update,
  updateStatus,
  remove,
  listInstruments,
  addInstrument,
  removeInstrument,
};
