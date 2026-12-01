const linksService = require('./links.service');
const { asyncHandler } = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/response');

const list = asyncHandler(async (req, res) => {
  const links = await linksService.listLinksBySong(req.params.id);
  return sendSuccess(res, links);
});

const create = asyncHandler(async (req, res) => {
  const link = await linksService.createLink(req.params.id, req.body);
  return sendSuccess(res, link, 201);
});

const update = asyncHandler(async (req, res) => {
  const link = await linksService.updateLink(req.params.id, req.params.linkId, req.body);
  return sendSuccess(res, link);
});

const remove = asyncHandler(async (req, res) => {
  await linksService.deleteLink(req.params.id, req.params.linkId);
  return res.status(204).send();
});

module.exports = {
  list,
  create,
  update,
  remove,
};
