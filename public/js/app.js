// Front-end "burro": só desenha telas e chama a API. Cálculos, filtros, validações e regras ficam no servidor/banco.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = n => Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fd = i => i.split('-').reverse().join('/');
const COLORS = ['#4ade80', '#fb923c', '#a78bfa', '#38bdf8', '#f472b6', '#facc15', '#2dd4bf', '#f87171', '#94a3b8'];
const CE = { Alimentação: '🍽️', Transporte: '🚗', Educação: '🎓', Lazer: '🎮', Saúde: '❤️', Casa: '🏠', Compras: '🛒', Assinaturas: '📺', Outros: '📦' };
const em = n => CE[n] || '🏷️';
const IC={dashboard:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',gastos:'<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',categorias:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1"/>',historico:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',relatorios:'<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',config:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',sair:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',edit:'<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/>',trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',plus:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',up:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'};
Object.assign(IC,{plus2:'<path d="M12 5v14M5 12h14"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',calendario:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'});
Object.assign(IC,{more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',sol:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',lua:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',check:'<path d="M5 12l5 5L20 7"/>',investimentos:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'});
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const TITLES = { dashboard: 'Início', gastos: 'Gastos', categorias: 'Categorias', historico: 'Histórico', relatorios: 'Relatórios', config: 'Configurações', calendario: 'Calendário', investimentos: 'Investimentos' };
function mesAtual() {
  const d = mes ? new Date(mes + '-02') : new Date();
  return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}
let U = null, META = { formas: [], categorias: [] }, page = 'dashboard', mes = '', rt = 'mensal', ag = 'categoria', gp = 1, hp = 1, FG = { q: '', categoria: '' }, FH = {}, charts = {};
try { const t = localStorage.getItem('tema'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}

async function api(m, u, b) {
  const r = await fetch('/api' + u, { method: m, headers: { 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined });
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (!r.ok) {
    if (r.status === 401 && !u.startsWith('/auth/')) { U = null; authView('login'); }
    throw new Error(d.erro || 'Erro inesperado.');
  }
  return d;
}
const qs = o => Object.entries(o).filter(([, v]) => v !== '' && v != null).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2200); };
let _cf = null;
function ask(msg, ok, yes = 'Excluir') {
  _cf = ok;
  $('#dlg').innerHTML = `<h2>${esc(msg)}</h2><div style="display:flex;gap:10px;justify-content:flex-end;margin-top:18px"><button class="btn o" onclick="$('#dlg').close()">${ok ? 'Cancelar' : 'Fechar'}</button>${ok ? `<button class="btn" style="background:var(--red);color:#fff" onclick="$('#dlg').close();_cf()">${yes}</button>` : ''}</div>`;
  $('#dlg').showModal();
}
const fail = e => toast(e.message);

/* ---------- Autenticação ---------- */
const fld = (l, id, t, ph, i, ac, eye) => `<div class="lr"><label for="${id}">${l}</label></div><div class="fw">${ic(i)}<input id="${id}" type="${t}" placeholder="${ph}" autocomplete="${ac}">${eye ? `<button type="button" class="ey" aria-label="Mostrar ou ocultar senha" onclick="tgl('${id}')">${ic('eye')}</button>` : ''}</div>`;
const tgl = id => { const x = $('#' + id); x.type = x.type === 'password' ? 'text' : 'password'; };
function authShell(inner) {
  const ch = $('#chat'); if (ch) ch.innerHTML = '';
  $('#app').innerHTML = `<div class="au"><div><div class="bdg"><i></i>CONTROLE DE GASTOS PESSOAIS</div><div class="brand"><span class="bx">${ic('up')}</span><span>Smart <b>Budget</b></span></div>${inner}</div></div>`;
}
function authView(mode, err = '') {
  const reg = mode === 'reg', E = `<p class="err" role="alert" style="text-align:left;margin:10px 0 0">${esc(err)}</p>`;
  if (reg) return authShell(`<h1 class="wl">Criar conta</h1><p class="k tg">Leva menos de um minuto para começar.</p><div class="fm">${fld('Nome', 'n', 'text', 'Seu nome', 'up', 'name')}${fld('E-mail', 'e', 'email', 'seu@email.com', 'mail', 'email')}${fld('Senha', 'p', 'password', 'Mínimo de 6 caracteres', 'lock', 'new-password', 1)}${fld('Confirmar senha', 'p2', 'password', 'Repita a senha', 'lock', 'new-password')}${E}</div><button class="btn go" onclick="doAuth(true)">Criar conta ${ic('arrow')}</button><div class="nw"><div><b>Já tem conta?</b></div><a href="#" onclick="authView('login');return false">Entrar ›</a></div>`);
  authShell(`<h1 class="wl">Bem-vindo</h1><p class="k tg">Registre seus gastos, veja para onde o dinheiro vai e acompanhe seu orçamento mensal.</p><div class="fm">${fld('E-mail', 'e', 'email', 'seu@email.com', 'mail', 'email')}${fld('Senha', 'p', 'password', 'Sua senha', 'lock', 'current-password', 1)}${E}<label class="ck"><input type="checkbox" id="rm" checked>Lembrar deste dispositivo por 30 dias</label></div><button class="btn go" onclick="doAuth(false)">Acessar Plataforma ${ic('arrow')}</button><div class="nw"><div><b>Novo por aqui?</b><br><span class="k">Crie sua conta e comece a registrar</span></div><a href="#" onclick="authView('reg');return false">Criar conta ›</a></div>`);
}
async function doAuth(reg) {
  try {
    const b = reg ? { nome: $('#n').value, email: $('#e').value, senha: $('#p').value, confirmar: $('#p2').value } : { email: $('#e').value, senha: $('#p').value, lembrar: $('#rm').checked };
    U = await api('POST', reg ? '/auth/register' : '/auth/login', b);
    page = 'dashboard'; mes = ''; await boot();
  } catch (e) { authView(reg ? 'reg' : 'login', e.message); }
}
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest && e.target.closest('.au')) { const b = $('.go'); b && b.click(); } });
const logout = async () => { await api('POST', '/auth/logout').catch(() => {}); U = null; authView('login'); };
async function boot() { META = await api('GET', '/meta'); render(); }

