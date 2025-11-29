import http from 'http';

// Function to make HTTP requests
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
    console.log('1. Logging in...');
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
    console.log('Cookies:', cookies.substring(0, 100));
    
    // Step 2: Delete user
    console.log('\n2. Deleting user 22-00374...');
    const deleteRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/admin/users/22-00374',
      method: 'DELETE',
      headers: {
        'Cookie': cookies,
        'Accept': 'application/json'
      }
    });
    
    console.log('Delete Status:', deleteRes.status);
    console.log('Delete Response:', deleteRes.body.substring(0, 200));
    
    // Step 3: Get users
    console.log('\n3. Fetching users list...');
    const usersRes = await makeRequest({
      hostname: 'localhost',
      port: 5000,
      path: '/api/admin/users',
      method: 'GET',
      headers: {
        'Cookie': cookies,
        'Accept': 'application/json'
      }
    });
    
    console.log('Users Status:', usersRes.status);
    const users = JSON.parse(usersRes.body);
    console.log('Users:', users.map(u => u.studentId));
    console.log('Is 22-00374 deleted?', !users.some(u => u.studentId === '22-00374'));
    
  } catch (error) {
    console.error('Error:', error);
  }
}

test();
