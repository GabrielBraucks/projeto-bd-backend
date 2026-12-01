const repertoiresService = require('./repertoires.service');
const { asyncHandler } = require('../../utils/asyncHandler');
const { sendSuccess, sendPaginated } = require('../../utils/response');

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await repertoiresService.listRepertoires(req.query);
  return sendPaginated(res, items, meta);
});

const getById = asyncHandler(async (req, res) => {
  const repertoire = await repertoiresService.getRepertoireById(req.params.id);
  return sendSuccess(res, repertoire);
});

const create = asyncHandler(async (req, res) => {
  const repertoire = await repertoiresService.createRepertoire(req.body);
  return sendSuccess(res, repertoire, 201);
});

const update = asyncHandler(async (req, res) => {
  const repertoire = await repertoiresService.updateRepertoire(req.params.id, req.body);
  return sendSuccess(res, repertoire);
});

const updateStatus = asyncHandler(async (req, res) => {
  const repertoire = await repertoiresService.updateRepertoireStatus(
    req.params.id,
    req.body.status
  );
  return sendSuccess(res, repertoire);
});

const remove = asyncHandler(async (req, res) => {
  await repertoiresService.deleteRepertoire(req.params.id);
  return res.status(204).send();
});

const listSongs = asyncHandler(async (req, res) => {
  const songs = await repertoiresService.listRepertoireSongs(req.params.id);
  return sendSuccess(res, songs);
});

const addSong = asyncHandler(async (req, res) => {
  const song = await repertoiresService.addSongToRepertoire(req.params.id, req.body);
  return sendSuccess(res, song, 201);
});

const updateSong = asyncHandler(async (req, res) => {
  const song = await repertoiresService.updateSongInRepertoire(
    req.params.id,
    req.params.songId,
    req.body
  );
  return sendSuccess(res, song);
});

const removeSong = asyncHandler(async (req, res) => {
  await repertoiresService.removeSongFromRepertoire(req.params.id, req.params.songId);
  return res.status(204).send();
});

const reorderSongs = asyncHandler(async (req, res) => {
  const songs = await repertoiresService.reorderRepertoireSongs(
    req.params.id,
    req.body.musicas
  );
  return sendSuccess(res, songs);
});

const listMusicians = asyncHandler(async (req, res) => {
  const musicians = await repertoiresService.listRepertoireMusicians(req.params.id);
  return sendSuccess(res, musicians);
});

const addMusician = asyncHandler(async (req, res) => {
  const musician = await repertoiresService.addMusicianToRepertoire(req.params.id, req.body);
  return sendSuccess(res, musician, 201);
});

const updateMusician = asyncHandler(async (req, res) => {
  const musician = await repertoiresService.updateMusicianInRepertoire(
    req.params.id,
    req.params.musicianId,
    req.body
  );
  return sendSuccess(res, musician);
});

const removeMusician = asyncHandler(async (req, res) => {
  await repertoiresService.removeMusicianFromRepertoire(req.params.id, req.params.musicianId);
  return res.status(204).send();
});

module.exports = {
  list,
  getById,
  create,
  update,
  updateStatus,
  remove,
  listSongs,
  addSong,
  updateSong,
  removeSong,
  reorderSongs,
  listMusicians,
  addMusician,
  updateMusician,
  removeMusician,
};
