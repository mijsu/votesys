import http from 'http';

function makeRequest(method, path, data, cookies) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    };
    
    if (cookies) {
      options.headers['Cookie'] = cookies;
    }
    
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
    // Login
    console.log('[TEST] Step 1: Logging in...');
    const loginRes = await makeRequest('POST', '/api/login', 'studentId=admin123&password=admin123', null);
    const cookies = loginRes.headers['set-cookie'] ? loginRes.headers['set-cookie'][0].split(';')[0] : '';
    console.log('[TEST] Login status:', loginRes.status);
    console.log('[TEST] Cookies:', cookies.substring(0, 80) + '...');
    
    // Get users before delete
    console.log('\n[TEST] Step 2: Getting users before delete...');
    const getBeforeRes = await makeRequest('GET', '/api/admin/users', null, cookies);
    const usersBefore = JSON.parse(getBeforeRes.body);
    console.log('[TEST] Users before:', usersBefore.map(u => u.studentId));
    console.log('[TEST] 22-00374 exists before?', usersBefore.some(u => u.studentId === '22-00374'));
    
    // Delete user
    console.log('\n[TEST] Step 3: Deleting user 22-00374...');
    const deleteRes = await makeRequest('DELETE', '/api/admin/users/22-00374', null, cookies);
    console.log('[TEST] Delete status:', deleteRes.status);
    console.log('[TEST] Delete response:', deleteRes.body.substring(0, 150));
    
    // Get users after delete (immediately)
    await new Promise(resolve => setTimeout(resolve, 500)); // Wait 500ms for file I/O
    console.log('\n[TEST] Step 4: Getting users after delete (immediately)...');
    const getAfterRes = await makeRequest('GET', '/api/admin/users', null, cookies);
    const usersAfter = JSON.parse(getAfterRes.body);
    console.log('[TEST] Users after:', usersAfter.map(u => u.studentId));
    console.log('[TEST] 22-00374 exists after?', usersAfter.some(u => u.studentId === '22-00374'));
    
    console.log('\n[TEST] Test complete!');
    
  } catch (error) {
    console.error('[TEST] Error:', error);
  }
}

test();
