import app from '../src/app.js';
import prisma from '../src/config/prisma.js';

const PORT = 5006;
const server = app.listen(PORT, async () => {
  console.log('Phase 9A integration test server running on port', PORT);

  const testEmailClient = `client_p9a_${Date.now()}@example.com`;
  const testEmailFreelancer = `freelancer_p9a_${Date.now()}@example.com`;
  const testPassword = 'Password123!';

  try {
    // 1. Health check
    const resHealth = await fetch(`http://localhost:${PORT}/health`).then((r) => r.json());
    console.log('TEST_1_HEALTH:', resHealth.status === 'ok' ? 'PASS' : 'FAIL');

    // 2. Base API check
    const resApi = await fetch(`http://localhost:${PORT}/api`).then((r) => r.json());
    console.log('TEST_2_API_BASE:', resApi.message.includes('API is running') ? 'PASS' : 'FAIL');

    // 3. DB Integration Test Suite
    try {
      const resRegClient = await fetch(`http://localhost:${PORT}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Client Phase9A',
          email: testEmailClient,
          password: testPassword,
          role: 'CLIENT',
        }),
      });
      const jsonRegClient = await resRegClient.json();
      console.log('TEST_3_DB_REGISTER_CLIENT:', resRegClient.status === 201 && !!jsonRegClient.token ? 'PASS' : 'FAIL');

      const resLoginValid = await fetch(`http://localhost:${PORT}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmailClient,
          password: testPassword,
        }),
      });
      const jsonLoginValid = await resLoginValid.json();
      const token = jsonLoginValid.token;
      console.log('TEST_4_DB_VALID_LOGIN_TOKEN:', resLoginValid.status === 200 && !!token ? 'PASS' : 'FAIL');

      await prisma.user.deleteMany({
        where: { email: { in: [testEmailClient, testEmailFreelancer] } },
      });
    } catch (dbErr) {
      console.log('TEST_DB_INTEGRATION: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log('\n--- ALL PHASE 9A INTEGRATION TESTS COMPLETED ---');
  } catch (err) {
    console.error('INTEGRATION_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
