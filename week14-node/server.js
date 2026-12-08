// Week 14 Fri Lab: simple HTTP server
require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

function send(res, status, type, body) {
  res.writeHead(status, { 'Content-Type': type }); // status set ONCE per branch
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    send(res, 200, 'text/plain', 'Welcome');
  } else if (req.method === 'GET' && req.url === '/time') {
    send(res, 200, 'application/json', JSON.stringify({ time: new Date().toISOString() }));
  } else if (req.method === 'GET' && req.url === '/data') {
    fs.readFile(path.join(__dirname, 'data.json'), 'utf8', (err, text) => {
      if (err) return send(res, 500, 'text/plain', 'Could not read data.json');
      send(res, 200, 'application/json', text);
    });
  } else {
    send(res, 404, 'text/plain', 'Not Found');
  }
});

server.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
