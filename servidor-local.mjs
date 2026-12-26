// Servidor estático local para verificação (não é backend do produto:
// o MVP é site estático, motor no navegador — spec §9.1).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('.', import.meta.url));
const porta = Number(process.env.PORT || 43180);
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.pdf': 'application/pdf', '.json': 'application/json; charset=utf-8', '.webp': 'image/webp' };

createServer(async (req, res) => {
  try {
    let caminho = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (caminho === '/') caminho = '/index.html';
    const arquivo = join(raiz, normalize(caminho).replace(/^(\.\.[/\\])+/, ''));
    const dados = await readFile(arquivo);
    res.writeHead(200, { 'Content-Type': tipos[extname(arquivo)] || 'application/octet-stream' });
    res.end(dados);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Não encontrado');
  }
}).listen(porta, '127.0.0.1', () => console.log(`Quanto Cobrar na Reforma Tributária em http://127.0.0.1:${porta}/`));
