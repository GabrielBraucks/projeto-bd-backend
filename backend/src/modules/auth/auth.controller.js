const authService = require('./auth.service');
const { asyncHandler } = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/response');

const setupStatus = asyncHandler(async (req, res) => {
  const status = await authService.getSetupStatus();
  return res.status(200).json(status);
});

const initialSetup = asyncHandler(async (req, res) => {
  const result = await authService.initialSetup(req.body);
  return sendSuccess(res, result, 201);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  return sendSuccess(res, result, 200);
});

const logout = asyncHandler(async (req, res) => {
  const result = await authService.logout(req.user.id);
  return sendSuccess(res, result, 200);
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  return sendSuccess(res, user, 200);
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.user.id, req.body);
  return sendSuccess(res, result, 200);
});

module.exports = {
  setupStatus,
  initialSetup,
  login,
  logout,
  me,
  changePassword,
};
