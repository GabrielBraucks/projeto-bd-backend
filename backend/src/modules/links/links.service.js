const { db } = require('../../config/database');
const { AppError } = require('../../utils/AppError');

function formatLink(row) {
  return {
    id: row.id,
    url: row.url,
    descricao: row.descricao ?? null,
    musicaId: row.musica_id,
  };
}

async function ensureSongExists(songId) {
  const song = await db('musica').where({ id: songId }).first();
  if (!song) {
    throw AppError.notFound('Música não encontrada');
  }
  return song;
}

async function listLinksBySong(songId) {
  await ensureSongExists(songId);
  const rows = await db('link').where({ musica_id: songId }).orderBy('id', 'asc');
  return rows.map(formatLink);
}

async function createLink(songId, { url, descricao }) {
  await ensureSongExists(songId);

  const [inserted] = await db('link')
    .insert({
      url,
      descricao: descricao ?? null,
      musica_id: songId,
    })
    .returning('id');

  const id = typeof inserted === 'object' ? inserted.id : inserted;
  const row = await db('link').where({ id }).first();
  return formatLink(row);
}

async function updateLink(songId, linkId, { url, descricao }) {
  await ensureSongExists(songId);

  const existing = await db('link').where({ id: linkId, musica_id: songId }).first();
  if (!existing) {
    throw AppError.notFound('Link não encontrado para esta música');
  }

  const updateData = { url };
  if (descricao !== undefined) {
    updateData.descricao = descricao;
  }

  await db('link').where({ id: linkId, musica_id: songId }).update(updateData);
  const updated = await db('link').where({ id: linkId }).first();
  return formatLink(updated);
}

async function deleteLink(songId, linkId) {
  await ensureSongExists(songId);

  const existing = await db('link').where({ id: linkId, musica_id: songId }).first();
  if (!existing) {
    throw AppError.notFound('Link não encontrado para esta música');
  }

  await db('link').where({ id: linkId, musica_id: songId }).del();
}

module.exports = {
  listLinksBySong,
  createLink,
  updateLink,
  deleteLink,
};
