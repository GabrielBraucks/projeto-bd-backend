const { Router } = require('express');
const musiciansController = require('./musicians.controller');
const { authMiddleware } = require('../../middlewares/auth.middleware');
const { requireRole } = require('../../middlewares/role.middleware');
const { validate } = require('../../middlewares/validation.middleware');
const { idParamsSchema, statusSchema } = require('../../utils/commonSchemas');
const {
  listMusiciansQuerySchema,
  createMusicianSchema,
  updateMusicianSchema,
  addMusicianInstrumentSchema,
  musicianInstrumentParamsSchema,
} = require('./musicians.validation');

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listMusiciansQuerySchema }), musiciansController.list);
router.get('/:id', validate({ params: idParamsSchema }), musiciansController.getById);

router.post(
  '/',
  requireRole('ADMIN'),
  validate(createMusicianSchema),
  musiciansController.create
);
router.put(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: updateMusicianSchema }),
  musiciansController.update
);
router.patch(
  '/:id/status',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: statusSchema }),
  musiciansController.updateStatus
);
router.delete(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema }),
  musiciansController.remove
);

router.get(
  '/:id/instruments',
  validate({ params: idParamsSchema }),
  musiciansController.listInstruments
);
router.post(
  '/:id/instruments',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: addMusicianInstrumentSchema }),
  musiciansController.addInstrument
);
router.delete(
  '/:id/instruments/:instrumentId',
  requireRole('ADMIN'),
  validate({ params: musicianInstrumentParamsSchema }),
  musiciansController.removeInstrument
);

module.exports = router;
