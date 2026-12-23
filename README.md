# trade_analisis

Panel de análisis de mis operaciones reales de Interactive Brokers, con velas de 1 minuto de TradingView,
simulación TP/SL (simple y escalones) y checklist de ruptura y retest. Next.js en Vercel, datos en Neon Postgres.

## Cómo funciona (modo mixto)

- **Vercel** sirve el panel (`public/panel.html` + `public/dash-shim.js`) y dos rutas de API:
  - `GET /api/datos`: ejecuciones y velas desde Neon.
  - `GET/PUT /api/marcas`: niveles, «fuera de estrategia» y operaciones excluidas, guardados en Neon.
- **Claude** (tarea programada de lunes a viernes) lee IBKR y TradingView con sus conectores y escribe
  las ejecuciones y velas nuevas directamente en Neon.
- Los filtros del panel (fechas, comisiones, TP/SL…) se guardan en el navegador.
- Todo el sitio está protegido con autenticación básica (`PANEL_USER` / `PANEL_PASSWORD`).

## Puesta en marcha

1. En Vercel: *Add New → Project* e importar este repositorio (framework Next.js, sin cambios).
2. En el proyecto de Vercel: *Storage → Create Database → Neon*, conectado a este proyecto. Crea `DATABASE_URL`.
3. En *Settings → Environment Variables*: `PANEL_USER` y `PANEL_PASSWORD`. Volver a desplegar.
4. Crear las tablas con `db/schema.sql` y cargar los datos iniciales (lo hace Claude con el conector de Neon).

## Tablas

Ver `db/schema.sql`: `ejecuciones`, `velas` (una fila por símbolo y día de Nueva York, columnas t/o/h/l/c/v en JSON)
y `marcas` (por operación completa, id `SIMBOLO|apertura ISO`).
