// 함께 걷기 중계: 기기끼리 직접 연결되지 않을 때 위치, 채팅, 음성을 대신 전달한다. 아무것도 저장하지 않는다
import http from 'node:http';
import { WebSocketServer } from 'ws';
const all = new Map(), inst = Math.random().toString(36).slice(2, 7), MAX = 300, TYPES = new Set(['s', 'h', 'c', 'f', 'b']); let next = 1;
const server = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' }); r.end(JSON.stringify({ on: all.size, inst })); });
const wss = new WebSocketServer({ server, maxPayload: 6144, perMessageDeflate: false });
const put = (w, m, soft) => { if (w.readyState === 1 && w.bufferedAmount < (soft ? 32768 : 262144)) w.send(m); };
wss.on('connection', (ws, q) => {
  const id = new URL(q.url, 'http://x').searchParams.get('id') || ''; if (!/^[\w-]{8,64}$/.test(id) || (all.size >= MAX && !all.has(id))) { ws.close(1008); return; }
  const old = all.get(id); if (old) { old.gone = 1; old.close(4000); } while ([...all.values()].some(w => w.num === next)) next = next % 65535 + 1;
  ws.id = id; ws.num = next; next = next % 65535 + 1; ws.alive = 1; ws.txt = ws.bin = 60; ws.t = Date.now();
  put(ws, JSON.stringify(['i', [...all.values()].filter(w => w !== old).map(w => [w.id, w.num]), inst])); all.set(id, ws); const j = JSON.stringify(['+', id, ws.num]); for (const w of all.values()) if (w !== ws) put(w, j);
  ws.on('pong', () => { ws.alive = 1; }); ws.on('error', () => { });
  ws.on('message', (m, bin) => {
    const n = Date.now(), d = (n - ws.t) / 1000; ws.t = n; ws.alive = 1; ws.txt = Math.min(60, ws.txt + d * 30); ws.bin = Math.min(60, ws.bin + d * 32); if (bin ? (ws.bin -= 1) < 0 : (ws.txt -= 1) < 0) return;
    if (bin) { const k = m[0]; if (m.length < 2 + k * 2) return; const o = Buffer.allocUnsafe(m.length - 1 - k * 2 + 2); o.writeUInt16LE(ws.num, 0); m.copy(o, 2, 1 + k * 2); const to = new Set(); for (let i = 0; i < k; i++) to.add(m.readUInt16LE(1 + i * 2)); for (const w of all.values()) if (w !== ws && to.has(w.num)) put(w, o, 1); return; }
    let v; try { v = JSON.parse(m); } catch { return; } if (!Array.isArray(v) || !TYPES.has(v[0])) return; const s = JSON.stringify([v[0], id, v[1]]); if (Array.isArray(v[2])) { for (const t of new Set(v[2].slice(0, MAX))) { const w = all.get(t); if (w && w !== ws) put(w, s, v[0] === 's'); } } else for (const w of all.values()) if (w !== ws) put(w, s, v[0] === 's'); });
  ws.on('close', () => { if (ws.gone || all.get(id) !== ws) return; all.delete(id); const l = JSON.stringify(['-', id]); for (const w of all.values()) put(w, l); }); });
setInterval(() => { for (const w of all.values()) { if (!w.alive) { w.terminate(); continue; } w.alive = 0; w.ping(); } }, 20000).unref();
export default server;
