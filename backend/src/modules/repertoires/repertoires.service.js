const { db } = require('../../config/database');
const { AppError } = require('../../utils/AppError');
const { nowIso } = require('../../utils/date');
const { parsePagination, parseSort } = require('../../utils/pagination');

const SORT_COLUMNS = {
  id: 'id',
  data: 'data',
  status: 'status',
  criadoEm: 'criado_em',
  atualizadoEm: 'atualizado_em',
};

function formatRepertoireSummary(row) {
  return {
    id: row.id,
    data: row.data,
    descricao: row.descricao ?? null,
    status: row.status,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

async function ensureRepertoireExists(id, trx = db) {
  const row = await trx('repertorio').where({ id }).first();
  if (!row) {
    throw AppError.notFound('Repertório não encontrado');
  }
  return row;
}

async function listRepertoireSongs(repertoireId, trx = db) {
  await ensureRepertoireExists(repertoireId, trx);

  const rows = await trx('repertorio_musica as rm')
    .join('musica as m', 'm.id', 'rm.musica_id')
    .select(
      'rm.musica_id as musicaId',
      'm.titulo',
      'm.grupo_autor as grupoAutor',
      'm.tom as tomOriginal',
      'rm.tom_execucao as tomExecucao',
      'rm.ordem'
    )
    .where('rm.repertorio_id', repertoireId)
    .orderByRaw('CASE WHEN rm.ordem IS NULL THEN 1 ELSE 0 END, rm.ordem ASC, m.id ASC');

  return rows.map((row) => ({
    musicaId: row.musicaId,
    titulo: row.titulo,
    grupoAutor: row.grupoAutor ?? null,
    tomOriginal: row.tomOriginal ?? null,
    tomExecucao: row.tomExecucao ?? null,
    ordem: row.ordem ?? null,
  }));
}

async function listRepertoireMusicians(repertoireId, trx = db) {
  await ensureRepertoireExists(repertoireId, trx);

  const rows = await trx('repertorio_musico as rm')
    .join('musico as m', 'm.id', 'rm.musico_id')
    .leftJoin('instrumento as i', 'i.id', 'rm.instrumento_id')
    .select(
      'rm.musico_id as musicoId',
      'm.nome',
      'rm.instrumento_id as instrumentoId',
      'i.nome as instrumentoNome'
    )
    .where('rm.repertorio_id', repertoireId)
    .orderBy('m.nome', 'asc');

  return rows.map((row) => ({
    musicoId: row.musicoId,
    nome: row.nome,
    instrumentoId: row.instrumentoId ?? null,
    instrumentoNome: row.instrumentoNome ?? null,
  }));
}

async function listRepertoires(query) {
  const { page, limit, offset } = parsePagination(query);
  const { column, direction } = parseSort(query.sort, SORT_COLUMNS, 'data', 'desc');

  const baseQuery = db('repertorio').modify((qb) => {
    if (query.dataInicio) {
      qb.where('data', '>=', query.dataInicio);
    }
    if (query.dataFim) {
      qb.where('data', '<=', query.dataFim);
    }
    if (query.descricao) {
      qb.whereRaw('LOWER(descricao) LIKE ?', [`%${query.descricao.toLowerCase()}%`]);
    }
    if (query.status) {
      qb.where({ status: query.status });
    }
  });

  const countRow = await baseQuery.clone().count('* as total').first();
  const total = Number(countRow.total);

  const rows = await baseQuery
    .clone()
    .select('*')
    .orderBy(column, direction)
    .limit(limit)
    .offset(offset);

  return {
    items: rows.map(formatRepertoireSummary),
    meta: { page, limit, total },
  };
}

async function getRepertoireById(id) {
  const repertoire = await ensureRepertoireExists(id);
  const [musicas, musicos] = await Promise.all([
    listRepertoireSongs(id),
    listRepertoireMusicians(id),
  ]);

  return {
    ...formatRepertoireSummary(repertoire),
    musicas,
    musicos,
  };
}

async function createRepertoire({ data, descricao }) {
  const now = nowIso();
  const [inserted] = await db('repertorio')
    .insert({
      data,
      descricao: descricao ?? null,
      status: 'ACTIVE',
      criado_em: now,
      atualizado_em: now,
    })
    .returning('id');

  const id = typeof inserted === 'object' ? inserted.id : inserted;
  return getRepertoireById(id);
}

async function updateRepertoire(id, { data, descricao }) {
  await ensureRepertoireExists(id);

  const updatePayload = {
    data,
    atualizado_em: nowIso(),
  };
  if (descricao !== undefined) {
    updatePayload.descricao = descricao;
  }

  await db('repertorio').where({ id }).update(updatePayload);
  return getRepertoireById(id);
}

async function updateRepertoireStatus(id, status) {
  await ensureRepertoireExists(id);

  await db('repertorio').where({ id }).update({
    status,
    atualizado_em: nowIso(),
  });

  return getRepertoireById(id);
}

async function deleteRepertoire(id) {
  await ensureRepertoireExists(id);

  const [hasSongs, hasMusicians] = await Promise.all([
    db('repertorio_musica').where({ repertorio_id: id }).first(),
    db('repertorio_musico').where({ repertorio_id: id }).first(),
  ]);

  if (hasSongs || hasMusicians) {
    throw AppError.conflict(
      'Repertório possui músicas ou músicos vinculados; utilize o arquivamento via status para preservar o histórico',
      'REPERTOIRE_HAS_HISTORY'
    );
  }

  await db('repertorio').where({ id }).del();
}

async function addSongToRepertoire(repertoireId, { musicaId, ordem, tomExecucao }) {
  await ensureRepertoireExists(repertoireId);

  const song = await db('musica').where({ id: musicaId }).first();
  if (!song) {
    throw AppError.notFound('Música não encontrada');
  }
  if (song.status !== 'ACTIVE') {
    throw AppError.conflict('Não é possível adicionar uma música inativa ao repertório', 'SONG_INACTIVE');
  }

  const existing = await db('repertorio_musica')
    .where({ repertorio_id: repertoireId, musica_id: musicaId })
    .first();
  if (existing) {
    throw AppError.conflict('Esta música já está associada a este repertório', 'SONG_ALREADY_IN_REPERTOIRE');
  }

  let resolvedOrder = ordem;
  if (resolvedOrder === undefined || resolvedOrder === null) {
    const maxRow = await db('repertorio_musica')
      .where({ repertorio_id: repertoireId })
      .max('ordem as maxOrdem')
      .first();
    resolvedOrder = (Number(maxRow?.maxOrdem) || 0) + 1;
  }

  await db('repertorio_musica').insert({
    repertorio_id: repertoireId,
    musica_id: musicaId,
    ordem: resolvedOrder,
    tom_execucao: tomExecucao ?? null,
  });

  const songs = await listRepertoireSongs(repertoireId);
  return songs.find((s) => s.musicaId === musicaId);
}

async function updateSongInRepertoire(repertoireId, songId, { ordem, tomExecucao }) {
  await ensureRepertoireExists(repertoireId);

  const existing = await db('repertorio_musica')
    .where({ repertorio_id: repertoireId, musica_id: songId })
    .first();
  if (!existing) {
    throw AppError.notFound('Música não encontrada neste repertório');
  }

  const updateData = {};
  if (ordem !== undefined) updateData.ordem = ordem;
  if (tomExecucao !== undefined) updateData.tom_execucao = tomExecucao;

  await db('repertorio_musica')
    .where({ repertorio_id: repertoireId, musica_id: songId })
    .update(updateData);

  const songs = await listRepertoireSongs(repertoireId);
  return songs.find((s) => s.musicaId === songId);
}

async function removeSongFromRepertoire(repertoireId, songId) {
  await ensureRepertoireExists(repertoireId);

  const existing = await db('repertorio_musica')
    .where({ repertorio_id: repertoireId, musica_id: songId })
    .first();
  if (!existing) {
    throw AppError.notFound('Música não encontrada neste repertório');
  }

  await db('repertorio_musica')
    .where({ repertorio_id: repertoireId, musica_id: songId })
    .del();
}

async function reorderRepertoireSongs(repertoireId, musicas) {
  const seenIds = new Set();
  for (const item of musicas) {
    if (seenIds.has(item.musicaId)) {
      throw AppError.badRequest(
        `Música duplicada na lista de ordenação: ${item.musicaId}`,
        [{ field: 'musicas', message: `musicaId ${item.musicaId} duplicado` }],
        'DUPLICATE_SONG_IN_ORDER'
      );
    }
    seenIds.add(item.musicaId);
  }

  return db.transaction(async (trx) => {
    await ensureRepertoireExists(repertoireId, trx);

    const existingRows = await trx('repertorio_musica')
      .where({ repertorio_id: repertoireId })
      .whereIn(
        'musica_id',
        musicas.map((m) => m.musicaId)
      );

    if (existingRows.length !== musicas.length) {
      const existingSet = new Set(existingRows.map((r) => r.musica_id));
      const missing = musicas.filter((m) => !existingSet.has(m.musicaId)).map((m) => m.musicaId);
      throw AppError.badRequest(
        `Música(s) não pertence(m) a este repertório: ${missing.join(', ')}`,
        missing.map((id) => ({
          field: 'musicas',
          message: `Música ${id} não faz parte do repertório`,
        })),
        'SONG_NOT_IN_REPERTOIRE'
      );
    }

    for (const item of musicas) {
      await trx('repertorio_musica')
        .where({ repertorio_id: repertoireId, musica_id: item.musicaId })
        .update({ ordem: item.ordem });
    }

    return listRepertoireSongs(repertoireId, trx);
  });
}

async function validateMusicianInstrumentAssignment(musicoId, instrumentoId, trx = db) {
  if (instrumentoId === undefined || instrumentoId === null) {
    return;
  }

  const instrument = await trx('instrumento').where({ id: instrumentoId }).first();
  if (!instrument) {
    throw AppError.notFound('Instrumento não encontrado');
  }
  if (instrument.status !== 'ACTIVE') {
    throw AppError.conflict('Instrumento está inativo', 'INSTRUMENT_INACTIVE');
  }

  const link = await trx('musico_instrumento')
    .where({ musico_id: musicoId, instrumento_id: instrumentoId })
    .first();
  if (!link) {
    throw AppError.conflict(
      'O instrumento informado não está associado a este músico',
      'MUSICIAN_INSTRUMENT_MISMATCH'
    );
  }
}

async function addMusicianToRepertoire(repertoireId, { musicoId, instrumentoId }) {
  await ensureRepertoireExists(repertoireId);

  const musician = await db('musico').where({ id: musicoId }).first();
  if (!musician) {
    throw AppError.notFound('Músico não encontrado');
  }
  if (musician.status !== 'ACTIVE') {
    throw AppError.conflict('Não é possível escalar um músico inativo', 'MUSICIAN_INACTIVE');
  }

  const alreadyScheduled = await db('repertorio_musico')
    .where({ repertorio_id: repertoireId, musico_id: musicoId })
    .first();
  if (alreadyScheduled) {
    throw AppError.conflict('Este músico já está escalado neste repertório', 'MUSICIAN_ALREADY_SCHEDULED');
  }

  await validateMusicianInstrumentAssignment(musicoId, instrumentoId);

  await db('repertorio_musico').insert({
    repertorio_id: repertoireId,
    musico_id: musicoId,
    instrumento_id: instrumentoId ?? null,
  });

  const musicians = await listRepertoireMusicians(repertoireId);
  return musicians.find((m) => m.musicoId === musicoId);
}

async function updateMusicianInRepertoire(repertoireId, musicianId, { instrumentoId }) {
  await ensureRepertoireExists(repertoireId);

  const existing = await db('repertorio_musico')
    .where({ repertorio_id: repertoireId, musico_id: musicianId })
    .first();
  if (!existing) {
    throw AppError.notFound('Músico não está escalado neste repertório');
  }

  await validateMusicianInstrumentAssignment(musicianId, instrumentoId);

  await db('repertorio_musico')
    .where({ repertorio_id: repertoireId, musico_id: musicianId })
    .update({ instrumento_id: instrumentoId ?? null });

  const musicians = await listRepertoireMusicians(repertoireId);
  return musicians.find((m) => m.musicoId === musicianId);
}

async function removeMusicianFromRepertoire(repertoireId, musicianId) {
  await ensureRepertoireExists(repertoireId);

  const existing = await db('repertorio_musico')
    .where({ repertorio_id: repertoireId, musico_id: musicianId })
    .first();
  if (!existing) {
    throw AppError.notFound('Músico não está escalado neste repertório');
  }

  await db('repertorio_musico')
    .where({ repertorio_id: repertoireId, musico_id: musicianId })
    .del();
}

module.exports = {
  listRepertoires,
  getRepertoireById,
  createRepertoire,
  updateRepertoire,
  updateRepertoireStatus,
  deleteRepertoire,
  listRepertoireSongs,
  addSongToRepertoire,
  updateSongInRepertoire,
  removeSongFromRepertoire,
  reorderRepertoireSongs,
  listRepertoireMusicians,
  addMusicianToRepertoire,
  updateMusicianInRepertoire,
  removeMusicianFromRepertoire,
};
