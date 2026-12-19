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
