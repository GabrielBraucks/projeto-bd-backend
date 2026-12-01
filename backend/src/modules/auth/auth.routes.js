const { Router } = require('express');
const authController = require('./auth.controller');
const { authMiddleware } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validation.middleware');
const {
  initialSetupSchema,
  loginSchema,
  changePasswordSchema,
} = require('./auth.validation');

const router = Router();

router.get('/setup-status', authController.setupStatus);
router.post('/initial-setup', validate(initialSetupSchema), authController.initialSetup);
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', authMiddleware, authController.logout);
router.get('/me', authMiddleware, authController.me);
router.patch(
  '/change-password',
  authMiddleware,
  validate(changePasswordSchema),
  authController.changePassword
);

module.exports = router;
