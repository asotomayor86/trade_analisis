import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

type Marcas = { niveles?: Record<string, number>; fuera_est?: string[]; excl?: string[] };

export async function GET() {
  const filas = await sql()`select op_id, nivel, fuera_estrategia, excluida from marcas`;
  const out = { niveles: {} as Record<string, number>, fuera_est: [] as string[], excl: [] as string[] };
  for (const f of filas) {
    if (f.nivel != null) out.niveles[f.op_id] = Number(f.nivel);
    if (f.fuera_estrategia) out.fuera_est.push(f.op_id);
    if (f.excluida) out.excl.push(f.op_id);
  }
  return Response.json(out, { headers: { 'Cache-Control': 'no-store' } });
}

// Guarda el estado completo de las marcas (niveles, fuera de estrategia, excluidas)
export async function PUT(req: Request) {
  const b = (await req.json()) as Marcas;
  const niveles = b.niveles || {}, fuera = new Set(b.fuera_est || []), excl = new Set(b.excl || []);
  const ids = [...new Set([...Object.keys(niveles), ...fuera, ...excl])].filter((id) => typeof id === 'string' && id.length < 200);
  const db = sql();
  const filas = ids.map((id) => ({ id, nivel: Number(niveles[id]) > 0 ? Number(niveles[id]) : null, fe: fuera.has(id), ex: excl.has(id) }));
  await db.transaction([
    db`delete from marcas`,
    ...filas.map((f) => db`insert into marcas (op_id, nivel, fuera_estrategia, excluida) values (${f.id}, ${f.nivel}, ${f.fe}, ${f.ex})`),
  ]);
  return Response.json({ ok: true, guardadas: filas.length });
}
