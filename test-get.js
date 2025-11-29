import http from 'http';

function makeRequest(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function test() {
  try {
    // Step 1: Login
    console.log('1. Logging in as admin...');
    const loginRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }, 'studentId=admin123&password=admin123');
    
    console.log('Login Status:', loginRes.status);
    const cookies = loginRes.headers['set-cookie'] ? loginRes.headers['set-cookie'][0] : '';
    console.log('Got session cookie');
    
    // Step 2: GET users (should work)
    console.log('\n2. Testing GET /api/admin/users...');
    const getRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/admin/users',
      method: 'GET',
      headers: {
        'Cookie': cookies,
        'Accept': 'application/json'
      }
    });
    
    console.log('GET Status:', getRes.status);
    console.log('Response length:', getRes.body.length);
    console.log('Is JSON?', getRes.body.startsWith('[') || getRes.body.startsWith('{'));
    if (getRes.body.startsWith('[')) {
      const users = JSON.parse(getRes.body);
      console.log('Users:', users.map(u => u.studentId));
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

test();
