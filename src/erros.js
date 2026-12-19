// Traduz erros do PostgreSQL (restrições do esquema) em mensagens claras.
const MSG = {
  usuario_nome_tam: 'O nome deve ter entre 2 e 100 caracteres.',
  usuario_email_formato: 'Informe um e-mail válido.',
  usuario_email_unico: 'Este e-mail já está cadastrado.',
  usuario_plano_positivo: 'O plano mensal deve ser maior que zero.',
  categoria_nome_tam: 'O nome da categoria deve ter entre 1 e 40 caracteres.',
  categoria_desc_tam: 'A descrição da categoria pode ter no máximo 200 caracteres.',
  categoria_limite_positivo: 'O limite mensal deve ser maior que zero.',
  categoria_nome_unico: 'Já existe uma categoria com esse nome.',
  gasto_descricao_tam: 'A descrição deve ter entre 1 e 120 caracteres.',
  gasto_valor_positivo: 'O valor do gasto deve ser maior que zero.',
  gasto_data_valida: 'Informe uma data válida (entre 2000 e 2100).',
  gasto_forma_valida: 'Forma de pagamento inválida.',
  gasto_obs_tam: 'A observação pode ter no máximo 300 caracteres.',
  cartao_apelido_tam: 'O apelido do cartão deve ter entre 1 e 40 caracteres.',
  cartao_final_formato: 'Informe exatamente os 4 últimos dígitos do cartão (nunca o número completo).',
  cartao_tipo_valido: 'O tipo do cartão deve ser Crédito ou Débito.',
  cartao_limite_pos: 'O limite do cartão deve ser maior que zero.',
  cartao_fechamento_ok: 'O dia de fechamento deve estar entre 1 e 31.',
  cartao_vencimento_ok: 'O dia de vencimento deve estar entre 1 e 31.',
  cartao_apelido_unico: 'Já existe um cartão com esse apelido.',
  investimento_destino_valido: 'Escolha um destino de investimento válido.',
  investimento_valor_positivo: 'O valor investido deve ser maior que zero.',
  investimento_mes_formato: 'Informe um mês válido (AAAA-MM).'
};
const COL = { nome: 'nome', email: 'e-mail', descricao: 'descrição', valor: 'valor', data: 'data', categoria_id: 'categoria' };
module.exports = (e, req, res, next) => {
  if (e.status) return res.status(e.status).json({ erro: e.message });
  if (e.constraint && MSG[e.constraint]) return res.status(e.code === '23505' ? 409 : 400).json({ erro: MSG[e.constraint] });
  if (e.code === '23502') return res.status(400).json({ erro: `O campo ${COL[e.column] || e.column} é obrigatório.` });
  if (e.code === '23503') {
    return /^update or delete/.test(e.message)
      ? res.status(409).json({ erro: 'Esta categoria possui gastos. Mova ou exclua os gastos antes de excluí-la.' })
      : res.status(400).json({ erro: 'Categoria inválida.' });
  }
  if (e.code === 'P0001') return res.status(400).json({ erro: e.message });
  if (['22P02', '22007', '22008', '22003', '22001'].includes(e.code)) return res.status(400).json({ erro: 'Dados inválidos ou fora do limite permitido.' });
  console.error(e);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
};
