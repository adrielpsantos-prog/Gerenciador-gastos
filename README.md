# Gerenciador de Gastos

Sistema web de controle de gastos pessoais. **Node.js + Express** (API), **PostgreSQL** (dados e regras) e **Docker** (execução).

## Como rodar

Requisito: Docker com Docker Compose.

```bash
cp .env.example .env      # opcional, mas recomendado: troque a senha do banco e o JWT_SECRET
docker compose up --build
```

Abra http://localhost:3000, crie sua conta e use.

- Os dados ficam no volume `pgdata` e **persistem** quando você para ou reinicia os containers.
- Parar: `docker compose down` (mantém os dados). Apagar tudo: `docker compose down -v`.
- O arquivo `db/init.sql` só roda quando o volume é criado pela primeira vez. Se mudar o esquema, apague o volume (`down -v`).
- Esqueceu a senha? `docker compose exec app node scripts/reset-senha.js seu@email.com NovaSenha123`
- O banco também fica acessível só nesta máquina em `127.0.0.1:5432` (usuário `gastos`, banco `gastos`).

## Onde fica cada coisa

| Camada | O que faz |
|---|---|
| `db/init.sql` | Tabelas, chaves, `CHECK`, `UNIQUE`, `FOREIGN KEY` e triggers. **As validações ficam aqui.** |
| `src/*.js` | API REST. Todos os cálculos (totais, variações, percentuais, relatórios, filtros, paginação) são feitos aqui. |
| `public/` | Só tela: desenha o que a API devolve. Não valida nem calcula nada. |

### Validações no banco (exemplos)
- Valor do gasto `> 0`, descrição de 1 a 120 caracteres, forma de pagamento dentro da lista, data entre 2000 e 2100.
- E-mail em formato válido e único; nome de categoria único por usuário.
- Trigger: a categoria do gasto precisa ser do mesmo usuário.
- Categoria com gastos não pode ser excluída (`ON DELETE RESTRICT`).
- Trigger: cada conta nova já recebe as 9 categorias iniciais.
- O servidor traduz os erros do banco em mensagens claras para a tela.

### Segurança
Senhas com bcrypt, sessão em cookie `httpOnly` (JWT), cada consulta filtrada pelo usuário logado e limite de tentativas de login. Para uso fora da sua máquina, use HTTPS e defina `JWT_SECRET` e `POSTGRES_PASSWORD` fortes.

## API (resumo)
`POST /api/auth/register|login|logout` · `GET|PUT /api/auth/me` · `PUT /api/auth/plano` · `GET /api/meta` ·
`GET|POST /api/categorias` · `PUT|DELETE /api/categorias/:id` ·
`GET|POST /api/gastos` · `GET|PUT|DELETE /api/gastos/:id` (filtros: `mes, q, categoria, forma, de, ate, min, max, pagina, limite`) ·
`GET /api/dashboard?mes=AAAA-MM` · `GET /api/relatorios?periodo=mensal|trimestral|anual&mes=AAAA-MM&agrupar=dia|semana|mes|categoria`

## Novidades (Smart Budget)

- **Nome:** Smart Budget.
- **Menu:** a aba Gastos foi para dentro de **Relatórios**. Nova aba **Investimentos**.
- **Novo gasto:** só aparece em Início, Calendário e Relatórios.
- **Início:** orçamento mensal editável (seu salário), com barra de uso e cards calculados pelo servidor.
- **Relatórios:** cartões, histórico de meses anteriores (com Excluir mês e Limpar histórico) e lista de despesas.
- **Assistente de IA:** botão de chat no canto da tela (`POST /api/ia/chat`).

### Como aplicar em um banco que já está rodando

O `init.sql` só roda quando o volume do banco é criado. Em um banco existente, rode:

```bash
docker compose exec -T db psql -U gastos -d gastos < db/002-cartoes.sql
docker compose exec -T db psql -U gastos -d gastos < db/003-investimentos.sql
```

Depois coloque a chave da IA no `.env` (`ANTHROPIC_API_KEY=...`, criada em console.anthropic.com) e reinicie:

```bash
docker compose up -d --build
```

Sem a chave, o resto do sistema funciona normalmente e o chat avisa que a IA não está configurada.

### Observações

- "Excluir mês" e "Limpar histórico" **apagam os gastos** daquele período (`DELETE /api/gastos?mes=AAAA-MM` e `?antes=AAAA-MM`).
- O mês novo começa em R$ 0,00 porque o "mês atual" só soma o mês corrente; nada é apagado na virada.
- Cartões guardam só apelido, bandeira, final (4 dígitos), tipo, limite e dias. Nunca número completo nem CVV.
- A IA só usa ferramentas de cadastro e consulta (sem apagar nem editar), sempre filtrando pelo usuário logado.

