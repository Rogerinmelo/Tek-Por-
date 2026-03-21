const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 4173);
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const staticMenuItems = [
  { slug: 'download', title: 'Download', description: 'Baixe launcher e patches oficiais.' },
  { slug: 'topup', title: 'Top up', description: 'Recarga segura de moedas premium.' },
  { slug: 'inventario', title: 'Inventário', description: 'Gerencie itens e equipamentos.' },
  { slug: 'mapa', title: 'Mapa do mundo', description: 'Explore regiões, chefes e dungeons.' },
  { slug: 'historia', title: 'História', description: 'Lore principal e linhas temporais.' },
  { slug: 'companion', title: 'Companion', description: 'Sincronize progresso no companion app.' },
  { slug: 'monstros', title: 'Monster database', description: 'Fraquezas, drops e habitats.' },
  { slug: 'itens', title: 'Item data base', description: 'Stats, receitas e craft.' },
];

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const initial = {
      progress: 42,
      trailerClicks: 0,
      wishlistClicks: 0,
      preregistrations: [],
      updates: [
        { date: '2026-03-01', title: 'Patch 0.9 com melhorias de performance.' },
        { date: '2026-03-05', title: 'Nova região: Ruínas de Astrya.' },
      ],
      events: [
        { date: '2026-03-12', name: 'Evento XP em dobro (48h).' },
        { date: '2026-03-20', name: 'Boss mundial: Leviathan de Éter.' },
      ],
      ranking: [
        { name: 'AstraKnight', power: 128400 },
        { name: 'NyxBlade', power: 121100 },
        { name: 'AriaVolt', power: 117980 },
      ],
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
  }
}

function readStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeStore(store) {
  store.updatedAt = new Date().toISOString();
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

function sendJSON(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('Payload muito grande.'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON inválido.'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(pathname, res) {
  const requested = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(requested).replace(/^\.\.(\/|\\|$)/, '');
  const filePath = path.join(__dirname, safePath);

  if (!filePath.startsWith(__dirname)) return sendJSON(res, 403, { error: 'Acesso negado.' });

  fs.readFile(filePath, (err, data) => {
    if (err) return sendJSON(res, 404, { error: 'Arquivo não encontrado.' });
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = url;

  if (req.method === 'OPTIONS' && pathname.startsWith('/api/')) return sendJSON(res, 200, { ok: true });

  if (req.method === 'GET' && pathname === '/api/status') {
    const store = readStore();
    return sendJSON(res, 200, { progress: store.progress, updatedAt: store.updatedAt });
  }

  if (req.method === 'GET' && pathname === '/api/updates') {
    return sendJSON(res, 200, { items: readStore().updates });
  }

  if (req.method === 'GET' && pathname === '/api/events') {
    return sendJSON(res, 200, { items: readStore().events });
  }

  if (req.method === 'GET' && pathname === '/api/menu') {
    return sendJSON(res, 200, { items: staticMenuItems });
  }

  if (req.method === 'GET' && pathname === '/api/ranking') {
    return sendJSON(res, 200, { players: readStore().ranking });
  }

  if (req.method === 'GET' && pathname === '/api/auth/google') {
    return sendJSON(res, 200, {
      provider: 'google',
      authUrl: process.env.GOOGLE_AUTH_URL || 'https://accounts.google.com/o/oauth2/v2/auth',
      message: 'Google API pronta. Configure client_id/redirect_uri no backend para OAuth completo.',
    });
  }

  if (req.method === 'GET' && pathname === '/api/auth/steam') {
    return sendJSON(res, 200, {
      provider: 'steam',
      authUrl: process.env.STEAM_AUTH_URL || 'https://steamcommunity.com/openid/login',
      message: 'STEAM API pronta. Configure callback e validação OpenID no backend.',
    });
  }

  if (req.method === 'POST' && pathname === '/api/actions') {
    try {
      const body = await parseBody(req);
      const store = readStore();
      if (body.type === 'trailer') {
        store.trailerClicks += 1;
        store.progress = Math.min(100, store.progress + 5);
      } else if (body.type === 'wishlist') {
        store.wishlistClicks += 1;
        store.progress = Math.min(100, store.progress + 4);
      } else {
        return sendJSON(res, 400, { error: 'Ação inválida.' });
      }
      writeStore(store);
      return sendJSON(res, 200, { progress: store.progress });
    } catch (error) {
      return sendJSON(res, 400, { error: error.message });
    }
  }

  if (req.method === 'POST' && pathname === '/api/preregister') {
    try {
      const body = await parseBody(req);
      const nick = String(body.nick || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!nick || !validEmail) return sendJSON(res, 400, { error: 'Nick e e-mail válidos são obrigatórios.' });

      const store = readStore();
      const exists = store.preregistrations.some((entry) => entry.email === email);
      if (!exists) {
        store.preregistrations.push({ nick, email, at: new Date().toISOString() });
        store.progress = Math.min(100, store.progress + 3);
        writeStore(store);
      }

      return sendJSON(res, 200, {
        message: exists ? 'Você já está no pré-registro.' : 'Pré-registro concluído com sucesso!',
        progress: store.progress,
      });
    } catch (error) {
      return sendJSON(res, 400, { error: error.message });
    }
  }

  return serveStatic(pathname, res);
});

server.listen(PORT, '0.0.0.0', () => {
  ensureStore();
  console.log(`TK Portal ativo em http://0.0.0.0:${PORT}`);
});
