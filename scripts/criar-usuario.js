const bcrypt = require('bcryptjs');
const db = require('../src/db');

(async () => {
  const hash = await bcrypt.hash('123456', 10);
  await db.query(
    'INSERT INTO usuario (nome, email, senha_hash) VALUES ($1, $2, $3)',
    ['Adriel', 'adriel@teste.com', hash]
  );
  console.log('Usuário criado com sucesso!');
  process.exit(0);
})();
