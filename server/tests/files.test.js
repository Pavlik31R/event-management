import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/db.js';
import { createUser, cleanup, bearer, png } from './helpers.js';

const emails = ['files-a@example.com', 'files-b@example.com'];
let a, b;

describe('Files API', () => {
  before(async () => {
    await cleanup(emails);
    [a, b] = await Promise.all(emails.map((e) => createUser(e)));
  });
  after(async () => {
    await cleanup(emails);
    await prisma.$disconnect();
  });

  const upload = (token, buf = png, filename = 'a.png', contentType = 'image/png') =>
    request(app).post('/api/files/upload').set(bearer(token)).attach('file', buf, { filename, contentType });

  test('без токена 401', async () => {
    assert.equal((await request(app).post('/api/files/upload')).status, 401);
  });

  test('завантаження, отримання, список', async () => {
    const ok = await upload(a.accessToken);
    assert.equal(ok.status, 201);
    assert.ok(fs.existsSync(ok.body.file.path));

    const get = await request(app).get(`/api/files/${ok.body.file.id}`);
    assert.equal(get.status, 200);
    assert.equal(get.headers['content-type'], 'image/png');
    // без цього заголовка браузер не покаже зображення в <img> на сторінці клієнта (інша адреса)
    assert.equal(get.headers['cross-origin-resource-policy'], 'cross-origin');

    const list = await request(app).get('/api/files').set(bearer(a.accessToken));
    assert.equal(list.body.pagination.total, 1);
    assert.equal((await request(app).get('/api/files').set(bearer(b.accessToken))).body.pagination.total, 0);
  });

  test('відхиляє .exe, підроблений вміст і завеликий файл', async () => {
    assert.equal((await upload(a.accessToken, png, 'a.exe', 'application/x-msdownload')).status, 400);
    assert.equal((await upload(a.accessToken, png, 'a.png', 'application/pdf')).status, 400); // MIME ≠ розширення

    const fake = await upload(a.accessToken, Buffer.from('<?php echo 1; ?>'), 'evil.png', 'image/png');
    assert.equal(fake.status, 400);
    assert.match(fake.body.error, /не відповідає/);

    const big = await upload(a.accessToken, Buffer.alloc(5 * 1024 * 1024 + 1), 'big.png', 'image/png');
    assert.equal(big.status, 400);
    assert.equal(big.body.error, 'Файл занадто великий');
  });

  test('оновлення та видалення: лише власник або ADMIN', async () => {
    const f = (await upload(a.accessToken)).body.file;
    const replace = (token) => request(app).put(`/api/files/${f.id}`).set(bearer(token)).attach('file', png, { filename: 'new.png', contentType: 'image/png' });

    assert.equal((await replace(b.accessToken)).status, 403);
    const upd = await replace(a.accessToken);
    assert.equal(upd.status, 200);
    assert.equal(upd.body.file.originalName, 'new.png');
    assert.ok(!fs.existsSync(f.path), 'старий файл видалено з диска');

    assert.equal((await request(app).delete(`/api/files/${f.id}`).set(bearer(b.accessToken))).status, 403);
    assert.equal((await request(app).delete(`/api/files/${f.id}`).set(bearer(a.accessToken))).status, 200);
    assert.ok(!fs.existsSync(upd.body.file.path));
    assert.equal((await request(app).get(`/api/files/${f.id}`)).status, 404);
  });

  test('завантаження кількох файлів, ліміт 5', async () => {
    const send = (n) => {
      let r = request(app).post('/api/files/upload-many').set(bearer(a.accessToken));
      for (let i = 0; i < n; i++) r = r.attach('files', png, { filename: `m${i}.png`, contentType: 'image/png' });
      return r;
    };
    const ok = await send(3);
    assert.equal(ok.status, 201);
    assert.equal(ok.body.files.length, 3);
    assert.equal((await send(6)).status, 400);
  });
});
