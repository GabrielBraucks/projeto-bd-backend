const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { db } = require('../../config/database');
const { env } = require('../../config/env');
const { AppError } = require('../../utils/AppError');
const { nowIso } = require('../../utils/date');

function formatUserResponse(user) {
  return {
    id: user.id,
    nome: user.nome,
    email: user.email,
    role: user.role,
    status: user.ativo ? 'ACTIVE' : 'INACTIVE',
    criadoEm: user.criado_em,
    atualizadoEm: user.atualizado_em,
  };
}

function signToken(user) {
  return jwt.sign(
    {
      role: user.role,
      tokenVersion: user.token_version,
    },
    env.jwtSecret,
    {
      subject: String(user.id),
      expiresIn: env.jwtExpiresIn,
    }
  );
}

async function getSetupStatus() {
  const row = await db('usuario').count('* as total').first();
  return {
    initialized: Number(row.total) > 0,
  };
}

async function initialSetup({ nome, email, senha }) {
  const senhaHash = await bcrypt.hash(senha, env.bcryptRounds);
  const now = nowIso();

  const createdUser = await db.transaction(async (trx) => {
    const existingCount = await trx('usuario').count('* as total').first();
    if (Number(existingCount.total) > 0) {
      throw AppError.conflict('O sistema já foi inicializado', 'ALREADY_INITIALIZED');
    }

    const [inserted] = await trx('usuario')
      .insert({
        nome,
        email,
        senha_hash: senhaHash,
        role: 'ADMIN',
        ativo: true,
        token_version: 0,
        criado_em: now,
        atualizado_em: now,
      })
      .returning('id');

    const userId = typeof inserted === 'object' ? inserted.id : inserted;
    return trx('usuario').where({ id: userId }).first();
  });

  const token = signToken(createdUser);

  return {
    usuario: formatUserResponse(createdUser),
    token,
  };
}

async function login({ email, senha }) {
  const user = await db('usuario').where({ email }).first();
  if (!user) {
    throw AppError.unauthorized('E-mail ou senha inválidos', 'INVALID_CREDENTIALS');
  }

  if (!user.ativo) {
    throw AppError.unauthorized('Usuário desativado', 'USER_INACTIVE');
  }

  const passwordMatches = await bcrypt.compare(senha, user.senha_hash);
  if (!passwordMatches) {
    throw AppError.unauthorized('E-mail ou senha inválidos', 'INVALID_CREDENTIALS');
  }

  const token = signToken(user);

  return {
    usuario: {
      id: user.id,
      nome: user.nome,
      email: user.email,
      role: user.role,
    },
    token,
  };
}

async function logout(userId) {
  await db('usuario')
    .where({ id: userId })
    .increment('token_version', 1)
    .update({ atualizado_em: nowIso() });

  return { message: 'Logout realizado com sucesso' };
}

async function getMe(userId) {
  const user = await db('usuario').where({ id: userId }).first();
  if (!user) {
    throw AppError.notFound('Usuário não encontrado');
  }
  return formatUserResponse(user);
}

async function changePassword(userId, { senhaAtual, senhaNova }) {
  const user = await db('usuario').where({ id: userId }).first();
  if (!user) {
    throw AppError.notFound('Usuário não encontrado');
  }

  const currentMatches = await bcrypt.compare(senhaAtual, user.senha_hash);
  if (!currentMatches) {
    throw AppError.unauthorized('Senha atual incorreta', 'INVALID_CURRENT_PASSWORD');
  }

  const newHash = await bcrypt.hash(senhaNova, env.bcryptRounds);
  await db('usuario')
    .where({ id: userId })
    .update({
      senha_hash: newHash,
      token_version: Number(user.token_version) + 1,
      atualizado_em: nowIso(),
    });

  return { message: 'Senha alterada com sucesso' };
}

module.exports = {
  getSetupStatus,
  initialSetup,
  login,
  logout,
  getMe,
  changePassword,
  formatUserResponse,
};
