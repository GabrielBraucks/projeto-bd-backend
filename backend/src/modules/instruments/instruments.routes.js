const { Router } = require('express');
const instrumentsController = require('./instruments.controller');
const { authMiddleware } = require('../../middlewares/auth.middleware');
const { requireRole } = require('../../middlewares/role.middleware');
const { validate } = require('../../middlewares/validation.middleware');
const { idParamsSchema, statusSchema } = require('../../utils/commonSchemas');
const {
  listInstrumentsQuerySchema,
  createInstrumentSchema,
  updateInstrumentSchema,
} = require('./instruments.validation');

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listInstrumentsQuerySchema }), instrumentsController.list);
router.get('/:id', validate({ params: idParamsSchema }), instrumentsController.getById);

router.post(
  '/',
  requireRole('ADMIN'),
  validate(createInstrumentSchema),
  instrumentsController.create
);
router.put(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: updateInstrumentSchema }),
  instrumentsController.update
);
router.patch(
  '/:id/status',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema, body: statusSchema }),
  instrumentsController.updateStatus
);
router.delete(
  '/:id',
  requireRole('ADMIN'),
  validate({ params: idParamsSchema }),
  instrumentsController.remove
);

module.exports = router;
