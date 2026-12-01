const attachmentsService = require('./attachments.service');
const { asyncHandler } = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/response');

const list = asyncHandler(async (req, res) => {
  const attachments = await attachmentsService.listAttachmentsBySong(req.params.id);
  return sendSuccess(res, attachments);
});

const getById = asyncHandler(async (req, res) => {
  const attachment = await attachmentsService.getAttachmentById(
    req.params.id,
    req.params.attachmentId
  );
  return sendSuccess(res, attachment);
});

const create = asyncHandler(async (req, res) => {
  const attachment = await attachmentsService.createAttachment(req.params.id, req.body);
  return sendSuccess(res, attachment, 201);
});

const update = asyncHandler(async (req, res) => {
  const attachment = await attachmentsService.updateAttachment(
    req.params.id,
    req.params.attachmentId,
    req.body
  );
  return sendSuccess(res, attachment);
});

const remove = asyncHandler(async (req, res) => {
  await attachmentsService.deleteAttachment(req.params.id, req.params.attachmentId);
  return res.status(204).send();
});

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
