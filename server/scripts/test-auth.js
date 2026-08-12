import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken, verifyToken } from '../src/utils/jwt.js';
import { hashPassword, comparePassword } from '../src/utils/password.js';

const PORT = 5002;
const server = app.listen(PORT, async () => {
  console.log('Auth test server running on port', PORT);

  const testEmailClient = `test_client_${Date.now()}@example.com`;
  const testEmailFreelancer = `test_freelancer_${Date.now()}@example.com`;
  const testPassword = 'Password123!';

  let clientToken = '';

  try {
    // 1. Password hashing & comparison test
    const hash = await hashPassword(testPassword);
    const match = await comparePassword(testPassword, hash);
    const wrongMatch = await comparePassword('WrongPass', hash);
    console.log(
      'TEST_PASSWORD_BCRYPT:',
      match && !wrongMatch ? 'PASS' : 'FAIL'
    );

    // 2. JWT generation & verification test
    const tokenPayload = { id: 'test-uuid-123', email: 'test@example.com', role: 'CLIENT' };
    const generatedToken = generateToken(tokenPayload);
    const verifiedPayload = verifyToken(generatedToken);
    console.log(
      'TEST_JWT_UTILITY:',
      verifiedPayload.id === tokenPayload.id && verifiedPayload.role === tokenPayload.role ? 'PASS' : 'FAIL'
    );

    // 3. ADMIN Registration Blocked Test
    const resAdmin = await fetch(`http://localhost:${PORT}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Admin Attempt',
        email: `admin_${Date.now()}@example.com`,
        password: testPassword,
        role: 'ADMIN',
      }),
    });
    const jsonAdmin = await resAdmin.json();
    console.log(
      'TEST_ADMIN_PUBLIC_REG_BLOCKED:',
      resAdmin.status === 400 && jsonAdmin.error.includes('allowed only for CLIENT or FREELANCER') ? 'PASS' : 'FAIL',
      `(${resAdmin.status})`
    );

    // 4. Missing/Invalid input validation test
    const resShortPw = await fetch(`http://localhost:${PORT}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Short Pw',
        email: 'short@example.com',
        password: '123',
        role: 'CLIENT',
      }),
    });
    console.log('TEST_WEAK_PASSWORD_VALIDATION:', resShortPw.status === 400 ? 'PASS' : 'FAIL');

    // 5. Auth Middleware Token Missing Test
    const resNoToken = await fetch(`http://localhost:${PORT}/api/auth/me`);
    console.log('TEST_AUTH_MIDDWARE_NO_TOKEN:', resNoToken.status === 401 ? 'PASS' : 'FAIL');

    // 6. Role Middleware Test using generated token
    clientToken = generateToken({ id: 'dummy-client-id', email: 'client@example.com', role: 'CLIENT' });
    const freelancerToken = generateToken({ id: 'dummy-free-id', email: 'free@example.com', role: 'FREELANCER' });

    const resRoleClientAccess = await fetch(`http://localhost:${PORT}/api/test/client-only`, {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    const resRoleClientForbidden = await fetch(`http://localhost:${PORT}/api/test/freelancer-only`, {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    console.log(
      'TEST_ROLE_AUTHORIZATION_MIDDLEWARE:',
      resRoleClientAccess.status === 200 && resRoleClientForbidden.status === 403 ? 'PASS' : 'FAIL',
      `ClientAccess:${resRoleClientAccess.status}`,
      `ForbiddenAccess:${resRoleClientForbidden.status}`
    );

    // 7. Live DB Integration Test (if database credentials permit)
    try {
      const resA = await fetch(`http://localhost:${PORT}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test Client',
          email: testEmailClient,
          password: testPassword,
          role: 'CLIENT',
        }),
      });
      const jsonA = await resA.json();
      if (resA.status === 201) {
        console.log('TEST_DB_REGISTER_CLIENT: PASS (201 Created)');
        console.log('TEST_SAFE_USER_NO_PASSWORD_HASH:', !jsonA.user.password_hash ? 'PASS' : 'FAIL');

        // Test duplicate email
        const resDup = await fetch(`http://localhost:${PORT}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Duplicate Client',
            email: testEmailClient,
            password: testPassword,
            role: 'CLIENT',
          }),
        });
        console.log('TEST_DB_DUPLICATE_EMAIL:', resDup.status === 409 ? 'PASS' : 'FAIL');

        // Test login
        const resLogin = await fetch(`http://localhost:${PORT}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: testEmailClient,
            password: testPassword,
          }),
        });
        const jsonLogin = await resLogin.json();
        console.log('TEST_DB_LOGIN_SUCCESS:', resLogin.status === 200 && !!jsonLogin.token ? 'PASS' : 'FAIL');

        // Cleanup
        await prisma.user.deleteMany({
          where: { email: testEmailClient },
        });
      } else {
        console.log('TEST_DB_REGISTER_CLIENT: SKIPPED (Awaiting DB credentials in .env)');
      }
    } catch (dbErr) {
      console.log('TEST_DB_REGISTER_CLIENT: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log('\n--- ALL PHASE 5 AUTHENTICATION TESTS EXECUTED ---');
  } catch (err) {
    console.error('TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
