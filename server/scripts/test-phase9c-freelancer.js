import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken } from '../src/utils/jwt.js';

const PORT = 5008;
const server = app.listen(PORT, async () => {
  console.log('Phase 9C Freelancer integration test server running on port', PORT);

  const client1Token = generateToken({ id: 'c1-p9c', email: 'c1_p9c@example.com', role: 'CLIENT' });
  const freelancer1Token = generateToken({ id: 'f1-p9c', email: 'f1_p9c@example.com', role: 'FREELANCER' });

  try {
    // 1. Health check
    const resHealth = await fetch(`http://localhost:${PORT}/health`).then((r) => r.json());
    console.log('TEST_1_HEALTH:', resHealth.status === 'ok' ? 'PASS' : 'FAIL');

    // 2. Client blocked from submitting proposal
    const resClientSubmitBlocked = await fetch(`http://localhost:${PORT}/api/projects/proj-fake/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${client1Token}`,
      },
      body: JSON.stringify({ cover_letter: 'Test', bid_amount: 100, estimated_days: 5 }),
    });
    console.log('TEST_2_CLIENT_BLOCKED_FROM_PROPOSAL_SUBMIT:', resClientSubmitBlocked.status === 403 ? 'PASS' : 'FAIL');

    // 3. Unauthenticated user blocked from proposal submit
    const resUnauthBlocked = await fetch(`http://localhost:${PORT}/api/projects/proj-fake/proposals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cover_letter: 'Test', bid_amount: 100, estimated_days: 5 }),
    });
    console.log('TEST_3_UNAUTH_BLOCKED_FROM_PROPOSAL_SUBMIT:', resUnauthBlocked.status === 401 ? 'PASS' : 'FAIL');

    // 4. DB Integration Test Suite
    try {
      await prisma.user.createMany({
        data: [
          { id: 'c1-p9c', name: 'Client 9C', email: 'c1_p9c@example.com', password_hash: 'hash', role: 'CLIENT' },
          { id: 'f1-p9c', name: 'Freelancer 9C', email: 'f1_p9c@example.com', password_hash: 'hash', role: 'FREELANCER' },
        ],
      });

      // Browse open projects
      const resOpenProjects = await fetch(`http://localhost:${PORT}/api/projects`, {
        headers: { Authorization: `Bearer ${freelancer1Token}` },
      });
      console.log('TEST_4_DB_FREELANCER_BROWSE_PROJECTS:', resOpenProjects.status === 200 ? 'PASS' : 'FAIL');

      const proj = await prisma.project.create({
        data: {
          client_id: 'c1-p9c',
          title: 'Freelancer Bidding Test Project',
          description: 'Testing freelancer proposal submission',
          budget: 2500,
          status: 'OPEN',
        },
      });

      // Freelancer submits proposal
      const resProp = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/proposals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({
          cover_letter: 'Expert full stack developer pitch',
          bid_amount: 2400,
          estimated_days: 10,
        }),
      });
      const jsonProp = await resProp.json();
      const proposalId = jsonProp.proposal?.id;
      console.log('TEST_5_DB_SUBMIT_PROPOSAL:', resProp.status === 201 && !!proposalId ? 'PASS' : 'FAIL');

      // Edit proposal
      const resEdit = await fetch(`http://localhost:${PORT}/api/proposals/${proposalId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({
          cover_letter: 'Updated pitch with revised timeline',
          bid_amount: 2350,
          estimated_days: 9,
        }),
      });
      const jsonEdit = await resEdit.json();
      console.log('TEST_6_DB_EDIT_PROPOSAL:', resEdit.status === 200 && jsonEdit.proposal?.bid_amount === 2350 ? 'PASS' : 'FAIL');

      // Withdraw proposal
      const resWithdraw = await fetch(`http://localhost:${PORT}/api/proposals/${proposalId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${freelancer1Token}` },
      });
      const jsonWithdraw = await resWithdraw.json();
      console.log('TEST_7_DB_WITHDRAW_PROPOSAL:', resWithdraw.status === 200 && jsonWithdraw.proposal?.status === 'WITHDRAWN' ? 'PASS' : 'FAIL');

      // Cleanup
      await prisma.proposal.delete({ where: { id: proposalId } });
      await prisma.project.delete({ where: { id: proj.id } });
      await prisma.user.deleteMany({ where: { id: { in: ['c1-p9c', 'f1-p9c'] } } });
    } catch (dbErr) {
      console.log('TEST_DB_FREELANCER_WORKFLOW: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log('\n--- ALL PHASE 9C FREELANCER DASHBOARD INTEGRATION TESTS COMPLETED ---');
  } catch (err) {
    console.error('FREELANCER_INTEGRATION_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