/* ---------- Estrutura ---------- */
function render() {
  const tn = (k, t) => `<button class="tn ${page === k ? 'on' : ''}" onclick="go('${k}')">${t}</button>`;
  const bn = (k, t) => `<button class="bi ${page === k ? 'on' : ''}" onclick="go('${k}')">${ic(k)}<span>${t}</span></button>`;
  const ini = U.nome.trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase() || 'G';
  $('#app').innerHTML = `<div class="shell">
<header class="tb"><div class="tb-in">
  <button class="tb-logo" onclick="go('dashboard')"><span class="tb-bx">${ic('up')}</span><span>Smart <b>Budget</b></span></button>
  <nav class="tb-nav" aria-label="Navegação principal">${tn('dashboard', 'Início')}${tn('calendario', 'Calendário')}${tn('relatorios', 'Relatórios')}${tn('investimentos', 'Investimentos')}${tn('categorias', 'Categorias')}${tn('config', 'Configurações')}</nav>
  <div class="tb-r">
    ${CAN_ADD.includes(page) ? `<button class="tb-add" onclick="gForm()">${ic('plus2')} Novo gasto</button>` : ''}
    <div class="tb-user"><b>${esc(U.nome)}</b><small>Conta pessoal</small></div>
    <button class="ib tb-theme" title="Alternar tema" aria-label="Alternar tema claro e escuro" onclick="toggleTema()">${ic(document.documentElement.dataset.theme === 'light' ? 'lua' : 'sol')}</button>
    <button class="tb-av" aria-label="Abrir configurações" onclick="go('config')">${esc(ini)}</button>
    <button class="ib" title="Sair" aria-label="Sair" onclick="logout()">${ic('sair')}</button>
  </div>
</div></header>
<main id="main" class="wrap"><div class="emp">Carregando…</div></main>
</div>
<nav class="bn"><div>${bn('dashboard', 'Início')}${bn('calendario', 'Agenda')}<button class="fab ${CAN_ADD.includes(page) ? '' : 'off'}" aria-label="Novo gasto" onclick="gForm()">${ic('plus2')}</button>${bn('investimentos', 'Invest.')}<button class="bi ${['relatorios', 'categorias', 'config'].includes(page) ? 'on' : ''}" aria-label="Mais opções" onclick="maisAbrir()">${ic('more')}<span>Mais</span></button></div></nav>`;
  view();
  chatDraw();
}
async function view() {
  try { await ({ dashboard, gastos, categorias, historico, relatorios, config, calendario, investimentos })[page](); }
  catch (e) { const m = $('#main'); if (m) m.innerHTML = `<div class="emp">${esc(e.message)}</div>`; }
}
const go = p => { page = p; gp = 1; hp = 1; render(); scrollTo(0, 0); };
const setMes = m => { mes = m; gp = 1; const el = document.querySelector('.top-mes'); if (el) el.innerHTML = `${ic('historico')} ${mesAtual()}`; view(); };
const monthNav = n => { mes = n.mes; return `<div class="mn"><button class="ib" aria-label="Mês anterior" onclick="setMes('${n.anterior}')">‹</button><b>${esc(n.rotulo)}${n.atual ? ' <span class="atu">Atual</span>' : ''}</b><button class="ib" aria-label="Próximo mês" onclick="setMes('${n.proximo}')">›</button></div>`; };
const kpr = (i, c, l, v, pl) => `<div class="card kp" style="margin-top:12px"><div class="it" style="--c:${c}">${ic(i)}</div><div style="flex:1;min-width:0"><div class="k">${l}</div><div class="v s">${v}</div></div>${pl ? `<span class="pill">${pl}</span>` : ''}</div>`;
const exRow = g => `<div class="ex ${g.maior ? 'hl' : ''}"><div class="ci">${em(g.categoria_nome)}</div><div><div><b>${esc(g.descricao)}</b> - ${esc(g.forma_pagamento)}${g.cartao_apelido ? ' · ' + esc(g.cartao_apelido) : ''}</div><div class="k">${fd(g.data)} • ${esc(g.categoria_nome)}</div>${g.maior ? '<span class="pill r">Maior gasto do mês</span>' : ''}</div><div class="amt">- ${brl(g.valor)}</div><button class="ib" title="Editar" aria-label="Editar" onclick="gForm(${g.id})">${ic('edit')}</button><button class="ib" title="Excluir" aria-label="Excluir" onclick="delG(${g.id})">${ic('trash')}</button></div>`;
const dn = (id, t) => `<div class="cv" style="height:220px"><canvas id="${id}"></canvas><div class="ctr"><div><span class="k">TOTAL</span><br><b style="font-size:20px">${brl(t)}</b></div></div></div>`;
function dnc(id, s) {
  if (!window.Chart) return; if (charts[id]) charts[id].destroy();
  charts[id] = new Chart($('#' + id), { type: 'doughnut', data: { labels: s.map(x => x.nome), datasets: [{ data: s.map(x => x.total), backgroundColor: COLORS, borderWidth: 0 }] }, options: { responsive: true, maintainAspectRatio: false, cutout: '74%', plugins: { legend: { display: false } } } });
}
const lgd = s => s.map((x, i) => `<div class="lg"><span><i class="dot" style="background:${COLORS[i % 9]}"></i>${esc(x.nome)} <span class="k">${x.percentual}%</span></span><b>${brl(x.total)}</b></div>`).join('');
const varPill = v => v == null ? '' : `<span class="pill ${v > 0 ? 'r' : ''}">${v > 0 ? '↑' : '↓'} ${Math.abs(v)}%</span>`;

