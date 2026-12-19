// Open Graph por app: /app/<slug> serve o index.html com título/descrição/imagem
// do app, para o link compartilhado (WhatsApp, Facebook etc.) mostrar a ficha certa.
const APPS = {
  'pregos-3d': {
    title: 'Pregos 3D: Futebol de Botão — App Store Premium',
    description:
      'Futebol de botão e peteleco em 3D: mire, peteleque e faça o gol! Grátis, direto no navegador.',
    image: '/media/pregos-3d/banner.jpg',
  },
  'imperial-cue-3d': {
    title: 'Imperial Cue 3D: Sinuca — App Store Premium',
    description:
      'Sinuca 3D completa: Bola 8, Bola 9, Snooker e mais 5 modalidades, com jukebox no jogo. Grátis no navegador.',
    image: '/media/imperial-cue-3d/banner.jpg',
  },
  'avataris-3d': {
    title: 'Avataris-3D: Mundo Virtual — App Store Premium',
    description:
      'Mundo virtual 3D social: avatar, apartamento decorável e espaços públicos para fazer amigos.',
    image: '/media/avataris-3d/banner.jpg',
  },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

exports.handler = async (event) => {
  const host = event.headers.host;
  const proto = event.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${host}`;
  const raw = event.rawUrl || event.rawQuery || '';
  const fromQuery = (raw.match(/[?&]slug=([^&]+)/) || [])[1] || (event.queryStringParameters && event.queryStringParameters.slug) || '';
  const slug = decodeURIComponent(fromQuery || (event.path || '').split('/').filter(Boolean).pop() || '');
  const app = APPS[slug];

  let html;
  try {
    const res = await fetch(`${origin}/index.html`);
    html = await res.text();
  } catch {
    return { statusCode: 302, headers: { Location: '/' } };
  }

  if (app) {
    const url = `${origin}/app/${slug}`;
    const tags = [
      `<title>${esc(app.title)}</title>`,
      `<meta name="description" content="${esc(app.description)}" />`,
      `<meta property="og:title" content="${esc(app.title)}" />`,
      `<meta property="og:description" content="${esc(app.description)}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:url" content="${url}" />`,
      `<meta property="og:image" content="${origin}${app.image}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${esc(app.title)}" />`,
      `<meta name="twitter:description" content="${esc(app.description)}" />`,
      `<meta name="twitter:image" content="${origin}${app.image}" />`,
    ].join('\n    ');
    html = html
      .replace(/<title>.*?<\/title>/i, '')
      .replace(/<meta name="description"[^>]*>/i, '')
      .replace(/<meta property="og:[^>]*>/gi, '')
      .replace(/<meta name="twitter:[^>]*>/gi, '')
      .replace(/<\/head>/i, `    ${tags}\n  </head>`);
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
    body: html,
  };
};
