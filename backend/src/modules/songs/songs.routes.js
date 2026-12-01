const { Router } = require('express');
const songsController = require('./songs.controller');
const linksRoutes = require('../links/links.routes');
const attachmentsRoutes = require('../attachments/attachments.routes');
const { authMiddleware } = require('../../middlewares/auth.middleware');
const { requireRole } = require('../../middlewares/role.middleware');
const { validate } = require('../../middlewares/validation.middleware');
const { idParamsSchema, statusSchema } = require('../../utils/commonSchemas');
const {
  listSongsQuerySchema,
  createSongSchema,
  updateSongSchema,
} = require('./songs.validation');

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listSongsQuerySchema }), songsController.list);
router.get('/:id', validate({ params: idParamsSchema }), songsController.getById);

router.post(
  '/',
  requireRole('ADMIN'),
  validate(createSongSchema),
  songsController.create
);
router.put(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: updateSongSchema }),
  songsController.update
);
router.patch(
  '/:id/status',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: statusSchema }),
  songsController.updateStatus
);
router.delete(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema }),
  songsController.remove
);

router.use('/:id/links', linksRoutes);
router.use('/:id/attachments', attachmentsRoutes);

module.exports = router;
