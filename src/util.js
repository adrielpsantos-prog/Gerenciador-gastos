const MN = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DS = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
const hoje = () => new Date().toLocaleDateString('sv');
const mesAtual = () => hoje().slice(0, 7);
const okMes = m => (/^\d{4}-(0[1-9]|1[0-2])$/.test(m || '') ? m : mesAtual());
const addMes = (m, n) => { const [y, x] = m.split('-').map(Number); return new Date(Date.UTC(y, x - 1 + n, 1)).toISOString().slice(0, 7); };
const addDias = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const mesRotulo = m => MN[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
const nav = m => ({ mes: m, rotulo: mesRotulo(m), atual: m === mesAtual(), anterior: addMes(m, -1), proximo: addMes(m, 1) });
const diasNoMes = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate();
const diasDecorridos = m => (m === mesAtual() ? +hoje().slice(8) : diasNoMes(m));
const fdata = d => d.split('-').reverse().join('/');
const r2 = n => Math.round(n * 100) / 100;
const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const erro = (status, msg) => Object.assign(new Error(msg), { status });
const num = v => {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') { if (!Number.isFinite(v)) throw erro(400, 'Número inválido.'); return v; }
  let s = String(v).trim().replace(/\s/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  if (!Number.isFinite(n)) throw erro(400, 'Número inválido: ' + v);
  return n;
};
const rotuloDia = d => {
  const x = new Date(d + 'T12:00:00Z'), lab = `${x.getUTCDate()} de ${MN[x.getUTCMonth()]}`;
  if (d === hoje()) return ['Hoje', `${lab} de ${x.getUTCFullYear()}`];
  if (d === addDias(hoje(), -1)) return ['Ontem', lab];
  return [lab, DS[x.getUTCDay()]];
};
const w = fn => (req, res, next) => fn(req, res).catch(next);
module.exports = { MN, hoje, mesAtual, okMes, addMes, addDias, mesRotulo, nav, diasNoMes, diasDecorridos, fdata, r2, pc, erro, num, rotuloDia, w };
