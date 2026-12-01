const { db } = require('../../config/database');
const { AppError } = require('../../utils/AppError');
const { nowIso } = require('../../utils/date');
const { parsePagination, parseSort } = require('../../utils/pagination');

const SORT_COLUMNS = {
  id: 'm.id',
  nome: 'm.nome',
  status: 'm.status',
  criadoEm: 'm.criado_em',
  atualizadoEm: 'm.atualizado_em',
};

function formatMusician(row, instruments = []) {
  return {
    id: row.id,
    nome: row.nome,
    descricao: row.descricao ?? null,
    fotoUrl: row.foto_url ?? null,
    usuarioId: row.usuario_id ?? null,
    status: row.status,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
    instrumentos: instruments,
  };
}

async function fetchInstrumentsByMusicianIds(musicianIds, trx = db) {
  if (!musicianIds.length) return new Map();

  const rows = await trx('musico_instrumento as mi')
    .join('instrumento as i', 'i.id', 'mi.instrumento_id')
    .select('mi.musico_id', 'i.id', 'i.nome')
    .whereIn('mi.musico_id', musicianIds)
    .orderBy('i.nome', 'asc');

  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.musico_id)) {
      map.set(row.musico_id, []);
    }
    map.get(row.musico_id).push({ id: row.id, nome: row.nome });
  }
  return map;
}

async function validateInstruments(instrumentIds, trx = db) {
  const uniqueIds = [...new Set(instrumentIds)];
  if (!uniqueIds.length) return [];

  const rows = await trx('instrumento').whereIn('id', uniqueIds);
  if (rows.length !== uniqueIds.length) {
    const foundSet = new Set(rows.map((r) => r.id));
    const missing = uniqueIds.filter((id) => !foundSet.has(id));
    throw AppError.badRequest(
      `Instrumento(s) não encontrado(s): ${missing.join(', ')}`,
      missing.map((id) => ({ field: 'instrumentosIds', message: `Instrumento ${id} não existe` })),
      'INSTRUMENT_NOT_FOUND'
    );
  }

  const inactive = rows.filter((r) => r.status !== 'ACTIVE');
  if (inactive.length > 0) {
    throw AppError.conflict(
      `Instrumento(s) inativo(s): ${inactive.map((i) => i.nome).join(', ')}`,
      'INSTRUMENT_INACTIVE'
    );
  }

  return uniqueIds;
}

async function validateUserLink(usuarioId, excludeMusicianId, trx = db) {
  if (usuarioId === undefined || usuarioId === null) return;

  const user = await trx('usuario').where({ id: usuarioId }).first();
  if (!user) {
    throw AppError.notFound('Usuário informado não encontrado');
  }

  const existingLink = await trx('musico')
    .where({ usuario_id: usuarioId })
    .modify((qb) => {
      if (excludeMusicianId) {
        qb.whereNot({ id: excludeMusicianId });
      }
    })
    .first();

  if (existingLink) {
    throw AppError.conflict(
      'Este usuário já está vinculado a outro músico',
      'USER_ALREADY_LINKED'
    );
  }
}

async function listMusicians(query) {
  const { page, limit, offset } = parsePagination(query);
  const { column, direction } = parseSort(query.sort, SORT_COLUMNS, 'm.nome', 'asc');

  const baseQuery = db('musico as m').modify((qb) => {
    if (query.nome) {
      qb.whereRaw('LOWER(m.nome) LIKE ?', [`%${query.nome.toLowerCase()}%`]);
    }
    if (query.status) {
      qb.where('m.status', query.status);
    }
    if (query.instrumentoId) {
      qb.whereExists(function filterInstrument() {
        this.select(1)
          .from('musico_instrumento as mi')
          .whereRaw('mi.musico_id = m.id')
          .andWhere('mi.instrumento_id', query.instrumentoId);
      });
    }
  });

  const countRow = await baseQuery.clone().count('* as total').first();
  const total = Number(countRow.total);

  const rows = await baseQuery
    .clone()
    .select('m.*')
    .orderBy(column, direction)
    .limit(limit)
    .offset(offset);

  const instrumentMap = await fetchInstrumentsByMusicianIds(rows.map((r) => r.id));

  return {
    items: rows.map((row) => formatMusician(row, instrumentMap.get(row.id) || [])),
    meta: { page, limit, total },
  };
}

async function getMusicianById(id, trx = db) {
  const row = await trx('musico').where({ id }).first();
  if (!row) {
    throw AppError.notFound('Músico não encontrado');
  }
  const instrumentMap = await fetchInstrumentsByMusicianIds([id], trx);
  return formatMusician(row, instrumentMap.get(id) || []);
}

