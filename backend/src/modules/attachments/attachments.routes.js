const { Router } = require('express');
const attachmentsController = require('./attachments.controller');
const { authMiddleware } = require('../../middlewares/auth.middleware');
const { requireRole } = require('../../middlewares/role.middleware');
const { validate } = require('../../middlewares/validation.middleware');
const { idParamsSchema } = require('../../utils/commonSchemas');
const {
  songAttachmentParamsSchema,
  upsertAttachmentSchema,
} = require('./attachments.validation');

const router = Router({ mergeParams: true });

router.use(authMiddleware);

router.get('/', validate({ params: idParamsSchema }), attachmentsController.list);
router.get(
  '/:attachmentId',
  validate({ params: songAttachmentParamsSchema }),
  attachmentsController.getById
);
router.post(
  '/',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: upsertAttachmentSchema }),
  attachmentsController.create
);
router.put(
  '/:attachmentId',
  requireRole('ADMIN'),
  validate({ params: songAttachmentParamsSchema, body: upsertAttachmentSchema }),
  attachmentsController.update
);
router.delete(
  '/:attachmentId',
  requireRole('ADMIN'),
  validate({ params: songAttachmentParamsSchema }),
  attachmentsController.remove
);

module.exports = router;
