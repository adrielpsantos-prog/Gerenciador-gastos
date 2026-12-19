const router = require('express').Router();
const db = require('./db');
const { w, okMes, addMes, nav, mesRotulo, MN, diasDecorridos, fdata, r2, pc, mesAtual } = require('./util');
const q = (s, p) => db.query(s, p).then(r => r.rows);
const RNG = 'g.usuario_id=$1 and g.data>=$2 and g.data<$3';
const ITEM = 'select g.id, g.descricao, g.valor, g.data, g.forma_pagamento, g.observacao, g.categoria_id, c.nome categoria_nome from gasto g join categoria c on c.id=g.categoria_id';
const plano = (v, gasto) => (v ? { valor: v, gasto: r2(gasto), restante: r2(Math.max(0, v - gasto)), excedente: r2(Math.max(0, gasto - v)), excedido: gasto > v } : null);

router.get('/dashboard', w(async (req, res) => {
  const m = okMes(req.query.mes), a = [req.uid, m + '-01', addMes(m, 1) + '-01'], ant = [req.uid, addMes(m, -1) + '-01', m + '-01'];
  const [[cur], [prev], maior, cats, lim, rec, [u]] = await Promise.all([
    q(`select count(*)::int qtd, coalesce(sum(g.valor),0) total from gasto g where ${RNG}`, a),
    q(`select coalesce(sum(g.valor),0) total from gasto g where ${RNG}`, ant),
    q(`${ITEM} where ${RNG} order by g.valor desc, g.id limit 1`, a),
    q(`select c.id, c.nome, sum(g.valor) total from gasto g join categoria c on c.id=g.categoria_id where ${RNG} group by c.id order by total desc`, a),
    q(`select c.nome, c.limite_mensal limite, coalesce(sum(g.valor),0) gasto from categoria c
       left join gasto g on g.categoria_id=c.id and g.data>=$2 and g.data<$3 where c.usuario_id=$1 and c.limite_mensal is not null group by c.id order by c.nome`, a),
    q(`${ITEM} where ${RNG} order by g.data desc, g.id desc limit 3`, a),
    q('select plano_mensal from usuario where id=$1', [req.uid])
  ]);
  res.json({
    navegacao: nav(m), total: cur.total, quantidade: cur.qtd, media_diaria: r2(cur.total / diasDecorridos(m)), dias: diasDecorridos(m),
    variacao_pct: prev.total ? r2(((cur.total - prev.total) / prev.total) * 100) : null,
    plano: plano(u.plano_mensal, cur.total), maior_gasto: maior[0] || null,
    principal_categoria: cats[0] || null,
    por_categoria: cats.map(c => ({ ...c, percentual: pc(c.total, cur.total) })),
    limites: lim.map(l => ({ ...l, percentual: pc(l.gasto, l.limite) })),
    recentes: rec.map(g => ({ ...g, maior: false }))
  });
}));

// Meses anteriores ao atual, com total, quantidade e total por categoria (o mês atual sempre começa do zero).
router.get('/relatorios/historico', w(async (req, res) => {
  const limite = mesAtual() + '-01';
  const meses = await q(`select to_char(g.data,'YYYY-MM') mes, count(*)::int quantidade, sum(g.valor) total from gasto g
    where g.usuario_id=$1 and g.data<$2 group by 1 order by 1 desc limit 24`, [req.uid, limite]);
  const cats = meses.length ? await q(`select to_char(g.data,'YYYY-MM') mes, c.nome, sum(g.valor) total from gasto g join categoria c on c.id=g.categoria_id
    where g.usuario_id=$1 and to_char(g.data,'YYYY-MM') = any($2) group by 1, c.nome order by total desc`, [req.uid, meses.map(m => m.mes)]) : [];
  res.json(meses.map(m => ({ mes: m.mes, rotulo: mesRotulo(m.mes), quantidade: m.quantidade, total: r2(Number(m.total)),
    categorias: cats.filter(c => c.mes === m.mes).map(c => ({ nome: c.nome, total: r2(Number(c.total)), percentual: pc(Number(c.total), Number(m.total)) })) })));
}));

