require('dotenv').config();
const express = require('express');
const multer = require('multer');
const Minio = require('minio');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const minioClient = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT,
  port: parseInt(process.env.MINIO_PORT),
  useSSL: false,
  accessKey: process.env.MINIO_ACCESS_KEY,
  secretKey: process.env.MINIO_SECRET_KEY,
});

const BUCKET = process.env.MINIO_BUCKET;

// Criar bucket se não existir
minioClient.bucketExists(BUCKET, (err, exists) => {
  if (!exists) minioClient.makeBucket(BUCKET, '', () => console.log(`Bucket '${BUCKET}' criado`));
});

// Upload
app.post('/upload', upload.single('file'), (req, res) => {
  const file = req.file;
  minioClient.putObject(BUCKET, file.originalname, file.buffer, file.size, (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Arquivo enviado com sucesso', file: file.originalname });
  });
});

// Listar arquivos
app.get('/files', (req, res) => {
  const files = [];
  const stream = minioClient.listObjects(BUCKET, '', true);
  stream.on('data', (obj) => files.push(obj.name));
  stream.on('end', () => res.json(files));
  stream.on('error', (err) => res.status(500).json({ error: err.message }));
});

app.listen(3000, () => console.log('API rodando em http://localhost:3000'));
