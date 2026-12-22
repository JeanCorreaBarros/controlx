// Control desde el teléfono -> teclas en el PC
// Uso: node servidor.js   (o doble clic en INICIAR.bat)
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const PORT = 8765;

// ---- Proceso que pulsa teclas en Windows (SendInput) ----
const teclado = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'teclas.ps1')], { stdio: ['pipe', 'inherit', 'inherit'] });
teclado.on('exit', c => { console.log('El proceso de teclas se cerró (' + c + ').'); process.exit(1); });

const VK = { SPACE: 32, ENTER: 13, SHIFT: 16, CTRL: 17, ALT: 18, TAB: 9, ESC: 27, BACKSPACE: 8, LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40 };
function vkDe(nombre) {
  if (VK[nombre]) return VK[nombre];
  if (/^[A-Z0-9]$/.test(nombre)) return nombre.charCodeAt(0);
  return null;
}

const pulsadas = new Map(); // vk -> cuántos controles la mantienen
function bajar(vk) { const n = pulsadas.get(vk) || 0; pulsadas.set(vk, n + 1); if (n === 0) teclado.stdin.write('d ' + vk + '\n'); }
function subir(vk) { const n = pulsadas.get(vk) || 0; if (n <= 1) { pulsadas.delete(vk); if (n === 1) teclado.stdin.write('u ' + vk + '\n'); } else pulsadas.set(vk, n - 1); }

// ---- Abrir el juego en el navegador del PC ----
function abrirJuego(url) {
  let u;
  try { u = new URL(url); } catch (e) { return false; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  // rundll32 abre la URL con el navegador predeterminado, sin pasar por cmd
  spawn('rundll32', ['url.dll,FileProtocolHandler', u.href], { detached: true, stdio: 'ignore' }).unref();
  console.log('🎮 Abriendo juego: ' + u.href);
  return true;
}

// ---- Jugadores (cada teléfono recibe un número del 1 al 8) ----
const jugadores = new Set();
function nuevoJugador() { for (let n = 1; ; n++) if (!jugadores.has(n)) { jugadores.add(n); return n; } }

// ---- Servidor web ----
const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url.startsWith('/?')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    fs.createReadStream(path.join(__dirname, 'control.html')).pipe(res);
  } else { res.writeHead(404); res.end(); }
});

// ---- WebSocket mínimo (sin librerías) ----
server.on('upgrade', (req, sock) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) return sock.destroy();
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  sock.setNoDelay(true);

  const quien = req.socket.remoteAddress.replace('::ffff:', '');
  const jugador = nuevoJugador();
  console.log('📱 Jugador ' + jugador + ' conectado (' + quien + ')');
  const mias = new Set();
  let ultimo = Date.now();
  const soltarTodo = () => { for (const vk of mias) subir(vk); mias.clear(); };
  const enviar = txt => { const p = Buffer.from(txt); if (!sock.destroyed) sock.write(Buffer.concat([Buffer.from([0x81, p.length]), p])); };
  // Si el teléfono deja de responder, soltar teclas para que no queden pegadas
  const vigia = setInterval(() => { if (Date.now() - ultimo > 2500) { soltarTodo(); } }, 500);
  enviar('j' + jugador);

  function mensaje(m) {
    ultimo = Date.now();
    if (m[0] === 'o') return enviar(abrirJuego(m.slice(1)) ? 'ok' : 'oerror');
    const op = m[0], vk = vkDe(m.slice(1));
    if (op === 'p') return enviar('p');
    if (op === 'x') return soltarTodo();
    if (vk == null) return;
    if (op === 'd' && !mias.has(vk)) { mias.add(vk); bajar(vk); }
    else if (op === 'u' && mias.has(vk)) { mias.delete(vk); subir(vk); }
  }

  let buf = Buffer.alloc(0);
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    while (buf.length >= 2) {
      const op = buf[0] & 15, masked = buf[1] & 128;
      let len = buf[1] & 127, off = 2;
      if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      const mOff = off; if (masked) off += 4;
      if (buf.length < off + len) break;
      let p = buf.subarray(off, off + len);
      if (masked) { const k = buf.subarray(mOff, mOff + 4); p = Buffer.from(p.map((b, i) => b ^ k[i & 3])); }
      buf = buf.subarray(off + len);
      if (op === 8) { sock.end(); return; }
      if (op === 9) { sock.write(Buffer.concat([Buffer.from([0x8A, p.length]), p])); continue; }
      if (op === 1) mensaje(p.toString());
    }
  });
  let cerrado = false;
  const fin = () => { if (cerrado) return; cerrado = true; clearInterval(vigia); soltarTodo(); jugadores.delete(jugador); };
  sock.on('close', () => { fin(); console.log('📴 Jugador ' + jugador + ' desconectado'); });
  sock.on('error', fin);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n=== Control para el PC listo ===\n');
  console.log('Abre esta dirección en el navegador de tu teléfono (misma red WiFi):\n');
  for (const lista of Object.values(os.networkInterfaces()))
    for (const i of lista) if (i.family === 'IPv4' && !i.internal) console.log('   http://' + i.address + ':' + PORT);
  console.log('\nLuego haz clic en la ventana del juego en el PC para que reciba las teclas.');
  console.log('Varios teléfonos pueden conectarse a la vez (Jugador 1, 2, 3...).');
  console.log('Para cerrar: Ctrl+C o cierra esta ventana.\n');
  // INICIAR.bat https://mi-juego.com  -> abre el juego al arrancar
  if (process.argv[2]) abrirJuego(process.argv[2]);
});

process.on('SIGINT', () => { for (const vk of pulsadas.keys()) teclado.stdin.write('u ' + vk + '\n'); setTimeout(() => process.exit(0), 100); });
