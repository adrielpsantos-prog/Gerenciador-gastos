const router = require('express').Router();
const db = require('./db');
const { w, erro, num, mesAtual, addMes } = require('./util');
// Guarda só dados seguros. NUNCA número completo nem CVV.
const inteiro = v => (v === '' || v == null ? null : parseInt(v, 10));
const corpo = b => [String(b.apelido ?? '').trim(), String(b.bandeira || 'Outra').trim(), String(b.final_cartao ?? '').trim(), b.tipo || 'Crédito', num(b.limite), inteiro(b.dia_fechamento), inteiro(b.dia_vencimento)];

router.get('/cartoes', w(async (req, res) => {
  const m = mesAtual();
  const r = await db.query(`select c.id, c.apelido, c.bandeira, c.final_cartao, c.tipo, c.limite, c.dia_fechamento, c.dia_vencimento,
      coalesce((select sum(g.valor) from gasto g where g.cartao_id = c.id and g.data >= $2 and g.data < $3), 0) usado_mes
    from cartao c where c.usuario_id = $1 order by c.apelido`, [req.uid, m + '-01', addMes(m, 1) + '-01']);
  res.json(r.rows);
}));

router.post('/cartoes', w(async (req, res) => {
  const r = await db.query(`insert into cartao (usuario_id, apelido, bandeira, final_cartao, tipo, limite, dia_fechamento, dia_vencimento)
    values ($1,$2,$3,$4,$5,$6,$7,$8) returning *`, [req.uid, ...corpo(req.body)]);
  res.status(201).json(r.rows[0]);
}));

router.put('/cartoes/:id', w(async (req, res) => {
  const r = await db.query(`update cartao set apelido=$1, bandeira=$2, final_cartao=$3, tipo=$4, limite=$5, dia_fechamento=$6, dia_vencimento=$7
    where id=$8 and usuario_id=$9 returning *`, [...corpo(req.body), req.params.id, req.uid]);
  if (!r.rowCount) throw erro(404, 'Cartão não encontrado.');
  res.json(r.rows[0]);
}));

router.delete('/cartoes/:id', w(async (req, res) => {
  const r = await db.query('delete from cartao where id=$1 and usuario_id=$2', [req.params.id, req.uid]);
  if (!r.rowCount) throw erro(404, 'Cartão não encontrado.');
  res.json({ ok: true });
}));

module.exports = router;