/* ---------- Dashboard ---------- */
async function dashboard() {
  const d = await api('GET', '/dashboard?' + qs({ mes })), p = d.plano, m = d.maior_gasto, pc = d.principal_categoria;

  // Helper: card de stat 2x2
  const sc = (iconBg, iconColor, iconName, label, value, sub, badge = '') =>
    `<div class="stat-card">
      <div class="stat-top">
        <div class="stat-icon" style="background:${iconBg};color:${iconColor}">${ic(iconName)}</div>
        ${badge ? `<span class="stat-badge" style="background:${iconBg};color:${iconColor}">${badge}</span>` : ''}
      </div>
      <div class="stat-label">${label}</div>
      <div class="stat-value">${value}</div>
      <div class="stat-sub">${sub}</div>
    </div>`;

  const vBadge = v => v == null ? '' : `${v > 0 ? '↑' : '↓'} ${Math.abs(v)}%`;
  const orcSub = p ? (p.excedido ? `<span style="color:var(--red)">Acima em ${brl(p.excedente)}</span>` : `${Math.round((p.restante / p.valor) * 100)}% ainda disponível`) : 'Defina um plano em Relatórios';

  $('#main').innerHTML = phead('Visão geral', 'Seu dinheiro, em perspectiva.', 'Acompanhe seu mês e tome decisões com tranquilidade.', monthNav(d.navegacao)) + orcCard(p)
    + `<div class="stat-grid">
        ${sc('var(--acc-bg)', 'var(--acc)', 'gastos', 'Gasto no mês', brl(d.total), d.quantidade + ' despesa(s) no mês')}
        ${sc('var(--blue-bg)', 'var(--blue)', 'calendario', 'Média diária', brl(d.media_diaria), d.dias + ' dias do mês')}
        ${sc('var(--purple-bg)', 'var(--purple)', 'investimentos', 'Orçamento disponível', p ? brl(p.restante) : '—', orcSub)}
        ${sc('var(--red-bg)', 'var(--red)', 'up', 'Maior gasto', m ? brl(m.valor) : '—', m ? esc(m.descricao) : 'Sem gastos')}
      </div>`
    + `<div class="card"><h2>Distribuição de Gastos</h2><div class="k" style="margin-bottom:14px">Visão percentual por categoria</div>${d.quantidade ? dn('c1', d.total) + lgd(d.por_categoria) : '<div class="emp">Sem gastos neste mês.</div>'}</div>`
    + `<div class="card" style="margin-top:16px"><h2>Limites de Categorias</h2><div class="k" style="margin-bottom:12px">Acompanhamento dos tetos mensais</div>${d.limites.length ? d.limites.map((l, i) => `<div style="margin-bottom:14px"><div class="lg" style="padding:0;border:0"><span>${em(l.nome)} ${esc(l.nome)}</span><b>${brl(l.gasto)} <span class="k" style="color:${l.percentual >= 100 ? 'var(--red)' : 'var(--acc)'}">${l.percentual}%</span></b></div><div class="pr"><i style="width:${Math.min(100, l.percentual)}%;background:${l.percentual >= 100 ? 'var(--red)' : COLORS[i % 9]}"></i></div></div>`).join('') : '<div class="emp" style="padding:10px">Defina um limite mensal ao criar ou editar uma categoria.</div>'}</div>`
    + `<div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:16px"><h2 style="margin:0">Despesas Recentes</h2><a href="#" class="fg" onclick="go('relatorios');return false">Ver todas →</a></div>${d.recentes.length ? d.recentes.map(exRow).join('') : '<div class="emp">Nenhum gasto registrado.</div>'}</div>`;

  if (d.quantidade) dnc('c1', d.por_categoria);
}

/* ---------- Gastos e Histórico (lista vinda pronta do servidor) ---------- */
const lista = (d, pg, fn) => (d.itens.length ? [...new Set(d.itens.map(g => g.data))].map(dia => { const it = d.itens.filter(g => g.data === dia), f = it[0]; return `<div class="dh"><div><b>${esc(f.dia_titulo)}</b> <span class="k">${esc(f.dia_sub)}</span></div><span class="pill r">${brl(f.total_dia)}</span></div>` + it.map(exRow).join(''); }).join('') : '<div class="emp">Nenhum gasto encontrado.</div>')
  + `<div class="pgn" style="border:0;margin-top:8px"><button class="btn o s" ${pg > 1 ? '' : 'disabled'} onclick="${fn}(${pg - 1})">‹ Anterior</button><span>${pg} / ${d.paginas}</span><button class="btn o s" ${pg < d.paginas ? '' : 'disabled'} onclick="${fn}(${pg + 1})">Próximo ›</button></div>`;
