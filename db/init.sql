-- Gerenciador de Gastos: esquema com as regras de negócio garantidas pelo próprio banco.

create table usuario (
  id            bigint generated always as identity primary key,
  nome          text not null,
  email         text not null,
  senha_hash    text not null,
  plano_mensal  numeric(12,2),
  data_cadastro timestamptz not null default now(),
  constraint usuario_nome_tam        check (char_length(btrim(nome)) between 2 and 100),
  constraint usuario_email_formato   check (email = lower(btrim(email))
                                            and char_length(email) <= 200
                                            and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint usuario_email_unico     unique (email),
  constraint usuario_plano_positivo  check (plano_mensal is null or plano_mensal > 0)
);

create table categoria (
  id            bigint generated always as identity primary key,
  usuario_id    bigint not null references usuario(id) on delete cascade,
  nome          text not null,
  descricao     text not null default '',
  limite_mensal numeric(12,2),
  constraint categoria_nome_tam         check (char_length(btrim(nome)) between 1 and 40),
  constraint categoria_desc_tam         check (char_length(descricao) <= 200),
  constraint categoria_limite_positivo  check (limite_mensal is null or limite_mensal > 0)
);
create unique index categoria_nome_unico on categoria (usuario_id, lower(btrim(nome)));

create table gasto (
  id              bigint generated always as identity primary key,
  usuario_id      bigint not null references usuario(id) on delete cascade,
  categoria_id    bigint not null constraint gasto_categoria_fk references categoria(id) on delete restrict,
  descricao       text not null,
  valor           numeric(12,2) not null,
  data            date not null,
  forma_pagamento text not null default 'Outro',
  observacao      text not null default '',
  criado_em       timestamptz not null default now(),
  constraint gasto_descricao_tam  check (char_length(btrim(descricao)) between 1 and 120),
  constraint gasto_valor_positivo check (valor > 0),
  constraint gasto_data_valida    check (data between date '2000-01-01' and date '2100-12-31'),
  constraint gasto_forma_valida   check (forma_pagamento in ('Pix','Dinheiro','Cartão de débito','Cartão de crédito','Outro')),
  constraint gasto_obs_tam        check (char_length(observacao) <= 300)
);
create index gasto_usuario_data on gasto (usuario_id, data desc);

-- RN02/RN05/RN06: a categoria do gasto precisa pertencer ao mesmo usuário do gasto.
create function gasto_valida_categoria() returns trigger language plpgsql as $$
begin
  if not exists (select 1 from categoria where id = new.categoria_id and usuario_id = new.usuario_id) then
    raise exception 'A categoria informada não existe ou não pertence ao usuário.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger trg_gasto_categoria before insert or update of categoria_id, usuario_id on gasto
  for each row execute function gasto_valida_categoria();

-- Toda conta nova já nasce com as categorias iniciais.
create function usuario_categorias_padrao() returns trigger language plpgsql as $$
begin
  insert into categoria (usuario_id, nome, descricao) values
    (new.id,'Alimentação','Refeições, mercado e lanches'),
    (new.id,'Transporte','Ônibus, aplicativos e combustível'),
    (new.id,'Educação','Cursos, livros e materiais'),
    (new.id,'Lazer','Passeios, jogos e eventos'),
    (new.id,'Saúde','Farmácia, consultas e exames'),
    (new.id,'Casa','Contas e itens da casa'),
    (new.id,'Compras','Roupas e objetos pessoais'),
    (new.id,'Assinaturas','Serviços recorrentes'),
    (new.id,'Outros','Gastos sem categoria definida');
  return new;
end $$;
create trigger trg_usuario_categorias after insert on usuario
  for each row execute function usuario_categorias_padrao();

-- ===== Cartões =====
-- Cartões do usuário. Guarda só dados seguros: NUNCA número completo nem CVV.
create table cartao (
  id             bigint generated always as identity primary key,
  usuario_id     bigint not null references usuario(id) on delete cascade,
  apelido        text not null,
  bandeira       text not null default 'Outra',
  final_cartao   text not null,
  tipo           text not null default 'Crédito',
  limite         numeric(12,2),
  dia_fechamento smallint,
  dia_vencimento smallint,
  constraint cartao_apelido_tam    check (char_length(btrim(apelido)) between 1 and 40),
  constraint cartao_final_formato  check (final_cartao ~ '^[0-9]{4}$'),
  constraint cartao_tipo_valido    check (tipo in ('Crédito','Débito')),
  constraint cartao_limite_pos     check (limite is null or limite > 0),
  constraint cartao_fechamento_ok  check (dia_fechamento is null or dia_fechamento between 1 and 31),
  constraint cartao_vencimento_ok  check (dia_vencimento is null or dia_vencimento between 1 and 31)
);
create unique index cartao_apelido_unico on cartao (usuario_id, lower(btrim(apelido)));

alter table gasto add column cartao_id bigint references cartao(id) on delete set null;

create function gasto_valida_cartao() returns trigger language plpgsql as $$
begin
  if new.cartao_id is not null and not exists (select 1 from cartao where id = new.cartao_id and usuario_id = new.usuario_id) then
    raise exception 'O cartão informado não existe ou não pertence ao usuário.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger trg_gasto_cartao before insert or update of cartao_id, usuario_id on gasto
  for each row execute function gasto_valida_cartao();

-- ===== Investimentos =====
-- Investimentos do usuário, por mês.
create table investimento (
  id         bigint generated always as identity primary key,
  usuario_id bigint not null references usuario(id) on delete cascade,
  destino    text not null,
  valor      numeric(12,2) not null,
  mes        char(7) not null,
  criado_em  timestamptz not null default now(),
  constraint investimento_destino_valido check (destino in ('Tesouro Selic','CDB','Fundo de investimento','Fundo imobiliário','ETF','Ações')),
  constraint investimento_valor_positivo check (valor > 0),
  constraint investimento_mes_formato    check (mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$')
);
create index investimento_usuario_mes on investimento (usuario_id, mes desc);
