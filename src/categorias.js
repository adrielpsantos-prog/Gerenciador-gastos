const router = require('express').Router();
const db = require('./db');
const { w, erro, num } = require('./util');
const FORMAS = ['Pix', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito', 'Outro'];
const corpo = b => [String(b.nome ?? '').trim(), String(b.descricao ?? '').trim(), num(b.limite_mensal)];

router.get('/meta', w(async (req, res) => {
  const c = await db.query('select id, nome from categoria where usuario_id=$1 order by nome', [req.uid]);
  res.json({ formas: FORMAS, categorias: c.rows });
}));

router.get('/categorias', w(async (req, res) => {
  const r = await db.query(`select c.id, c.nome, c.descricao, c.limite_mensal, count(g.id)::int quantidade, coalesce(sum(g.valor),0) total
    from categoria c left join gasto g on g.categoria_id = c.id where c.usuario_id = $1 group by c.id order by c.nome`, [req.uid]);
  res.json(r.rows);
}));

router.post('/categorias', w(async (req, res) => {
  const r = await db.query('insert into categoria (usuario_id, nome, descricao, limite_mensal) values ($1,$2,$3,$4) returning *', [req.uid, ...corpo(req.body)]);
  res.status(201).json(r.rows[0]);
}));

router.put('/categorias/:id', w(async (req, res) => {
  const r = await db.query('update categoria set nome=$1, descricao=$2, limite_mensal=$3 where id=$4 and usuario_id=$5 returning *', [...corpo(req.body), req.params.id, req.uid]);
  if (!r.rowCount) throw erro(404, 'Categoria não encontrada.');
  res.json(r.rows[0]);
}));

router.delete('/categorias/:id', w(async (req, res) => {
  const r = await db.query('delete from categoria where id=$1 and usuario_id=$2', [req.params.id, req.uid]);
  if (!r.rowCount) throw erro(404, 'Categoria não encontrada.');
  res.json({ ok: true });
}));

module.exports = router;
