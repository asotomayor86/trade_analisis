-- Ejecuciones reales de IBKR (una fila por ejecución)
create table if not exists ejecuciones (
  trade_id     text primary key,
  trade_time   timestamptz not null,
  symbol       text not null,
  side         text not null,          -- BUY / SELL
  size         double precision not null,
  price        double precision not null,
  realized_pnl double precision not null default 0,  -- neto de comisiones (como lo da IBKR)
  commission   double precision not null default 0,  -- positiva
  order_type   text
);
create index if not exists ejecuciones_time on ejecuciones (trade_time);

-- Velas de 1 minuto por símbolo y día de Nueva York (formato en columnas: t,o,h,l,c,v)
create table if not exists velas (
  symbol      text not null,
  dia         date not null,
  datos       jsonb not null,
  fuente      text not null default 'TradingView',
  actualizado timestamptz not null default now(),
  primary key (symbol, dia)
);

-- Marcas por operación completa (id = SIMBOLO|hora de apertura ISO)
create table if not exists marcas (
  op_id            text primary key,
  nivel            double precision,
  estrategia       text,                -- «Est A», «Sin Estrategia»… (vacío = sin informar)
  excluida         boolean not null default false,
  actualizado      timestamptz not null default now()
);
