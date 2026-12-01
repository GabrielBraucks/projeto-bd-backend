const songsService = require('./songs.service');
const { asyncHandler } = require('../../utils/asyncHandler');
const { sendSuccess, sendPaginated } = require('../../utils/response');

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await songsService.listSongs(req.query);
  return sendPaginated(res, items, meta);
});

const getById = asyncHandler(async (req, res) => {
  const song = await songsService.getSongById(req.params.id);
  return sendSuccess(res, song);
});

const create = asyncHandler(async (req, res) => {
  const song = await songsService.createSong(req.body);
  return sendSuccess(res, song, 201);
});

const update = asyncHandler(async (req, res) => {
  const song = await songsService.updateSong(req.params.id, req.body);
  return sendSuccess(res, song);
});

const updateStatus = asyncHandler(async (req, res) => {
  const song = await songsService.updateSongStatus(req.params.id, req.body.status);
  return sendSuccess(res, song);
});

const remove = asyncHandler(async (req, res) => {
  await songsService.deleteSong(req.params.id);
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
