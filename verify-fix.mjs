#!/usr/bin/env node
import http from 'http';

function request(method, path, body, cookies) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    };
    if (cookies) opts.headers.Cookie = cookies;

    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function main() {
  try {
    console.log('TEST: Login');
    const login = await request('POST', '/api/login', 'studentId=admin123&password=admin123', null);
    const cookies = login.headers['set-cookie'][0].split(';')[0];
    console.log('LOGIN:', login.status, cookies.substring(0, 50) + '...');

    console.log('\nTEST: Get users before delete');
    const before = await request('GET', '/api/admin/users', null, cookies);
    const usersBefore = JSON.parse(before.body);
    console.log('BEFORE:', usersBefore.length, 'users');
    console.log('Has 22-00374?', usersBefore.some(u => u.studentId === '22-00374'));

    console.log('\nTEST: Delete 22-00374');
    const deleteRes = await request('DELETE', '/api/admin/users/22-00374', null, cookies);
    console.log('DELETE:', deleteRes.status, deleteRes.body.substring(0, 100));

    console.log('\nTEST: Get users after delete');
    const after = await request('GET', '/api/admin/users', null, cookies);
    const usersAfter = JSON.parse(after.body);
    console.log('AFTER:', usersAfter.length, 'users');
    console.log('Has 22-00374?', usersAfter.some(u => u.studentId === '22-00374'));

    if (!usersAfter.some(u => u.studentId === '22-00374')) {
      console.log('\n✓ SUCCESS: User was deleted and persisted!');
    } else {
      console.log('\n✗ FAILED: User still exists after deletion');
    }
  } catch (e) {
    console.error('ERROR:', e.message, e.code);
    console.error('Stack:', e.stack);
  }
}

main();
