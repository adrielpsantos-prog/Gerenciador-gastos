// Uso: docker compose exec app node scripts/reset-senha.js email@exemplo.com NovaSenha123
const bcrypt = require('bcryptjs'), db = require('../src/db');
(async () => {
  const [email, senha] = process.argv.slice(2);
  if (!email || !senha || senha.length < 6) { console.log('Uso: node scripts/reset-senha.js <email> <nova-senha (6+ caracteres)>'); process.exit(1); }
  const r = await db.query('update usuario set senha_hash=$1 where email=$2', [await bcrypt.hash(senha, 10), email.trim().toLowerCase()]);
  console.log(r.rowCount ? 'Senha redefinida.' : 'Nenhuma conta com esse e-mail.');
  await db.end();
})();
