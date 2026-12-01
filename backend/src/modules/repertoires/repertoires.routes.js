const { Router } = require('express');
const repertoiresController = require('./repertoires.controller');
const { authMiddleware } = require('../../middlewares/auth.middleware');
const { requireRole } = require('../../middlewares/role.middleware');
const { validate } = require('../../middlewares/validation.middleware');
const { idParamsSchema, statusSchema } = require('../../utils/commonSchemas');
const {
  listRepertoiresQuerySchema,
  createRepertoireSchema,
  updateRepertoireSchema,
  repertoireSongParamsSchema,
  addRepertoireSongSchema,
  updateRepertoireSongSchema,
  reorderRepertoireSongsSchema,
  repertoireMusicianParamsSchema,
  addRepertoireMusicianSchema,
  updateRepertoireMusicianSchema,
} = require('./repertoires.validation');

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listRepertoiresQuerySchema }), repertoiresController.list);
router.get('/:id', validate({ params: idParamsSchema }), repertoiresController.getById);

router.post(
  '/',
  requireRole('ADMIN'),
  validate(createRepertoireSchema),
  repertoiresController.create
);
router.put(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: updateRepertoireSchema }),
  repertoiresController.update
);
router.patch(
  '/:id/status',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: statusSchema }),
  repertoiresController.updateStatus
);
router.delete(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema }),
  repertoiresController.remove
);

// Músicas do repertório
router.get('/:id/songs', validate({ params: idParamsSchema }), repertoiresController.listSongs);
router.post(
  '/:id/songs',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: addRepertoireSongSchema }),
  repertoiresController.addSong
);
router.patch(
  '/:id/songs/order',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: reorderRepertoireSongsSchema }),
  repertoiresController.reorderSongs
);
router.put(
  '/:id/songs/:songId',
  requireRole('ADMIN'),
  validate({ params: repertoireSongParamsSchema, body: updateRepertoireSongSchema }),
  repertoiresController.updateSong
);
router.delete(
  '/:id/songs/:songId',
  requireRole('ADMIN'),
  validate({ params: repertoireSongParamsSchema }),
  repertoiresController.removeSong
);

// Escala de músicos do repertório
router.get(
  '/:id/musicians',
  validate({ params: idParamsSchema }),
  repertoiresController.listMusicians
);
router.post(
  '/:id/musicians',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: addRepertoireMusicianSchema }),
  repertoiresController.addMusician
);
router.put(
  '/:id/musicians/:musicianId',
  requireRole('ADMIN'),
  validate({ params: repertoireMusicianParamsSchema, body: updateRepertoireMusicianSchema }),
  repertoiresController.updateMusician
);
router.delete(
  '/:id/musicians/:musicianId',
  requireRole('ADMIN'),
  validate({ params: repertoireMusicianParamsSchema }),
  repertoiresController.removeMusician
);

module.exports = router;