router.get('/relatorios', w(async (req, res) => {
  const m = okMes(req.query.mes), per = ['mensal', 'trimestral', 'anual'].includes(req.query.periodo) ? req.query.periodo : 'mensal';
  const n = { mensal: 1, trimestral: 3, anual: 12 }[per];
  const ms = per === 'anual' ? Array.from({ length: 12 }, (_, i) => m.slice(0, 4) + '-' + String(i + 1).padStart(2, '0')) : Array.from({ length: n }, (_, i) => addMes(m, i - n + 1));
  const ini = ms[0] + '-01', fim = addMes(ms[n - 1], 1) + '-01', a = [req.uid, ini, fim], ant = [req.uid, addMes(ms[0], -n) + '-01', ini];
  const ag = ['dia', 'semana', 'mes', 'categoria'].includes(req.query.agrupar) ? req.query.agrupar : 'categoria';
  const expr = { dia: 'g.data::text', semana: "date_trunc('week', g.data)::date::text", mes: "to_char(g.data,'YYYY-MM')", categoria: 'c.nome' }[ag];
  const evo = per === 'mensal' ? "least((extract(day from g.data)::int - 1) / 7 + 1, 4)::text" : "to_char(g.data,'YYYY-MM')";
  const [[cur], [prev], maior, cats, ev, det, [u], [gm]] = await Promise.all([
    q(`select count(*)::int qtd, coalesce(sum(g.valor),0) total from gasto g where ${RNG}`, a),
    q(`select coalesce(sum(g.valor),0) total from gasto g where ${RNG}`, ant),
    q(`${ITEM} where ${RNG} order by g.valor desc, g.id limit 1`, a),
    q(`select c.nome, sum(g.valor) total from gasto g join categoria c on c.id=g.categoria_id where ${RNG} group by c.id order by total desc`, a),
    q(`select ${evo} k, sum(g.valor) v from gasto g where ${RNG} group by k`, a),
    q(`select ${expr} k, count(*)::int qtd, sum(g.valor) total from gasto g join categoria c on c.id=g.categoria_id where ${RNG} group by k order by ${ag === 'categoria' ? 'total desc' : 'k desc'}`, a),
    q('select plano_mensal from usuario where id=$1', [req.uid]),
    q(`select coalesce(sum(g.valor),0) total from gasto g where ${RNG}`, [req.uid, m + '-01', addMes(m, 1) + '-01'])
  ]);
  const mapa = Object.fromEntries(ev.map(e => [e.k, e.v]));
  const barras = per === 'mensal' ? [1, 2, 3, 4].map(i => ({ rotulo: 'Sem. ' + i, valor: mapa[i] || 0 })) : ms.map(x => ({ rotulo: MN[+x.slice(5) - 1].slice(0, 3), valor: mapa[x] || 0 }));
  const mx = Math.max(...barras.map(b => b.valor), 0), pico = barras.reduce((p, b) => (b.valor > p.valor ? b : p), barras[0]);
  barras.forEach(b => { b.altura = mx ? Math.round((b.valor / mx) * 100) : 0; b.pico = !!mx && b === pico; });
  const dias = per === 'mensal' ? diasDecorridos(m) : n * 30;
  const rot = k => (ag === 'dia' ? fdata(k) : ag === 'semana' ? 'Semana de ' + fdata(k) : ag === 'mes' ? mesRotulo(k) : k);
  res.json({
    navegacao: nav(m), periodo: per, agrupar: ag,
    rotulo: per === 'mensal' ? MN[+m.slice(5) - 1] : per === 'trimestral' ? 'os últimos 3 meses' : m.slice(0, 4),
    rotulo_anterior: per === 'mensal' ? MN[+addMes(m, -1).slice(5) - 1] : per === 'trimestral' ? '3 meses anteriores' : String(+m.slice(0, 4) - 1),
    total: cur.total, quantidade: cur.qtd, total_anterior: prev.total,
    variacao_pct: prev.total ? r2(((cur.total - prev.total) / prev.total) * 100) : null,
    proporcao_atual: Math.min(100, pc(cur.total, Math.max(cur.total, prev.total))),
    maior_gasto: maior[0] ? { ...maior[0], percentual: pc(maior[0].valor, cur.total) } : null,
    ritmo_diario: r2(cur.total / dias),
    evolucao: barras,
    insight: cur.total ? `${pc(pico.valor, cur.total)}% dos gastos se concentraram em ${pico.rotulo}.` : null,
    por_categoria: cats.map(c => ({ ...c, percentual: pc(c.total, cur.total) })),
    detalhamento: det.map(d => ({ rotulo: rot(d.k), quantidade: d.qtd, total: d.total })),
    plano: plano(u.plano_mensal, gm.total)
  });
}));

module.exports = router;
