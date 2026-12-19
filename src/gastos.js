const router = require('express').Router();
const db = require('./db');
const { w, erro, num, okMes, addMes, nav, diasDecorridos, r2, rotuloDia } = require('./util');

function filtros(req) {
  const { mes, q, categoria, forma, de, ate, min, max } = req.query;
  const wh = ['g.usuario_id = $1'], p = [req.uid];
  const add = (s, v) => { p.push(v); wh.push(s.replace('?', '$' + p.length)); };
  if (mes) { const m = okMes(mes); add('g.data >= ?', m + '-01'); add('g.data < ?', addMes(m, 1) + '-01'); }
  if (q) add('g.descricao ilike ?', '%' + String(q).replace(/[\\%_]/g, '\\$&') + '%');
  if (categoria) add('g.categoria_id = ?', categoria);
  if (forma) add('g.forma_pagamento = ?', forma);
  if (de) add('g.data >= ?', de);
  if (ate) add('g.data <= ?', ate);
  if (min) add('g.valor >= ?', num(min));
  if (max) add('g.valor <= ?', num(max));
  return { where: wh.join(' and '), p };
}
const campos = b => [b.categoria_id, String(b.descricao ?? '').trim(), num(b.valor), b.data || null, b.forma_pagamento || null, b.observacao == null ? null : String(b.observacao).trim(), b.cartao_id || null];

router.get('/gastos', w(async (req, res) => {
  const { where, p } = filtros(req);
  const lim = Math.min(100, Math.max(1, parseInt(req.query.limite) || 8)), pag = Math.max(1, parseInt(req.query.pagina) || 1);
  const q = (s, a) => db.query(s, a).then(r => r.rows);
  const [[tot], maior, itens] = await Promise.all([
    q(`select count(*)::int qtd from gasto g where ${where}`, p),
    q(`select id from gasto g where ${where} order by valor desc, id limit 1`, p),
    q(`select g.id, g.descricao, g.valor, g.data, g.forma_pagamento, g.observacao, g.categoria_id, c.nome categoria_nome, g.cartao_id, k.apelido cartao_apelido,
         sum(g.valor) over (partition by g.data) total_dia
       from gasto g join categoria c on c.id = g.categoria_id left join cartao k on k.id = g.cartao_id where ${where}
       order by g.data desc, g.id desc limit ${lim} offset ${(pag - 1) * lim}`, p)
  ]);
  const out = { pagina: pag, paginas: Math.max(1, Math.ceil(tot.qtd / lim)), total_itens: tot.qtd, navegacao: null, resumo: null, categorias_mes: [] };
  out.itens = itens.map(g => { const [t, s] = rotuloDia(g.data); return { ...g, total_dia: r2(g.total_dia), dia_titulo: t, dia_sub: s, maior: !!req.query.mes && maior[0]?.id === g.id }; });
  if (req.query.mes) {
    const m = okMes(req.query.mes), ini = m + '-01', fim = addMes(m, 1) + '-01', a = [req.uid, ini, fim];
    const [[r], cats] = await Promise.all([
      q('select count(*)::int quantidade, coalesce(sum(valor),0) total from gasto where usuario_id=$1 and data>=$2 and data<$3', a),
      q('select distinct c.id, c.nome from gasto g join categoria c on c.id=g.categoria_id where g.usuario_id=$1 and g.data>=$2 and g.data<$3 order by c.nome', a)
    ]);
    out.navegacao = nav(m);
    out.resumo = { ...r, media_diaria: r2(r.total / diasDecorridos(m)) };
    out.categorias_mes = cats;
  }
  res.json(out);
}));

router.get('/gastos/:id', w(async (req, res) => {
  const r = await db.query('select id, descricao, valor, data, forma_pagamento, observacao, categoria_id, cartao_id from gasto where id=$1 and usuario_id=$2', [req.params.id, req.uid]);
  if (!r.rowCount) throw erro(404, 'Gasto não encontrado.');
  res.json(r.rows[0]);
}));

router.post('/gastos', w(async (req, res) => {
  const r = await db.query(`insert into gasto (usuario_id, categoria_id, descricao, valor, data, forma_pagamento, observacao, cartao_id)
    values ($1,$2,$3,$4,$5,coalesce($6,'Outro'),coalesce($7,''),$8) returning id`, [req.uid, ...campos(req.body)]);
  res.status(201).json(r.rows[0]);
}));

router.put('/gastos/:id', w(async (req, res) => {
  const r = await db.query(`update gasto set categoria_id=$1, descricao=$2, valor=$3, data=$4, forma_pagamento=coalesce($5,'Outro'), observacao=coalesce($6,''), cartao_id=$7
    where id=$8 and usuario_id=$9 returning id`, [...campos(req.body), req.params.id, req.uid]);
  if (!r.rowCount) throw erro(404, 'Gasto não encontrado.');
  res.json(r.rows[0]);
}));

// Exclusão em massa (histórico): ?mes=AAAA-MM apaga um mês; ?antes=AAAA-MM apaga todos os meses anteriores a ele.
router.delete('/gastos', w(async (req, res) => {
  const ok = m => /^\d{4}-(0[1-9]|1[0-2])$/.test(m || '');
  const { mes, antes } = req.query;
  let r;
  if (ok(mes)) r = await db.query('delete from gasto where usuario_id=$1 and data>=$2 and data<$3', [req.uid, mes + '-01', addMes(mes, 1) + '-01']);
  else if (ok(antes)) r = await db.query('delete from gasto where usuario_id=$1 and data<$2', [req.uid, antes + '-01']);
  else throw erro(400, 'Informe o mês (AAAA-MM) a excluir.');
  res.json({ ok: true, apagados: r.rowCount });
}));

router.delete('/gastos/:id', w(async (req, res) => {
  const r = await db.query('delete from gasto where id=$1 and usuario_id=$2', [req.params.id, req.uid]);
  if (!r.rowCount) throw erro(404, 'Gasto não encontrado.');
  res.json({ ok: true });
}));

module.exports = router;
