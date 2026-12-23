import { NextRequest, NextResponse } from 'next/server';

// Autenticación básica: el panel y la API solo se abren con PANEL_USER / PANEL_PASSWORD.
export function middleware(req: NextRequest) {
  const user = process.env.PANEL_USER, pass = process.env.PANEL_PASSWORD;
  if (!user || !pass) return new NextResponse('Configura PANEL_USER y PANEL_PASSWORD en Vercel.', { status: 503 });
  const h = req.headers.get('authorization') || '';
  if (h.startsWith('Basic ')) {
    const [u, ...p] = atob(h.slice(6)).split(':');
    if (u === user && p.join(':') === pass) return NextResponse.next();
  }
  return new NextResponse('Acceso restringido', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Panel de trading", charset="UTF-8"' } });
}

export const config = { matcher: ['/((?!_next/static|favicon.ico|icon.svg|favicon-32.png|apple-touch-icon.png|icon-512.png|manifest.webmanifest).*)'] };
