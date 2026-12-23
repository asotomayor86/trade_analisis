import { sql } from '@/lib/db';
import { readFileSync } from 'fs';
import path from 'path';
import { createDecipheriv, createHash } from 'crypto';
import { gunzipSync } from 'zlib';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Carga inicial única: datos cifrados en seed/datos.enc. Se borra tras usarla.
const HASH = '4e5fe644615e0a12e53a28a416c4d2f398370bd772fed3f63e45c8d1905f85a7';

export async function GET(req: Request) {
  const k = new URL(req.url).searchParams.get('k') || '';
  if (createHash('sha256').update(k).digest('hex') !== HASH) return new Response('No', { status: 403 });
  const buf = readFileSync(path.join(process.cwd(), 'seed', 'datos.enc'));
  const d = createDecipheriv('aes-256-gcm', Buffer.from(k, 'hex'), buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  const datos = JSON.parse(gunzipSync(Buffer.concat([d.update(buf.subarray(28)), d.final()])).toString());
  const db = sql();
  const e = datos.ejecuciones as Record<string, unknown>[];
  const col = (k: string) => e.map((r) => r[k]);
  await db(
    `insert into ejecuciones (trade_id, trade_time, symbol, side, size, price, realized_pnl, commission, order_type)
     select * from unnest($1::text[], $2::timestamptz[], $3::text[], $4::text[], $5::float8[], $6::float8[], $7::float8[], $8::float8[], $9::text[])
     on conflict (trade_id) do nothing`,
    [col('trade_id'), col('trade_time'), col('symbol'), col('side'), col('size'), col('price'), col('realized_pnl'), col('commission'), col('order_type')],
  );
  await db(
    `insert into velas (symbol, dia, datos)
     select split_part(k, '|', 1), split_part(k, '|', 2)::date, v from jsonb_each($1::jsonb) as j(k, v)
     on conflict (symbol, dia) do update set datos = excluded.datos, actualizado = now()`,
    [JSON.stringify(datos.velas)],
  );
  const [n] = await db`select (select count(*) from ejecuciones) as ejecuciones, (select count(*) from velas) as velas`;
  return Response.json(n);
}
