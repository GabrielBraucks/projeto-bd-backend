const usersService = require('./users.service');
const { asyncHandler } = require('../../utils/asyncHandler');
const { sendSuccess, sendPaginated } = require('../../utils/response');

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await usersService.listUsers(req.query);
  return sendPaginated(res, items, meta);
});

const getById = asyncHandler(async (req, res) => {
  const user = await usersService.getUserById(req.params.id);
  return sendSuccess(res, user);
});

const create = asyncHandler(async (req, res) => {
  const user = await usersService.createUser(req.body);
  return sendSuccess(res, user, 201);
});

const update = asyncHandler(async (req, res) => {
  const user = await usersService.updateUser(req.params.id, req.body);
  return sendSuccess(res, user);
});

const updateRole = asyncHandler(async (req, res) => {
  const user = await usersService.updateUserRole(req.params.id, req.body.role);
  return sendSuccess(res, user);
});

const updateStatus = asyncHandler(async (req, res) => {
  const user = await usersService.updateUserStatus(
    req.params.id,
    req.body.status,
    req.user.id
  );
  return sendSuccess(res, user);
});

const remove = asyncHandler(async (req, res) => {
  await usersService.deleteUser(req.params.id, req.user.id);
  return res.status(204).send();
});

module.exports = {
  list,
  getById,
  create,
  update,
  updateRole,
  updateStatus,
  remove,
};