let tmr;
async function gastos() {
  const d = await api('GET', '/gastos?' + qs({ mes, q: FG.q, categoria: FG.categoria, pagina: gp })), r = d.resumo;
  $('#main').innerHTML = monthNav(d.navegacao) + `<div class="card hero"><div class="row" style="justify-content:space-between"><span class="k">EXTRATO MENSAL</span><span class="pill">${esc(d.navegacao.rotulo)}</span></div><div class="k" style="margin-top:8px">Total deste mês</div><div class="row" style="justify-content:space-between"><div class="big" style="color:var(--red)">${brl(r.total)}</div><span class="pill">${r.quantidade} lançamentos</span></div><div class="k" style="margin-top:8px">Média diária: ${brl(r.media_diaria)}</div></div>
  <div class="row" style="margin-top:14px"><input id="q" placeholder="Buscar por descrição" aria-label="Buscar" value="${esc(FG.q)}" oninput="FG.q=this.value;gp=1;clearTimeout(tmr);tmr=setTimeout(resG,250)"><button class="btn o" style="flex:none" onclick="go('historico')">Histórico</button></div><div id="res"></div>`;
  $('#res').innerHTML = gBody(d);
}
const gBody = d => `<div class="chips"><button class="chip ${FG.categoria ? '' : 'on'}" onclick="FG.categoria='';gp=1;resG()">Todos (${d.resumo.quantidade})</button>${d.categorias_mes.map(c => `<button class="chip ${FG.categoria == c.id ? 'on' : ''}" onclick="FG.categoria=${c.id};gp=1;resG()">${esc(c.nome)}</button>`).join('')}</div><button class="btn" style="width:100%;height:48px" onclick="gForm()">${ic('plus')}Adicionar Despesa</button>` + lista(d, gp, 'gPag');
async function resG() { try { const d = await api('GET', '/gastos?' + qs({ mes, q: FG.q, categoria: FG.categoria, pagina: gp })); $('#res').innerHTML = gBody(d); } catch (e) { fail(e); } }
const gPag = n => { gp = n; resG(); };
async function historico() {
  const f = (k, t, ty) => `<label>${t}<input type="${ty}" id="h_${k}" value="${esc(FH[k] || '')}"></label>`;
  $('#main').innerHTML = `<div class="hd"><h1>Histórico</h1></div><div class="card" style="margin-bottom:16px"><div class="fl">${f('de', 'De', 'date')}${f('ate', 'Até', 'date')}${f('min', 'Valor mínimo', 'number')}${f('max', 'Valor máximo', 'number')}</div><div class="fl">${f('q', 'Descrição', 'text')}<label>Categoria<select id="h_categoria"><option value="">Todas</option>${META.categorias.map(c => `<option value="${c.id}" ${FH.categoria == c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label><label>Pagamento<select id="h_forma"><option value="">Todas</option>${META.formas.map(x => `<option ${FH.forma === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div><div class="fl"><button class="btn" onclick="hFiltrar()">Filtrar</button><button class="btn o" onclick="FH={};hp=1;historico()">Limpar filtros</button></div></div><div id="res"></div>`;
  await resH();
}
async function hFiltrar() { FH = {}; ['de', 'ate', 'min', 'max', 'q', 'categoria', 'forma'].forEach(k => FH[k] = $('#h_' + k).value); hp = 1; await resH(); }
async function resH() { try { const d = await api('GET', '/gastos?' + qs({ ...FH, pagina: hp, limite: 15 })); $('#res').innerHTML = `<p class="k">${d.total_itens} gasto(s) encontrado(s)</p>` + lista(d, hp, 'hPag'); } catch (e) { fail(e); } }
const hPag = n => { hp = n; resH(); };

/* ---------- Formulário de gasto ---------- */
const pickC = id => { $('#gc').value = id; document.querySelectorAll('.cb').forEach(b => b.classList.toggle('on', b.dataset.c == id)); };
async function gForm(id) {
  try {
    const cts = await api('GET', '/cartoes');
    const g = id ? await api('GET', '/gastos/' + id) : { descricao: '', valor: '', categoria_id: (META.categorias[0] || {}).id || '', data: new Date().toLocaleDateString('sv'), forma_pagamento: 'Pix', observacao: '', cartao_id: '' };
    $('#dlg').innerHTML = `<div class="row" style="justify-content:space-between"><div><div class="k">${id ? 'EDITAR REGISTRO' : 'NOVO REGISTRO'}</div><h2 style="font-size:22px;margin:0">${id ? 'Editar Gasto' : 'Adicionar Novo Gasto'}</h2></div><button class="ib" aria-label="Fechar" style="font-size:22px" onclick="$('#dlg').close()">✕</button></div>
    <div class="card vbig" style="margin:14px 0"><div class="k" style="text-align:left">VALOR DA OPERAÇÃO</div><div class="row" style="justify-content:center"><span class="k" style="font-size:24px">R$</span><input id="gv" inputmode="decimal" placeholder="0,00" aria-label="Valor" value="${g.valor === '' ? '' : String(g.valor).replace('.', ',')}"></div></div>
    <label>Descrição / Estabelecimento<input id="gd" value="${esc(g.descricao)}" placeholder="Ex: Supermercado, Uber, Almoço"></label>
    <div class="k" style="margin-bottom:6px">Categoria</div><div class="cg">${META.categorias.map(c => `<button type="button" class="cb ${c.id == g.categoria_id ? 'on' : ''}" data-c="${c.id}" onclick="pickC(${c.id})"><span class="ci">${em(c.nome)}</span>${esc(c.nome)}</button>`).join('')}</div><input type="hidden" id="gc" value="${g.categoria_id}">
    <label style="margin-top:14px">Forma de pagamento<select id="gf">${META.formas.map(x => `<option ${x === g.forma_pagamento ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label>Cartão (opcional)<select id="gk"><option value="">Nenhum</option>${cts.map(c => `<option value="${c.id}" ${c.id == g.cartao_id ? 'selected' : ''}>${esc(c.apelido)} •••• ${esc(c.final_cartao)}</option>`).join('')}</select></label>
    <label>Data<input id="gt" type="date" value="${g.data}"></label>
    <label>Observação (opcional)<textarea id="go" rows="2">${esc(g.observacao)}</textarea></label>
    <p class="err" id="ge" role="alert"></p><button class="btn" style="width:100%;height:50px" onclick="saveG(${id || 'null'})">✓ Salvar Despesa</button>`;
    $('#dlg').showModal();
  } catch (e) { fail(e); }
}
async function saveG(id) {
  const b = { valor: $('#gv').value, descricao: $('#gd').value, categoria_id: $('#gc').value, data: $('#gt').value, forma_pagamento: $('#gf').value, observacao: $('#go').value, cartao_id: $('#gk').value };
  try { await (id ? api('PUT', '/gastos/' + id, b) : api('POST', '/gastos', b)); $('#dlg').close(); toast('Gasto salvo'); view(); }
  catch (e) { $('#ge').textContent = e.message; }
}
const delG = id => ask('Excluir este gasto?', async () => { try { await api('DELETE', '/gastos/' + id); toast('Gasto excluído'); view(); } catch (e) { fail(e); } });

/* ---------- Categorias ---------- */
async function categorias() {
  const cs = await api('GET', '/categorias');
  $('#main').innerHTML = `<div class="hd"><h1>Categorias</h1><button class="btn" onclick="cForm()">+ Nova categoria</button></div>` + (cs.length ? cs.map(c => `<div class="ex"><div class="ci">${em(c.nome)}</div><div><b>${esc(c.nome)}</b><div class="k">${esc(c.descricao)}${c.limite_mensal ? ' · limite ' + brl(c.limite_mensal) : ''}</div><div class="k">${c.quantidade} gasto(s) · ${brl(c.total)}</div></div><button class="ib" aria-label="Editar" onclick='cForm(${JSON.stringify(c).replace(/'/g, '&#39;')})'>${ic('edit')}</button><button class="ib" aria-label="Excluir" onclick="delC(${c.id})">${ic('trash')}</button></div>`).join('') : '<div class="emp">Nenhuma categoria. Crie a primeira.</div>');
}
function cForm(c) {
  c = c || { nome: '', descricao: '', limite_mensal: '' };
  $('#dlg').innerHTML = `<h2>${c.id ? 'Editar categoria' : 'Nova categoria'}</h2><label>Nome<input id="cn" value="${esc(c.nome)}"></label><label>Descrição<input id="cd" value="${esc(c.descricao)}"></label><label>Limite mensal em R$ (opcional)<input id="cl" inputmode="decimal" value="${c.limite_mensal ? String(c.limite_mensal).replace('.', ',') : ''}" placeholder="600,00"></label><p class="err" id="ce" role="alert"></p><div style="display:flex;gap:10px;justify-content:flex-end"><button class="btn o" onclick="$('#dlg').close()">Cancelar</button><button class="btn" onclick="saveC(${c.id || 'null'})">Salvar categoria</button></div>`;
  $('#dlg').showModal();
}
async function saveC(id) {
  const b = { nome: $('#cn').value, descricao: $('#cd').value, limite_mensal: $('#cl').value };
  try { await (id ? api('PUT', '/categorias/' + id, b) : api('POST', '/categorias', b)); META = await api('GET', '/meta'); $('#dlg').close(); toast('Categoria salva'); view(); }
  catch (e) { $('#ce').textContent = e.message; }
}
const delC = id => ask('Excluir esta categoria?', async () => { try { await api('DELETE', '/categorias/' + id); META = await api('GET', '/meta'); toast('Categoria excluída'); view(); } catch (e) { ask(e.message, null); } });

/* ---------- Relatórios ---------- */
async function relatorios() {
  const d = await api('GET', '/relatorios?' + qs({ mes, periodo: rt, agrupar: ag })), mx = d.maior_gasto, p = d.plano;
  const hist = await api('GET', '/relatorios/historico');
  $('#main').innerHTML = `<div class="seg">${[['mensal', 'Mensal'], ['trimestral', 'Trimestral'], ['anual', 'Anual']].map(([k, x]) => `<button class="${rt === k ? 'on' : ''}" onclick="rt='${k}';view()">${x}</button>`).join('')}</div>` + monthNav(d.navegacao)
    + `<div class="card hero"><div class="row" style="justify-content:space-between"><span class="k">QUANTO VOCÊ GASTOU?</span>${varPill(d.variacao_pct)}</div><div class="big" style="margin:6px 0">${brl(d.total)} <span class="k" style="font-size:14px;font-weight:400">em ${esc(d.rotulo)}</span></div><div class="card" style="background:var(--bg);padding:12px"><div class="lg" style="padding:0"><span>Comparativo com ${esc(d.rotulo_anterior)}</span><b>${brl(d.total_anterior)}</b></div><div class="pr"><i style="width:${d.proporcao_atual}%;background:${d.total > d.total_anterior ? 'var(--red)' : 'var(--acc)'}"></i></div><div class="k" style="margin-top:6px">${d.total_anterior ? (d.total > d.total_anterior ? `+${brl(d.total - d.total_anterior)} a mais que o período anterior` : `${brl(d.total_anterior - d.total)} a menos que o período anterior`) : 'Sem dados do período anterior'}</div></div></div>`
    + historicoHtml(hist)
    + `<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><span class="k">MAIOR GASTO DO PERÍODO</span>${mx ? `<span class="pill">${mx.percentual}% do total</span>` : ''}</div>${mx ? `<div style="font-size:18px;font-weight:700">${esc(mx.descricao)}</div><div class="big" style="color:var(--acc)">${brl(mx.valor)}</div><div class="k">${esc(mx.categoria_nome)} · ${fd(mx.data)}</div>` : '<div class="emp">Sem gastos no período.</div>'}</div>`
    + kpr('historico', '#38bdf8', 'RITMO DE CONSUMO DIÁRIO', `${brl(d.ritmo_diario)} <span class="k" style="font-size:13px">/ dia</span>`, d.quantidade + ' gastos')
    + `<div class="card" style="margin-top:16px"><span class="k">LINHA DO TEMPO</span><h2 style="margin:0">Evolução dos Gastos</h2><div class="bars" style="margin-top:14px">${d.evolucao.map(b => `<div><span class="k">${b.valor ? brl(b.valor).replace(',00', '') : ''}</span><i style="height:${Math.round(b.altura * 1.1)}px;background:${b.pico ? '#fda4af' : 'var(--line)'}"></i><b>${esc(b.rotulo)}</b></div>`).join('')}</div>${d.insight ? `<div class="k" style="margin-top:14px;padding:10px;background:var(--bg);border-radius:10px">💡 ${esc(d.insight)}</div>` : ''}</div>`
    + `<div class="card" style="margin-top:16px"><span class="k">ALOCAÇÃO DE RECURSOS</span><h2 style="margin:0">Onde você está gastando?</h2>${d.total ? dn('c3', d.total) + lgd(d.por_categoria) : '<div class="emp">Sem gastos no período.</div>'}</div>`
    + `<div class="card" style="margin-top:16px"><h2>Plano mensal</h2><div class="fl" style="align-items:flex-end"><label>Limite de gastos do mês (R$)<input id="pl" inputmode="decimal" value="${p ? String(p.valor).replace('.', ',') : ''}" placeholder="1500,00"></label><button class="btn" style="flex:0 0 auto" onclick="setPlano()">Salvar plano</button></div>${p ? `<div class="k">Gasto em ${esc(d.navegacao.rotulo)}: ${brl(p.gasto)} de ${brl(p.valor)} · ${p.excedido ? `<span style="color:var(--red)">acima em ${brl(p.excedente)}</span>` : 'restam ' + brl(p.restante)}</div><div class="pr" style="height:10px"><i style="width:${Math.min(100, Math.round(p.gasto / p.valor * 100))}%;background:${p.excedido ? 'var(--red)' : 'var(--acc)'}"></i></div>` : '<p class="k" style="margin:0">Defina quanto pretende gastar por mês.</p>'}</div>`
    + `<div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0">Detalhamento</h2><select style="width:auto" onchange="ag=this.value;view()">${[['dia', 'Por dia'], ['semana', 'Por semana'], ['mes', 'Por mês'], ['categoria', 'Por categoria']].map(([k, x]) => `<option value="${k}" ${k === d.agrupar ? 'selected' : ''}>${x}</option>`).join('')}</select></div>${d.detalhamento.length ? d.detalhamento.map(x => `<div class="lg"><span>${esc(x.rotulo)} <span class="k">${x.quantidade} gasto(s)</span></span><b>${brl(x.total)}</b></div>`).join('') : '<div class="emp">Sem dados.</div>'}</div>`;
  $('#main').insertAdjacentHTML('beforeend', despesasHtml());
  resG();
  if (d.total) dnc('c3', d.por_categoria);
}
async function setPlano() { try { const r = await api('PUT', '/auth/plano', { plano_mensal: $('#pl').value }); toast(r.plano_mensal ? 'Plano mensal salvo' : 'Plano mensal removido'); view(); } catch (e) { fail(e); } }

/* ---------- Configurações ---------- */
async function config() {
  const u = await api('GET', '/auth/me'); let t = ''; try { t = localStorage.getItem('tema') || ''; } catch (e) {}
  $('#main').innerHTML = `<div class="grid g2"><div class="card"><h2>Seus dados</h2><label>Nome<input id="sn" value="${esc(u.nome)}"></label><label>E-mail<input id="se" type="email" value="${esc(u.email)}"></label><label>Nova senha (opcional)<input id="sp" type="password" autocomplete="new-password"></label><p class="err" id="sr" role="alert"></p><button class="btn" onclick="saveU()">Salvar alterações</button></div>
  <div class="card"><h2>Aparência</h2><label>Tema<select onchange="setTema(this.value)"><option value="dark" ${t === 'light' ? '' : 'selected'}>Escuro</option><option value="light" ${t === 'light' ? 'selected' : ''}>Claro</option></select></label><button class="btn o" onclick="logout()">Sair da conta</button></div></div>`;
}
const setTema = v => { document.documentElement.dataset.theme = v || 'dark'; try { localStorage.setItem('tema', v || 'dark'); } catch (e) {} };
const toggleTema = () => { setTema(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'); render(); };
async function saveU() { try { U = await api('PUT', '/auth/me', { nome: $('#sn').value, email: $('#se').value, senha: $('#sp').value }); toast('Alterações salvas'); render(); } catch (e) { $('#sr').textContent = e.message; } }

/* ---------- Calendário ---------- */
async function calendario() {
  const mesStr = mes || new Date().toISOString().slice(0, 7);
  const [ano, mesNum] = mesStr.split('-').map(Number);

  // Busca todos os gastos do mês
  const d = await api('GET', '/gastos?' + qs({ mes: mesStr, limite: 300 }));

  // Agrupa por dia
  const porDia = {};
  d.itens.forEach(g => {
    if (!porDia[g.data]) porDia[g.data] = { itens: [], total: 0 };
    porDia[g.data].itens.push(g);
    porDia[g.data].total += Number(g.valor);
  });

  const primeiroDia = new Date(ano, mesNum - 1, 1).getDay();
  const diasNoMes   = new Date(ano, mesNum, 0).getDate();
  const hoje        = new Date().toISOString().slice(0, 10);
  const semana      = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  // Células do calendário
  let cells = '';
  for (let i = 0; i < primeiroDia; i++) cells += `<div class="cal-day empty"></div>`;
  for (let dia = 1; dia <= diasNoMes; dia++) {
    const dt   = `${ano}-${String(mesNum).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;
    const info = porDia[dt];
    const cls  = ['cal-day', info ? 'has-exp' : '', dt === hoje ? 'today' : ''].filter(Boolean).join(' ');
    cells += `<div class="${cls}" onclick="calDia('${dt}')">
      <span class="cal-num">${dia}</span>
      ${info ? `<span class="cal-val">${brl(info.total)}</span><span class="cal-cnt">${info.itens.length} gasto${info.itens.length > 1 ? 's' : ''}</span>` : ''}
    </div>`;
  }

  // Total do mês
  const totalMes = Object.values(porDia).reduce((s, v) => s + v.total, 0);
  const diasComGasto = Object.keys(porDia).length;

  $('#main').innerHTML = monthNav(d.navegacao)
    + `<div class="cal-resumo">
        <div class="stat-card" style="flex:1">
          <div class="stat-top"><div class="stat-icon" style="background:var(--acc-bg);color:var(--acc)">${ic('gastos')}</div></div>
          <div class="stat-label">Total no mês</div>
          <div class="stat-value">${brl(totalMes)}</div>
          <div class="stat-sub">${diasComGasto} dia(s) com gastos</div>
        </div>
        <div class="stat-card" style="flex:1">
          <div class="stat-top"><div class="stat-icon" style="background:var(--blue-bg);color:var(--blue)">${ic('historico')}</div></div>
          <div class="stat-label">Média por dia com gasto</div>
          <div class="stat-value">${diasComGasto ? brl(totalMes / diasComGasto) : '—'}</div>
          <div class="stat-sub">${d.itens.length} lançamentos no total</div>
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="cal-week">${semana.map(s => `<div class="cal-wname">${s}</div>`).join('')}</div>
        <div class="cal-grid">${cells}</div>
        <div class="cal-legenda"><span class="cal-leg-item"><i style="background:var(--acc)"></i> Dia com gastos</span><span class="cal-leg-item"><i style="background:var(--blue);border-radius:50%"></i> Hoje</span></div>
      </div>
      <div id="cal-detalhe"></div>`;
}

function calDia(dt) {
  // Destaca o dia selecionado
  document.querySelectorAll('.cal-day').forEach(el => el.classList.remove('selected'));
  const sel = document.querySelector(`.cal-day[onclick="calDia('${dt}')"]`);
  if (sel) sel.classList.add('selected');

  const det = $('#cal-detalhe');
  if (!det) return;
  det.innerHTML = `<div class="emp">Carregando…</div>`;

  api('GET', '/gastos?' + qs({ de: dt, ate: dt, limite: 50 }))
    .then(d => {
      if (!d.itens.length) {
        det.innerHTML = `<div class="card" style="margin-top:16px"><div class="emp">Nenhum gasto em ${fd(dt)}.</div></div>`;
        return;
      }
      const total = d.itens.reduce((s, g) => s + Number(g.valor), 0);
      det.innerHTML = `<div class="card" style="margin-top:16px">
        <div class="row" style="justify-content:space-between;margin-bottom:16px">
          <h2 style="margin:0">${fd(dt)}</h2>
          <span class="pill r">${brl(total)}</span>
        </div>
        ${d.itens.map(exRow).join('')}
      </div>`;
    })
    .catch(fail);
}

/* ---------- Novidades: orçamento, cartões, histórico, investimentos e assistente ---------- */
const CAN_ADD = ['dashboard', 'calendario', 'relatorios'];
function maisAbrir() {
  const it = (k, t) => `<button class="more-it ${page === k ? 'on' : ''}" onclick="$('#dlg').close();go('${k}')">${ic(k)}<span>${t}</span></button>`;
  $('#dlg').innerHTML = `<h2>Mais opções</h2><div class="more-list">${it('relatorios', 'Relatórios')}${it('categorias', 'Categorias')}${it('config', 'Configurações')}</div><button class="btn o" style="width:100%;margin-top:12px" onclick="$('#dlg').close()">Fechar</button>`;
  $('#dlg').showModal();
}
const mesHoje = () => new Date().toLocaleDateString('sv').slice(0, 7);

const phead = (eyebrow, title, sub, right = '') => `<div class="ph"><div><p class="eb">${eyebrow}</p><h2 class="pt">${title}</h2><p class="ps">${sub}</p></div>${right}</div>`;
const orcCard = p => {
  const pct = p ? Math.min(100, Math.round((p.gasto / p.valor) * 100)) : 0;
  return `<div class="card orc"><div class="orc-top"><div><div class="orc-l">Orçamento mensal (seu salário)</div><div class="big">${p ? brl(p.valor) : '—'}</div><button class="lnk" onclick="planoForm(${p ? p.valor : 0})">Editar salário / orçamento</button></div><span class="orc-ic">${ic('config')}</span></div>
  ${p ? `<div class="orc-bar"><div class="row" style="justify-content:space-between"><span class="orc-l">${brl(p.gasto)} utilizados</span><b style="color:${p.excedido ? 'var(--red)' : 'var(--acc)'}">${pct}%</b></div><div class="pr"><i style="width:${pct}%;background:${p.excedido ? 'var(--red)' : 'var(--acc)'}"></i></div><div class="orc-ok"><span class="orc-ck" style="${p.excedido ? 'color:var(--red);background:var(--red-bg)' : ''}">${ic('check')}</span>${p.excedido ? `<span>Você passou do orçamento em <b style="color:var(--red)">${brl(p.excedente)}</b></span>` : `<span>Você ainda tem <b>${brl(p.restante)}</b> disponíveis</span>`}</div></div>` : '<p class="orc-l" style="margin:22px 0 0">Defina seu salário ou limite mensal para acompanhar quanto já gastou.</p>'}</div>`;
};
function planoForm(v) {
  $('#dlg').innerHTML = `<h2>Orçamento mensal (seu salário)</h2><label>Valor em R$<input id="pv" inputmode="decimal" value="${v ? String(v).replace('.', ',') : ''}" placeholder="5.000,00"></label><p class="err" id="pe" role="alert"></p><div style="display:flex;gap:10px;justify-content:flex-end"><button class="btn o" onclick="$('#dlg').close()">Cancelar</button><button class="btn" onclick="savePlano()">Salvar</button></div>`;
  $('#dlg').showModal();
}
async function savePlano() {
  try { await api('PUT', '/auth/plano', { plano_mensal: $('#pv').value }); $('#dlg').close(); toast('Orçamento salvo'); view(); }
  catch (e) { $('#pe').textContent = e.message; }
}

/* Histórico de meses (o mês atual sempre começa do zero) */
const historicoHtml = hist => `<div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:12px"><div><span class="k">HISTÓRICO</span><h2 style="margin:0">Meses anteriores</h2></div>${hist.length ? '<button class="btn o s" onclick="limparHist()">Limpar histórico</button>' : ''}</div>${hist.length ? `<div class="cgrid">${hist.map(m => `<div class="cc"><div class="row" style="justify-content:space-between"><b>${esc(m.rotulo)}</b><b>${brl(m.total)}</b></div><div class="k">${m.quantidade} gasto(s)</div>${m.categorias.map((c, i) => `<div style="margin-top:8px"><div class="lg" style="padding:0;border:0"><span class="k">${esc(c.nome)}</span><span class="k">${brl(c.total)}</span></div><div class="pr"><i style="width:${c.percentual}%;background:${COLORS[i % 9]}"></i></div></div>`).join('')}<button class="btn o s" style="margin-top:10px" onclick="delMes('${m.mes}','${esc(m.rotulo)}')">Excluir mês</button></div>`).join('')}</div>` : '<div class="emp">Nenhum mês anterior ainda. Quando o mês virar, o resumo aparece aqui e o mês novo começa em R$ 0,00.</div>'}</div>`;
const delMes = (m, rot) => ask(`Excluir todos os gastos de ${rot}? Isso não pode ser desfeito.`, async () => { try { await api('DELETE', '/gastos?mes=' + m); toast('Mês excluído'); view(); } catch (e) { fail(e); } });
const limparHist = () => ask('Excluir os gastos de todos os meses anteriores? Isso não pode ser desfeito.', async () => { try { await api('DELETE', '/gastos?antes=' + mesHoje()); toast('Histórico limpo'); view(); } catch (e) { fail(e); } }, 'Limpar');
const despesasHtml = () => `<div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:12px"><div><span class="k">LANÇAMENTOS</span><h2 style="margin:0">Despesas</h2></div><button class="btn o s" onclick="go('historico')">Busca avançada</button></div><input id="q" placeholder="Buscar por descrição" aria-label="Buscar" value="${esc(FG.q)}" oninput="FG.q=this.value;gp=1;clearTimeout(tmr);tmr=setTimeout(resG,250)"><div id="res"></div></div>`;

/* Investimentos */
async function investimentos() {
  const d = await api('GET', '/investimentos');
  $('#main').innerHTML = `<div class="hd"><div><h1>Meus investimentos</h1><div class="k">Acompanhe quanto você investiu</div></div><span class="pill">Salvo na sua conta</span></div>`
    + kpr('up', '#4ade80', 'TOTAL INVESTIDO', brl(d.total), d.quantidade + ' aporte(s)')
    + kpr('calendario', '#38bdf8', 'INVESTIDO NESTE MÊS', brl(d.total_mes_atual))
    + `<div class="card" style="margin-top:16px"><h2>Registrar investimento</h2><div class="fl"><label>Destino<select id="iv_d">${d.destinos.map(x => `<option>${esc(x)}</option>`).join('')}</select></label><label>Valor (R$)<input id="iv_v" inputmode="decimal" placeholder="500,00"></label><label>Mês<input id="iv_m" type="month" value="${d.mes_atual}"></label></div><p class="err" id="iv_e" role="alert"></p><button class="btn" onclick="addInv()">Registrar</button></div>`
    + (d.meses.length ? d.meses.map(m => `<div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(m.rotulo)}</h2><b>${brl(m.total)}</b></div>${m.itens.map((i, k) => `<div style="margin-top:12px"><div class="lg" style="padding:0;border:0"><span>${esc(i.destino)} <span class="k">${i.percentual}%</span></span><span><b>${brl(i.valor)}</b> <button class="ib" aria-label="Excluir" onclick="delInv(${i.id})">${ic('trash')}</button></span></div><div class="pr"><i style="width:${i.percentual}%;background:${COLORS[k % 9]}"></i></div></div>`).join('')}</div>`).join('') : '<div class="card" style="margin-top:16px"><div class="emp">Nenhum investimento registrado ainda.</div></div>');
}
async function addInv() {
  try { await api('POST', '/investimentos', { destino: $('#iv_d').value, valor: $('#iv_v').value, mes: $('#iv_m').value }); toast('Investimento registrado'); view(); }
  catch (e) { $('#iv_e').textContent = e.message; }
}
const delInv = id => ask('Excluir este investimento?', async () => { try { await api('DELETE', '/investimentos/' + id); toast('Investimento excluído'); view(); } catch (e) { fail(e); } });

/* Assistente de IA (a chave fica só no servidor; aqui só enviamos o texto) */
let CHAT = [{ role: 'assistant', content: 'Oi! Posso cadastrar seus cartões e lançar gastos. Ex.: "cadastra meu cartão Nubank final 1234, crédito, limite 3000" e depois "gastei 80 no mercado no Nubank".' }], chatOpen = false, chatBusy = false;
function chatDraw() {
  const c = $('#chat'); if (!c) return;
  c.innerHTML = (chatOpen ? `<div class="chat-panel"><div class="chat-hd"><b>Assistente</b><button class="ib" aria-label="Fechar" onclick="chatToggle()">✕</button></div><div class="chat-msgs" id="chat-msgs">${CHAT.map(m => `<div class="chat-row ${m.role}"><p>${esc(m.content)}</p></div>`).join('')}${chatBusy ? '<div class="k">Pensando…</div>' : ''}</div><div class="chat-in"><input id="chat-in" placeholder="Escreva aqui…" autocomplete="off" onkeydown="if(event.key==='Enter')chatSend()"><button class="btn" ${chatBusy ? 'disabled' : ''} onclick="chatSend()">Enviar</button></div></div>` : '') + `<button class="chat-fab" aria-label="Abrir assistente" onclick="chatToggle()">${ic('chat')}</button>`;
  const m = $('#chat-msgs'); if (m) m.scrollTop = m.scrollHeight;
  const i = $('#chat-in'); if (i && !chatBusy) i.focus();
}
const chatToggle = () => { chatOpen = !chatOpen; chatDraw(); };
async function chatSend() {
  const i = $('#chat-in'), t = i ? i.value.trim() : '';
  if (!t || chatBusy) return;
  CHAT.push({ role: 'user', content: t }); chatBusy = true; chatDraw();
  try {
    const d = await api('POST', '/ia/chat', { mensagens: CHAT.slice(1) });
    CHAT.push({ role: 'assistant', content: d.resposta });
    if (d.atualizou) { META = await api('GET', '/meta'); view(); }
  } catch (e) { CHAT.push({ role: 'assistant', content: e.message }); }
  chatBusy = false; chatDraw();
}

/* ---------- Início ---------- */
api('GET', '/auth/me').then(u => { U = u; return boot(); }).catch(() => authView('login'));
