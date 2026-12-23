import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Todo lo que el panel necesita: ejecuciones y velas guardadas en Neon
export async function GET() {
  const db = sql();
  const [ejecs, velas] = await Promise.all([
    db`select trade_id, to_char(trade_time at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as trade_time,
          symbol, side, size, price, realized_pnl, commission, order_type
       from ejecuciones order by trade_time`,
    db`select symbol, to_char(dia, 'YYYY-MM-DD') as dia, datos, actualizado from velas order by dia, symbol`,
  ]);
  const dias: Record<string, unknown> = {};
  for (const v of velas) dias[`${v.symbol}|${v.dia}`] = v.datos;
  const ultima = velas.reduce((m: string, v) => (String(v.actualizado) > m ? String(v.actualizado) : m), '');
  return Response.json(
    {
      ibkr_archivo: ejecs,
      velas: { meta: { fuente: 'TradingView, velas de 1 minuto (pre-market incluido cuando estaba disponible)', dias: velas.length, actualizado: ultima }, dias },
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
