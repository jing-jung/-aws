import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, 'public');

const app = express();

app.use(express.static(publicDir));

app.get('/*splat', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

const endpoint = process.env.AWS_LAMBDA_HTTP_ENDPOINT || '0.0.0.0:3000';
const idx = endpoint.lastIndexOf(':');
const host = idx > 0 ? endpoint.slice(0, idx) : '0.0.0.0';
const port = Number(idx > 0 ? endpoint.slice(idx + 1) : endpoint) || 3000;

app.listen(port, host, () => {
  console.log(`Listening on ${host}:${port}`);
});
