const { Router } = require('express');
const usersController = require('./users.controller');
const { authMiddleware } = require('../../middlewares/auth.middleware');
const { requireRole } = require('../../middlewares/role.middleware');
const { validate } = require('../../middlewares/validation.middleware');
const { idParamsSchema } = require('../../utils/commonSchemas');
const {
  listUsersQuerySchema,
  createUserSchema,
  updateUserSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} = require('./users.validation');

const router = Router();

router.use(authMiddleware, requireRole('ADMIN'));

router.get('/', validate({ query: listUsersQuerySchema }), usersController.list);
router.get('/:id', validate({ params: idParamsSchema }), usersController.getById);
router.post('/', validate(createUserSchema), usersController.create);
router.patch(
  '/:id',
  validate({ params: idParamsSchema, body: updateUserSchema }),
  usersController.update
);
router.patch(
  '/:id/role',
  validate({ params: idParamsSchema, body: updateUserRoleSchema }),
  usersController.updateRole
);
router.patch(
  '/:id/status',
  validate({ params: idParamsSchema, body: updateUserStatusSchema }),
  usersController.updateStatus
);
router.delete('/:id', validate({ params: idParamsSchema }), usersController.remove);

module.exports = router;
