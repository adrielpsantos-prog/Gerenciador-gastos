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
