const { Pool, types } = require('pg');
types.setTypeParser(1082, v => v);        // date -> 'YYYY-MM-DD' (sem fuso)
types.setTypeParser(1700, parseFloat);    // numeric -> number
types.setTypeParser(20, v => parseInt(v, 10)); // bigint -> number
module.exports = new Pool({ connectionString: process.env.DATABASE_URL });
