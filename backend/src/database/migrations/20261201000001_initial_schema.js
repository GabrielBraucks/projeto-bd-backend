/**
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  await knex.schema.createTable('usuario', (table) => {
    table.increments('id').primary();
    table.string('nome', 100).notNullable();
    table.string('email', 255).notNullable().unique('idx_usuario_email');
    table.string('senha_hash', 255).notNullable();
    table.enu('role', ['ADMIN', 'USER']).notNullable().defaultTo('USER');
    table.boolean('ativo').notNullable().defaultTo(true);
    table.integer('token_version').notNullable().defaultTo(0);
    table.string('criado_em', 30).notNullable();
    table.string('atualizado_em', 30).notNullable();
  });

  await knex.schema.createTable('musico', (table) => {
    table.increments('id').primary();
    table.string('nome', 100).notNullable();
    table.string('descricao', 255).nullable();
    table.string('foto_url', 255).nullable();
    table
      .integer('usuario_id')
      .unsigned()
      .nullable()
      .unique('idx_musico_usuario_id')
      .references('id')
      .inTable('usuario')
      .onDelete('SET NULL');
    table.enu('status', ['ACTIVE', 'INACTIVE']).notNullable().defaultTo('ACTIVE');
    table.string('criado_em', 30).notNullable();
    table.string('atualizado_em', 30).notNullable();
  });

  await knex.schema.createTable('instrumento', (table) => {
    table.increments('id').primary();
    table.string('nome', 100).notNullable().unique('idx_instrumento_nome');
    table.enu('status', ['ACTIVE', 'INACTIVE']).notNullable().defaultTo('ACTIVE');
  });

  await knex.schema.createTable('musica', (table) => {
    table.increments('id').primary();
    table.string('titulo', 150).notNullable();
    table.string('grupo_autor', 150).nullable();
    table.string('tom', 10).nullable();
    table.string('descricao', 255).nullable();
    table.enu('status', ['ACTIVE', 'INACTIVE']).notNullable().defaultTo('ACTIVE');
    table.string('criado_em', 30).notNullable();
    table.string('atualizado_em', 30).notNullable();
  });

  await knex.schema.createTable('repertorio', (table) => {
    table.increments('id').primary();
    table.string('data', 30).notNullable();
    table.string('descricao', 255).nullable();
    table.enu('status', ['ACTIVE', 'INACTIVE']).notNullable().defaultTo('ACTIVE');
    table.string('criado_em', 30).notNullable();
    table.string('atualizado_em', 30).notNullable();
  });

  await knex.schema.createTable('musico_instrumento', (table) => {
    table
      .integer('musico_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('musico')
      .onDelete('CASCADE');
    table
      .integer('instrumento_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('instrumento')
      .onDelete('RESTRICT');
    table.primary(['musico_id', 'instrumento_id']);
    table.index(['instrumento_id'], 'fk_musico_instrumento_instrumento_id_idx');
  });

  await knex.schema.createTable('repertorio_musico', (table) => {
    table
      .integer('repertorio_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('repertorio')
      .onDelete('CASCADE');
    table
      .integer('musico_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('musico')
      .onDelete('RESTRICT');
    table
      .integer('instrumento_id')
      .unsigned()
      .nullable()
      .references('id')
      .inTable('instrumento')
      .onDelete('RESTRICT');
    table.primary(['repertorio_id', 'musico_id']);
    table.index(['musico_id'], 'fk_repertorio_musico_musico_id_idx');
    table.index(['instrumento_id'], 'fk_repertorio_musico_instrumento_id_idx');
  });

  await knex.schema.createTable('repertorio_musica', (table) => {
    table
      .integer('repertorio_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('repertorio')
      .onDelete('CASCADE');
    table
      .integer('musica_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('musica')
      .onDelete('RESTRICT');
    table.integer('ordem').nullable();
    table.string('tom_execucao', 10).nullable();
    table.primary(['repertorio_id', 'musica_id']);
    table.index(['musica_id'], 'fk_repertorio_musica_musica_id_idx');
  });

  await knex.schema.createTable('link', (table) => {
    table.increments('id').primary();
    table.string('url', 500).notNullable();
    table.string('descricao', 255).nullable();
    table
      .integer('musica_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('musica')
      .onDelete('CASCADE');
    table.index(['musica_id'], 'fk_link_musica_id_idx');
  });

  await knex.schema.createTable('anexo', (table) => {
    table.increments('id').primary();
    table.string('conteudo', 4000).notNullable();
    table.string('nome', 100).nullable();
    table
      .integer('musica_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('musica')
      .onDelete('CASCADE');
    table.index(['musica_id'], 'fk_anexo_musica_id_idx');
  });
};

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('anexo');
  await knex.schema.dropTableIfExists('link');
  await knex.schema.dropTableIfExists('repertorio_musica');
  await knex.schema.dropTableIfExists('repertorio_musico');
  await knex.schema.dropTableIfExists('musico_instrumento');
  await knex.schema.dropTableIfExists('repertorio');
  await knex.schema.dropTableIfExists('musica');
  await knex.schema.dropTableIfExists('instrumento');
  await knex.schema.dropTableIfExists('musico');
  await knex.schema.dropTableIfExists('usuario');
};
