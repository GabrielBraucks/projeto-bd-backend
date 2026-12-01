const { Router } = require('express');
const linksController = require('./links.controller');
const { authMiddleware } = require('../../middlewares/auth.middleware');
const { requireRole } = require('../../middlewares/role.middleware');
const { validate } = require('../../middlewares/validation.middleware');
const { idParamsSchema } = require('../../utils/commonSchemas');
const { songLinkParamsSchema, upsertLinkSchema } = require('./links.validation');

const router = Router({ mergeParams: true });

router.use(authMiddleware);

router.get('/', validate({ params: idParamsSchema }), linksController.list);
router.post(
  '/',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: upsertLinkSchema }),
  linksController.create
);
router.put(
  '/:linkId',
  requireRole('ADMIN'),
  validate({ params: songLinkParamsSchema, body: upsertLinkSchema }),
  linksController.update
);
router.delete(
  '/:linkId',
  requireRole('ADMIN'),
  validate({ params: songLinkParamsSchema }),
  linksController.remove
);

module.exports = router;
