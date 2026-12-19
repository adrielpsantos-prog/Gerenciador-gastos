const router = require('express').Router();
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const db = require('./db');
const { w, erro, num } = require('./util');
const SEGREDO = process.env.JWT_SECRET || 'dev';
const tent = new Map();
const bloqueado = k => { const a = (tent.get(k) || []).filter(t => Date.now() - t < 9e5); tent.set(k, a); return a.length >= 10; };

function exigir(req, res, next) {
  try { req.uid = jwt.verify(req.cookies.token, SEGREDO).id; next(); }
  catch { res.status(401).json({ erro: 'Não autenticado.' }); }
}
function sessao(res, id, lembrar) {
  const token = jwt.sign({ id }, SEGREDO, { expiresIn: lembrar ? '30d' : '1d' });
  res.cookie('token', token, { httpOnly: true, sameSite: 'lax', ...(lembrar ? { maxAge: 30 * 864e5 } : {}) });
}
const limpa = s => String(s ?? '').trim();

router.post('/register', w(async (req, res) => {
  const { nome, email, senha, confirmar } = req.body;
  if (String(senha ?? '').length < 6) throw erro(400, 'A senha precisa ter ao menos 6 caracteres.');
  if (senha !== confirmar) throw erro(400, 'As senhas não conferem.');
  const r = await db.query('insert into usuario (nome, email, senha_hash) values ($1,$2,$3) returning id, nome, email',
    [limpa(nome), limpa(email).toLowerCase(), await bcrypt.hash(senha, 10)]);
  sessao(res, r.rows[0].id, true);
  res.status(201).json(r.rows[0]);
}));

router.post('/login', w(async (req, res) => {
  const email = limpa(req.body.email).toLowerCase(), k = req.ip + email;
  if (bloqueado(k)) throw erro(429, 'Muitas tentativas. Aguarde alguns minutos.');
  const r = await db.query('select id, nome, email, senha_hash from usuario where email = $1', [email]);
  const u = r.rows[0];
  if (!u || !(await bcrypt.compare(String(req.body.senha ?? ''), u.senha_hash))) {
    tent.get(k).push(Date.now());
    throw erro(401, 'E-mail ou senha incorretos.');
  }
  sessao(res, u.id, !!req.body.lembrar);
  res.json({ id: u.id, nome: u.nome, email: u.email });
}));

router.post('/logout', (req, res) => { res.clearCookie('token'); res.json({ ok: true }); });

router.get('/me', exigir, w(async (req, res) => {
  const r = await db.query('select id, nome, email, plano_mensal from usuario where id = $1', [req.uid]);
  if (!r.rows[0]) throw erro(401, 'Não autenticado.');
  res.json(r.rows[0]);
}));

router.put('/me', exigir, w(async (req, res) => {
  const { nome, email, senha } = req.body;
  if (senha && String(senha).length < 6) throw erro(400, 'A nova senha precisa ter ao menos 6 caracteres.');
  const r = await db.query('update usuario set nome=$1, email=$2, senha_hash=coalesce($3, senha_hash) where id=$4 returning id, nome, email',
    [limpa(nome), limpa(email).toLowerCase(), senha ? await bcrypt.hash(senha, 10) : null, req.uid]);
  res.json(r.rows[0]);
}));

router.put('/plano', exigir, w(async (req, res) => {
  const r = await db.query('update usuario set plano_mensal=$1 where id=$2 returning plano_mensal', [num(req.body.plano_mensal), req.uid]);
  res.json(r.rows[0]);
}));

module.exports = { router, exigir };
