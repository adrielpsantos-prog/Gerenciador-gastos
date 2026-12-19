const router = require('express').Router();
const db = require('./db');
const { w, erro, num, okMes, mesAtual, mesRotulo, r2, pc } = require('./util');
const DESTINOS = ['Tesouro Selic', 'CDB', 'Fundo de investimento', 'Fundo imobiliário', 'ETF', 'Ações'];

router.get('/investimentos', w(async (req, res) => {
  const r = await db.query('select id, destino, valor, mes from investimento where usuario_id=$1 order by mes desc, id desc', [req.uid]);
  const atual = mesAtual(), porMes = new Map();
  let total = 0;
  r.rows.forEach(i => {
    total += Number(i.valor);
    if (!porMes.has(i.mes)) porMes.set(i.mes, { mes: i.mes, rotulo: mesRotulo(i.mes), total: 0, itens: [] });
    const m = porMes.get(i.mes); m.total += Number(i.valor); m.itens.push(i);
  });
  const meses = [...porMes.values()].map(m => ({ ...m, total: r2(m.total), itens: m.itens.map(i => ({ ...i, percentual: pc(Number(i.valor), m.total) })) }));
  res.json({ destinos: DESTINOS, total: r2(total), total_mes_atual: r2(porMes.get(atual)?.total || 0), mes_atual: atual, quantidade: r.rowCount, meses });
}));

router.post('/investimentos', w(async (req, res) => {
  const b = req.body;
  const r = await db.query('insert into investimento (usuario_id, destino, valor, mes) values ($1,$2,$3,$4) returning id',
    [req.uid, String(b.destino ?? '').trim(), num(b.valor), b.mes ? okMes(b.mes) : mesAtual()]);
  res.status(201).json(r.rows[0]);
}));

router.delete('/investimentos/:id', w(async (req, res) => {
  const r = await db.query('delete from investimento where id=$1 and usuario_id=$2', [req.params.id, req.uid]);
  if (!r.rowCount) throw erro(404, 'Investimento não encontrado.');
  res.json({ ok: true });
}));

module.exports = router;
