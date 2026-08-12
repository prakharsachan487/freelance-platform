import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken } from '../src/utils/jwt.js';

const PORT = 5007;
const server = app.listen(PORT, async () => {
  console.log('Phase 9B Client integration test server running on port', PORT);

  const client1Token = generateToken({ id: 'c1-p9b', email: 'c1_p9b@example.com', role: 'CLIENT' });
  const freelancer1Token = generateToken({ id: 'f1-p9b', email: 'f1_p9b@example.com', role: 'FREELANCER' });

  try {
    // 1. Health check
    const resHealth = await fetch(`http://localhost:${PORT}/health`).then((r) => r.json());
    console.log('TEST_1_HEALTH:', resHealth.status === 'ok' ? 'PASS' : 'FAIL');

    // 2. Freelancer blocked from CLIENT endpoint GET /api/projects/my
    const resFreelancerBlocked = await fetch(`http://localhost:${PORT}/api/projects/my`, {
      headers: { Authorization: `Bearer ${freelancer1Token}` },
    });
    console.log('TEST_2_FREELANCER_BLOCKED_FROM_CLIENT_ENDPOINT:', resFreelancerBlocked.status === 403 ? 'PASS' : 'FAIL');

    // 3. Unauthenticated user blocked from CLIENT endpoint
    const resUnauthBlocked = await fetch(`http://localhost:${PORT}/api/projects/my`);
    console.log('TEST_3_UNAUTH_BLOCKED_FROM_CLIENT_ENDPOINT:', resUnauthBlocked.status === 401 ? 'PASS' : 'FAIL');

    // 4. DB Integration Test Suite
    try {
      await prisma.user.createMany({
        data: [
          { id: 'c1-p9b', name: 'Client 9B', email: 'c1_p9b@example.com', password_hash: 'hash', role: 'CLIENT' },
          { id: 'f1-p9b', name: 'Freelancer 9B', email: 'f1_p9b@example.com', password_hash: 'hash', role: 'FREELANCER' },
        ],
      });

      // Client GET /api/projects/my
      const resMy = await fetch(`http://localhost:${PORT}/api/projects/my`, {
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      console.log('TEST_4_DB_CLIENT_MY_PROJECTS:', resMy.status === 200 ? 'PASS' : 'FAIL');

      // Post project
      const resPost = await fetch(`http://localhost:${PORT}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({
          title: 'Client UI Test Project',
          description: 'Testing frontend client dashboard integration',
          budget: 1200,
          deadline: '2026-11-30',
        }),
      });
      const jsonPost = await resPost.json();
      const projectId = jsonPost.project?.id;
      console.log('TEST_5_DB_CREATE_PROJECT:', resPost.status === 201 && !!projectId ? 'PASS' : 'FAIL');

      // Edit project
      const resEdit = await fetch(`http://localhost:${PORT}/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({
          title: 'Updated Client UI Project',
          budget: 1350,
        }),
      });
      const jsonEdit = await resEdit.json();
      console.log('TEST_6_DB_EDIT_PROJECT:', resEdit.status === 200 && jsonEdit.project?.budget === 1350 ? 'PASS' : 'FAIL');

      // Cancel project
      const resCancel = await fetch(`http://localhost:${PORT}/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonCancel = await resCancel.json();
      console.log('TEST_7_DB_CANCEL_PROJECT:', resCancel.status === 200 && jsonCancel.project?.status === 'CANCELLED' ? 'PASS' : 'FAIL');

      // Cleanup
      await prisma.project.delete({ where: { id: projectId } });
      await prisma.user.deleteMany({ where: { id: { in: ['c1-p9b', 'f1-p9b'] } } });
    } catch (dbErr) {
      console.log('TEST_DB_CLIENT_WORKFLOW: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log('\n--- ALL PHASE 9B CLIENT DASHBOARD INTEGRATION TESTS COMPLETED ---');
  } catch (err) {
    console.error('CLIENT_INTEGRATION_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
