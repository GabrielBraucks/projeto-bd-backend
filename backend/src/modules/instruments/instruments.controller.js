const instrumentsService = require('./instruments.service');
const { asyncHandler } = require('../../utils/asyncHandler');
const { sendSuccess, sendPaginated } = require('../../utils/response');

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await instrumentsService.listInstruments(req.query);
  return sendPaginated(res, items, meta);
});

const getById = asyncHandler(async (req, res) => {
  const instrument = await instrumentsService.getInstrumentById(req.params.id);
  return sendSuccess(res, instrument);
});

const create = asyncHandler(async (req, res) => {
  const instrument = await instrumentsService.createInstrument(req.body);
  return sendSuccess(res, instrument, 201);
});

const update = asyncHandler(async (req, res) => {
  const instrument = await instrumentsService.updateInstrument(req.params.id, req.body);
  return sendSuccess(res, instrument);
});

const updateStatus = asyncHandler(async (req, res) => {
  const instrument = await instrumentsService.updateInstrumentStatus(
    req.params.id,
    req.body.status
  );
  return sendSuccess(res, instrument);
});

const remove = asyncHandler(async (req, res) => {
  await instrumentsService.deleteInstrument(req.params.id);
  return res.status(204).send();
});

module.exports = {
  list,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
