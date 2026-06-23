require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const path = require('path');

const app = express();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../dist')));

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pessoas (
      id SERIAL PRIMARY KEY,
      nome TEXT NOT NULL,
      criado_em TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS eventos (
      id SERIAL PRIMARY KEY,
      nome TEXT NOT NULL,
      data TEXT,
      criado_em TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS evento_participantes (
      id SERIAL PRIMARY KEY,
      evento_id INTEGER REFERENCES eventos(id),
      pessoa_id INTEGER REFERENCES pessoas(id)
    );
    CREATE TABLE IF NOT EXISTS gastos (
      id SERIAL PRIMARY KEY,
      evento_id INTEGER REFERENCES eventos(id),
      descricao TEXT NOT NULL,
      valor_total NUMERIC NOT NULL,
      criado_em TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS gasto_participantes (
      id SERIAL PRIMARY KEY,
      gasto_id INTEGER REFERENCES gastos(id),
      pessoa_id INTEGER REFERENCES pessoas(id),
      valor_devido NUMERIC NOT NULL,
      pago BOOLEAN DEFAULT FALSE
    );
    CREATE TABLE IF NOT EXISTS compras_parceladas (
      id SERIAL PRIMARY KEY,
      descricao TEXT NOT NULL,
      valor_total NUMERIC NOT NULL,
      num_parcelas INTEGER NOT NULL,
      criado_em TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS compra_participantes (
      id SERIAL PRIMARY KEY,
      compra_id INTEGER REFERENCES compras_parceladas(id),
      pessoa_id INTEGER REFERENCES pessoas(id)
    );
    CREATE TABLE IF NOT EXISTS parcelas_pagas (
      id SERIAL PRIMARY KEY,
      compra_id INTEGER REFERENCES compras_parceladas(id),
      pessoa_id INTEGER REFERENCES pessoas(id),
      numero_parcela INTEGER,
      data_pagamento TIMESTAMP DEFAULT NOW()
    );
  `);
  console.log('Banco de dados pronto!');
}

// ===== PESSOAS =====
app.get('/api/pessoas', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM pessoas ORDER BY nome');
  res.json(rows);
});

app.post('/api/pessoas', async (req, res) => {
  const { nome } = req.body;
  const { rows } = await pool.query('INSERT INTO pessoas (nome) VALUES ($1) RETURNING *', [nome]);
  res.json(rows[0]);
});

app.delete('/api/pessoas/:id', async (req, res) => {
  await pool.query('DELETE FROM pessoas WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

// ===== EVENTOS =====
app.get('/api/eventos', async (req, res) => {
  const { rows: eventos } = await pool.query('SELECT * FROM eventos ORDER BY criado_em DESC');
  for (const e of eventos) {
    const { rows: part } = await pool.query(
      'SELECT p.* FROM pessoas p JOIN evento_participantes ep ON ep.pessoa_id = p.id WHERE ep.evento_id = $1', [e.id]);
    e.participantes = part;
    const { rows: gastos } = await pool.query('SELECT * FROM gastos WHERE evento_id = $1', [e.id]);
    for (const g of gastos) {
      const { rows: gpart } = await pool.query(
        'SELECT gp.*, p.nome FROM gasto_participantes gp JOIN pessoas p ON p.id = gp.pessoa_id WHERE gp.gasto_id = $1', [g.id]);
      g.participantes = gpart;
    }
    e.gastos = gastos;
  }
  res.json(eventos);
});

app.post('/api/eventos', async (req, res) => {
  const { nome, data, participantes } = req.body;
  const { rows } = await pool.query('INSERT INTO eventos (nome, data) VALUES ($1, $2) RETURNING *', [nome, data]);
  const id = rows[0].id;
  for (const pid of participantes) {
    await pool.query('INSERT INTO evento_participantes (evento_id, pessoa_id) VALUES ($1, $2)', [id, pid]);
  }
  res.json(rows[0]);
});

app.delete('/api/eventos/:id', async (req, res) => {
  const id = req.params.id;
  await pool.query('DELETE FROM evento_participantes WHERE evento_id = $1', [id]);
  const { rows: gastos } = await pool.query('SELECT id FROM gastos WHERE evento_id = $1', [id]);
  for (const g of gastos) {
    await pool.query('DELETE FROM gasto_participantes WHERE gasto_id = $1', [g.id]);
  }
  await pool.query('DELETE FROM gastos WHERE evento_id = $1', [id]);
  await pool.query('DELETE FROM eventos WHERE id = $1', [id]);
  res.json({ ok: true });
});

// ===== GASTOS =====
app.post('/api/gastos', async (req, res) => {
  const { evento_id, descricao, valor_total, participantes } = req.body;
  const { rows } = await pool.query(
    'INSERT INTO gastos (evento_id, descricao, valor_total) VALUES ($1, $2, $3) RETURNING *',
    [evento_id, descricao, valor_total]);
  const id = rows[0].id;
  const valor_por_pessoa = valor_total / participantes.length;
  for (const pid of participantes) {
    await pool.query(
      'INSERT INTO gasto_participantes (gasto_id, pessoa_id, valor_devido) VALUES ($1, $2, $3)',
      [id, pid, valor_por_pessoa]);
  }
  res.json({ id });
});

app.patch('/api/gastos/participantes/:id/pagar', async (req, res) => {
  await pool.query('UPDATE gasto_participantes SET pago = TRUE WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

app.patch('/api/gastos/participantes/:id/estornar', async (req, res) => {
  await pool.query('UPDATE gasto_participantes SET pago = FALSE WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

app.delete('/api/gastos/:id', async (req, res) => {
  await pool.query('DELETE FROM gasto_participantes WHERE gasto_id = $1', [req.params.id]);
  await pool.query('DELETE FROM gastos WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

// ===== COMPRAS PARCELADAS =====
app.get('/api/parceladas', async (req, res) => {
  const { rows: compras } = await pool.query('SELECT * FROM compras_parceladas ORDER BY criado_em DESC');
  for (const c of compras) {
    const { rows: part } = await pool.query(
      'SELECT p.* FROM pessoas p JOIN compra_participantes cp ON cp.pessoa_id = p.id WHERE cp.compra_id = $1', [c.id]);
    c.participantes = part;
    const { rows: pp } = await pool.query('SELECT * FROM parcelas_pagas WHERE compra_id = $1', [c.id]);
    c.parcelas_pagas = pp;
  }
  res.json(compras);
});

app.post('/api/parceladas', async (req, res) => {
  const { descricao, valor_total, num_parcelas, participantes } = req.body;
  const { rows } = await pool.query(
    'INSERT INTO compras_parceladas (descricao, valor_total, num_parcelas) VALUES ($1, $2, $3) RETURNING *',
    [descricao, valor_total, num_parcelas]);
  const id = rows[0].id;
  for (const pid of participantes) {
    await pool.query('INSERT INTO compra_participantes (compra_id, pessoa_id) VALUES ($1, $2)', [id, pid]);
  }
  res.json({ id });
});

app.post('/api/parceladas/:id/pagar', async (req, res) => {
  const { pessoa_id, numero_parcela } = req.body;
  await pool.query(
    'INSERT INTO parcelas_pagas (compra_id, pessoa_id, numero_parcela) VALUES ($1, $2, $3)',
    [req.params.id, pessoa_id, numero_parcela]);
  res.json({ ok: true });
});

app.delete('/api/parceladas/:id/pagar', async (req, res) => {
  const { pessoa_id, numero_parcela } = req.body;
  await pool.query(
    'DELETE FROM parcelas_pagas WHERE compra_id = $1 AND pessoa_id = $2 AND numero_parcela = $3',
    [req.params.id, pessoa_id, numero_parcela]);
  res.json({ ok: true });
});

app.delete('/api/parceladas/:id', async (req, res) => {
  await pool.query('DELETE FROM compra_participantes WHERE compra_id = $1', [req.params.id]);
  await pool.query('DELETE FROM parcelas_pagas WHERE compra_id = $1', [req.params.id]);
  await pool.query('DELETE FROM compras_parceladas WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

// ===== DASHBOARD =====
app.get('/api/dashboard', async (req, res) => {
  const { rows: pessoas } = await pool.query('SELECT * FROM pessoas ORDER BY nome');
  const resultado = [];
  for (const p of pessoas) {
    const { rows: ev } = await pool.query(
      'SELECT COALESCE(SUM(valor_devido), 0) as total FROM gasto_participantes WHERE pessoa_id = $1 AND pago = FALSE', [p.id]);
    const { rows: compras } = await pool.query(
      `SELECT cp.compra_id, c.valor_total, c.num_parcelas,
              (SELECT COUNT(*) FROM compra_participantes WHERE compra_id = cp.compra_id) as num_part,
              (SELECT COUNT(*) FROM parcelas_pagas WHERE compra_id = cp.compra_id AND pessoa_id = cp.pessoa_id) as pagas
       FROM compra_participantes cp
       JOIN compras_parceladas c ON c.id = cp.compra_id
       WHERE cp.pessoa_id = $1`, [p.id]);

    let total_parcelas = 0;
    for (const c of compras) {
      const por_parcela = c.valor_total / c.num_parcelas / c.num_part;
      const pendentes = c.num_parcelas - parseInt(c.pagas);
      total_parcelas += pendentes * por_parcela;
    }

    const total_eventos = parseFloat(ev[0].total);
    resultado.push({
      ...p,
      total_eventos,
      total_parcelas,
      total_geral: total_eventos + total_parcelas
    });
  }
  res.json(resultado);
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

const PORT = process.env.PORT || 3001;
initDB().then(() => {
  app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
});
