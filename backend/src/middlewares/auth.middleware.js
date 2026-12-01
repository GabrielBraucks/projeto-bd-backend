const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { db } = require('../config/database');
const { AppError } = require('../utils/AppError');
const { asyncHandler } = require('../utils/asyncHandler');

const authMiddleware = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw AppError.unauthorized('Token de autenticação não informado');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw AppError.unauthorized('Token de autenticação inválido');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    throw AppError.unauthorized('Token de autenticação inválido ou expirado');
  }

  const user = await db('usuario')
    .select('id', 'nome', 'email', 'role', 'ativo', 'token_version')
    .where({ id: decoded.sub })
    .first();

  if (!user) {
    throw AppError.unauthorized('Usuário não encontrado');
  }

  if (!user.ativo) {
    throw AppError.unauthorized('Usuário desativado');
  }

  if (Number(user.token_version) !== Number(decoded.tokenVersion)) {
    throw AppError.unauthorized('Sessão expirada ou encerrada');
  }

  req.user = {
    id: user.id,
    nome: user.nome,
    email: user.email,
    role: user.role,
  };

  next();
});

module.exports = { authMiddleware };