async function createMusician(data) {
  const now = nowIso();

  const musicianId = await db.transaction(async (trx) => {
    await validateUserLink(data.usuarioId, null, trx);
    const uniqueInstrumentIds = await validateInstruments(data.instrumentosIds || [], trx);

    const [inserted] = await trx('musico')
      .insert({
        nome: data.nome,
        descricao: data.descricao ?? null,
        foto_url: data.fotoUrl ?? null,
        usuario_id: data.usuarioId ?? null,
        status: 'ACTIVE',
        criado_em: now,
        atualizado_em: now,
      })
      .returning('id');

    const id = typeof inserted === 'object' ? inserted.id : inserted;

    if (uniqueInstrumentIds.length > 0) {
      await trx('musico_instrumento').insert(
        uniqueInstrumentIds.map((instrumentoId) => ({
          musico_id: id,
          instrumento_id: instrumentoId,
        }))
      );
    }

    return id;
  });

  return getMusicianById(musicianId);
}

async function updateMusician(id, data) {
  await db.transaction(async (trx) => {
    const existing = await trx('musico').where({ id }).first();
    if (!existing) {
      throw AppError.notFound('Músico não encontrado');
    }

    await validateUserLink(data.usuarioId, id, trx);

    const updatePayload = {
      nome: data.nome,
      atualizado_em: nowIso(),
    };
    if (data.descricao !== undefined) updatePayload.descricao = data.descricao;
    if (data.fotoUrl !== undefined) updatePayload.foto_url = data.fotoUrl;
    if (data.usuarioId !== undefined) updatePayload.usuario_id = data.usuarioId;

    await trx('musico').where({ id }).update(updatePayload);

    if (data.instrumentosIds !== undefined) {
      const uniqueInstrumentIds = await validateInstruments(data.instrumentosIds, trx);
      await trx('musico_instrumento').where({ musico_id: id }).del();
      if (uniqueInstrumentIds.length > 0) {
        await trx('musico_instrumento').insert(
          uniqueInstrumentIds.map((instrumentoId) => ({
            musico_id: id,
            instrumento_id: instrumentoId,
          }))
        );
      }
    }
  });

  return getMusicianById(id);
}

async function updateMusicianStatus(id, status) {
  const existing = await db('musico').where({ id }).first();
  if (!existing) {
    throw AppError.notFound('Músico não encontrado');
  }

  await db('musico').where({ id }).update({
    status,
    atualizado_em: nowIso(),
  });

  return getMusicianById(id);
}

async function deleteMusician(id) {
  const existing = await db('musico').where({ id }).first();
  if (!existing) {
    throw AppError.notFound('Músico não encontrado');
  }

  const repertoireLink = await db('repertorio_musico').where({ musico_id: id }).first();
  if (repertoireLink) {
    throw AppError.conflict(
      'Músico possui histórico em repertórios e não pode ser excluído; utilize a desativação',
      'MUSICIAN_IN_REPERTOIRE'
    );
  }

  await db('musico').where({ id }).del();
}

async function listMusicianInstruments(musicianId) {
  const existing = await db('musico').where({ id: musicianId }).first();
  if (!existing) {
    throw AppError.notFound('Músico não encontrado');
  }

  return db('musico_instrumento as mi')
    .join('instrumento as i', 'i.id', 'mi.instrumento_id')
    .select('i.id', 'i.nome', 'i.status')
    .where('mi.musico_id', musicianId)
    .orderBy('i.nome', 'asc');
}

async function addMusicianInstrument(musicianId, instrumentoId) {
  const musician = await db('musico').where({ id: musicianId }).first();
  if (!musician) {
    throw AppError.notFound('Músico não encontrado');
  }

  const instrument = await db('instrumento').where({ id: instrumentoId }).first();
  if (!instrument) {
    throw AppError.notFound('Instrumento não encontrado');
  }
  if (instrument.status !== 'ACTIVE') {
    throw AppError.conflict('Instrumento está inativo', 'INSTRUMENT_INACTIVE');
  }

  const existing = await db('musico_instrumento')
    .where({ musico_id: musicianId, instrumento_id: instrumentoId })
    .first();
  if (existing) {
    throw AppError.conflict(
      'Este instrumento já está associado ao músico',
      'INSTRUMENT_ALREADY_ASSOCIATED'
    );
  }

  await db('musico_instrumento').insert({
    musico_id: musicianId,
    instrumento_id: instrumentoId,
  });

  return listMusicianInstruments(musicianId);
}

async function removeMusicianInstrument(musicianId, instrumentId) {
  const existing = await db('musico_instrumento')
    .where({ musico_id: musicianId, instrumento_id: instrumentId })
    .first();
  if (!existing) {
    throw AppError.notFound('Associação entre músico e instrumento não encontrada');
  }

  const inRepertoire = await db('repertorio_musico')
    .where({ musico_id: musicianId, instrumento_id: instrumentId })
    .first();
  if (inRepertoire) {
    throw AppError.conflict(
      'Não é possível remover o instrumento pois o músico está escalado com ele em um repertório',
      'INSTRUMENT_IN_REPERTOIRE'
    );
  }

  await db('musico_instrumento')
    .where({ musico_id: musicianId, instrumento_id: instrumentId })
    .del();
}

module.exports = {
  listMusicians,
  getMusicianById,
  createMusician,
  updateMusician,
  updateMusicianStatus,
  deleteMusician,
  listMusicianInstruments,
  addMusicianInstrument,
  removeMusicianInstrument,
};
