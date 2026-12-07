// 맥에서 미리 확인해 볼 때만 쓰는 테스트용 서버입니다. (실사용에는 필요 없음)
// docs 폴더를 그대로 보여 주기만 합니다.  실행: node server.js
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const HTTP_PORT = +process.env.HTTP_PORT || 8080;
const HTTPS_PORT = +process.env.HTTPS_PORT || 8443;
const ROOT = path.join(__dirname, 'docs');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

function handler(req, res) {
  const p = new URL(req.url, 'http://x').pathname;
  const file = path.normalize(path.join(ROOT, p.endsWith('/') ? p + 'index.html' : decodeURIComponent(p)));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}

// 핸드폰 카메라는 HTTPS 에서만 열리므로 자체 인증서를 만든다
function loadCert() {
  const dir = path.join(__dirname, '.cert');
  const key = path.join(dir, 'key.pem');
  const cert = path.join(dir, 'cert.pem');
  try {
    if (!fs.existsSync(key) || !fs.existsSync(cert)) {
      fs.mkdirSync(dir, { recursive: true });
      execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout "${key}" -out "${cert}" -days 825 -subj "/CN=swing-replay"`, { stdio: 'ignore' });
    }
    return { key: fs.readFileSync(key), cert: fs.readFileSync(cert) };
  } catch (e) {
    return null;
  }
}

http.createServer(handler).listen(HTTP_PORT, () => console.log(`이 컴퓨터에서 확인: http://localhost:${HTTP_PORT}`));
const tls = loadCert();
if (tls) {
  https.createServer(tls, handler).listen(HTTPS_PORT, () => {
    const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal);
    for (const i of ips) console.log(`같은 와이파이의 기기에서: https://${i.address}:${HTTPS_PORT}`);
  });
}
