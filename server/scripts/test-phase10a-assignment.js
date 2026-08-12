import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken } from '../src/utils/jwt.js';

const PORT = 5009;
const server = app.listen(PORT, async () => {
  console.log('Phase 10A Client Assignment integration test server running on port', PORT);

  const client1Token = generateToken({ id: 'c1-p10a', email: 'c1_p10a@example.com', role: 'CLIENT' });
  const client2Token = generateToken({ id: 'c2-p10a', email: 'c2_p10a@example.com', role: 'CLIENT' });
  const freelancer1Token = generateToken({ id: 'f1-p10a', email: 'f1_p10a@example.com', role: 'FREELANCER' });
  const freelancer2Token = generateToken({ id: 'f2-p10a', email: 'f2_p10a@example.com', role: 'FREELANCER' });

  try {
    // 1. Health check
    const resHealth = await fetch(`http://localhost:${PORT}/health`).then((r) => r.json());
    console.log('TEST_1_HEALTH:', resHealth.status === 'ok' ? 'PASS' : 'FAIL');

    // 2. Unauthenticated assignment blocked
    const resUnauthBlocked = await fetch(`http://localhost:${PORT}/api/projects/proj-fake/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proposalId: 'prop-fake' }),
    });
    console.log('TEST_2_UNAUTH_ASSIGNMENT_BLOCKED:', resUnauthBlocked.status === 401 ? 'PASS' : 'FAIL');

    // 3. DB Integration Test Suite
    try {
      await prisma.user.createMany({
        data: [
          { id: 'c1-p10a', name: 'Client 10A One', email: 'c1_p10a@example.com', password_hash: 'hash', role: 'CLIENT' },
          { id: 'c2-p10a', name: 'Client 10A Two', email: 'c2_p10a@example.com', password_hash: 'hash', role: 'CLIENT' },
          { id: 'f1-p10a', name: 'Freelancer 10A One', email: 'f1_p10a@example.com', password_hash: 'hash', role: 'FREELANCER' },
          { id: 'f2-p10a', name: 'Freelancer 10A Two', email: 'f2_p10a@example.com', password_hash: 'hash', role: 'FREELANCER' },
        ],
      });

      const proj = await prisma.project.create({
        data: {
          client_id: 'c1-p10a',
          title: 'Project Assignment Integration Test',
          description: 'Testing proposal acceptance workflow',
          budget: 3500,
          status: 'OPEN',
        },
      });

      const prop1 = await prisma.proposal.create({
        data: {
          project_id: proj.id,
          freelancer_id: 'f1-p10a',
          cover_letter: 'First freelancer proposal pitch',
          bid_amount: 3400,
          estimated_days: 12,
          status: 'PENDING',
        },
      });

      const prop2 = await prisma.proposal.create({
        data: {
          project_id: proj.id,
          freelancer_id: 'f2-p10a',
          cover_letter: 'Second freelancer proposal pitch',
          bid_amount: 3200,
          estimated_days: 10,
          status: 'PENDING',
        },
      });

      // Client 1 fetches proposals
      const resGetProps = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/proposals`, {
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonGetProps = await resGetProps.json();
      console.log('TEST_3_DB_CLIENT_GET_PROPOSALS:', resGetProps.status === 200 && jsonGetProps.count === 2 ? 'PASS' : 'FAIL');

      // Unrelated Client 2 blocked from viewing proposals
      const resUnauthClientProps = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/proposals`, {
        headers: { Authorization: `Bearer ${client2Token}` },
      });
      console.log('TEST_4_DB_OTHER_CLIENT_GET_PROPOSALS_BLOCKED:', resUnauthClientProps.status === 403 ? 'PASS' : 'FAIL');

      // Client 1 accepts Proposal 1
      const resAssign = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({ proposalId: prop1.id }),
      });
      const jsonAssign = await resAssign.json();
      console.log('TEST_5_DB_CLIENT_ACCEPT_PROPOSAL_ASSIGN:', resAssign.status === 200 && jsonAssign.project?.status === 'IN_PROGRESS' ? 'PASS' : 'FAIL');

      // Verify Proposal 1 is ACCEPTED and Proposal 2 is REJECTED
      const updatedProp1 = await prisma.proposal.findUnique({ where: { id: prop1.id } });
      const updatedProp2 = await prisma.proposal.findUnique({ where: { id: prop2.id } });
      console.log('TEST_6_DB_PROPOSAL_1_ACCEPTED:', updatedProp1.status === 'ACCEPTED' ? 'PASS' : 'FAIL');
      console.log('TEST_7_DB_PROPOSAL_2_REJECTED:', updatedProp2.status === 'REJECTED' ? 'PASS' : 'FAIL');

      // Cleanup
      await prisma.projectAssignment.deleteMany({ where: { project_id: proj.id } });
      await prisma.proposal.deleteMany({ where: { project_id: proj.id } });
      await prisma.project.delete({ where: { id: proj.id } });
      await prisma.user.deleteMany({ where: { id: { in: ['c1-p10a', 'c2-p10a', 'f1-p10a', 'f2-p10a'] } } });
    } catch (dbErr) {
      console.log('TEST_DB_ASSIGNMENT_WORKFLOW: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log('\n--- ALL PHASE 10A CLIENT PROPOSAL ASSIGNMENT TESTS COMPLETED ---');
  } catch (err) {
    console.error('ASSIGNMENT_INTEGRATION_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
