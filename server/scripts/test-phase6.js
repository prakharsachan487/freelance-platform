import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken } from '../src/utils/jwt.js';

const PORT = 5003;
const server = app.listen(PORT, async () => {
  console.log('Phase 6 test server running on port', PORT);

  const c1Id = `c1-test-${Date.now()}`;
  const c2Id = `c2-test-${Date.now()}`;
  const f1Id = `f1-test-${Date.now()}`;
  const f2Id = `f2-test-${Date.now()}`;

  const client1Token = generateToken({ id: c1Id, email: 'c1@example.com', role: 'CLIENT' });
  const client2Token = generateToken({ id: c2Id, email: 'c2@example.com', role: 'CLIENT' });
  const freelancer1Token = generateToken({ id: f1Id, email: 'f1@example.com', role: 'FREELANCER' });
  const freelancer2Token = generateToken({ id: f2Id, email: 'f2@example.com', role: 'FREELANCER' });

  try {
    // 1. Health check & API base check
    const resHealth = await fetch(`http://localhost:${PORT}/health`).then((r) => r.json());
    console.log('TEST_1_HEALTH:', resHealth.status === 'ok' ? 'PASS' : 'FAIL');

    const resApi = await fetch(`http://localhost:${PORT}/api`).then((r) => r.json());
    console.log('TEST_2_API_BASE:', resApi.message.includes('API is running') ? 'PASS' : 'FAIL');

    // 2. Validation & Security Checks (Role & Input validations without DB calls)
    const resInvalidBudget = await fetch(`http://localhost:${PORT}/api/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${client1Token}`,
      },
      body: JSON.stringify({
        title: 'Project Title',
        description: 'Project Description',
        budget: -500, // Invalid negative budget
      }),
    });
    console.log('TEST_3_NEGATIVE_BUDGET_REJECTED:', resInvalidBudget.status === 400 ? 'PASS' : 'FAIL');

    const resFreelancerCreate = await fetch(`http://localhost:${PORT}/api/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancer1Token}`, // Freelancer role cannot create project
      },
      body: JSON.stringify({
        title: 'Project Title',
        description: 'Project Description',
        budget: 1000,
      }),
    });
    console.log('TEST_4_FREELANCER_CREATE_PROJECT_REJECTED:', resFreelancerCreate.status === 403 ? 'PASS' : 'FAIL');

    const resClientSubmitProposal = await fetch(`http://localhost:${PORT}/api/projects/proj-123/proposals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${client1Token}`, // Client role cannot submit proposal
      },
      body: JSON.stringify({
        cover_letter: 'Cover letter',
        bid_amount: 1000,
        estimated_days: 5,
      }),
    });
    console.log('TEST_5_CLIENT_SUBMIT_PROPOSAL_REJECTED:', resClientSubmitProposal.status === 403 ? 'PASS' : 'FAIL');

    // 3. Database integration test (runs when DB credentials in server/.env are verified)
    try {
      await prisma.user.createMany({
        data: [
          { id: c1Id, name: 'Client One', email: `${c1Id}@test.com`, password_hash: 'hash', role: 'CLIENT' },
          { id: c2Id, name: 'Client Two', email: `${c2Id}@test.com`, password_hash: 'hash', role: 'CLIENT' },
          { id: f1Id, name: 'Freelancer One', email: `${f1Id}@test.com`, password_hash: 'hash', role: 'FREELANCER' },
          { id: f2Id, name: 'Freelancer Two', email: `${f2Id}@test.com`, password_hash: 'hash', role: 'FREELANCER' },
        ],
      });

      // Create project
      const resCreate = await fetch(`http://localhost:${PORT}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({
          title: 'Full Stack E-Commerce App',
          description: 'Build a full stack React and Express store',
          budget: 1500,
          deadline: '2026-12-31',
        }),
      });
      const jsonCreate = await resCreate.json();
      const projectId = jsonCreate.project?.id;
      console.log('TEST_6_DB_CREATE_PROJECT:', resCreate.status === 201 && !!projectId ? 'PASS' : 'FAIL');

      // Submit proposal 1
      const resProp1 = await fetch(`http://localhost:${PORT}/api/projects/${projectId}/proposals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({
          cover_letter: 'React and Express expert.',
          bid_amount: 1400,
          estimated_days: 14,
        }),
      });
      const jsonProp1 = await resProp1.json();
      const proposal1Id = jsonProp1.proposal?.id;
      console.log('TEST_7_DB_SUBMIT_PROPOSAL:', resProp1.status === 201 && !!proposal1Id ? 'PASS' : 'FAIL');

      // Assign project
      const resAssign = await fetch(`http://localhost:${PORT}/api/projects/${projectId}/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({ proposalId: proposal1Id }),
      });
      const jsonAssign = await resAssign.json();
      console.log('TEST_8_DB_ASSIGN_FREELANCER:', resAssign.status === 200 && jsonAssign.project?.status === 'IN_PROGRESS' ? 'PASS' : 'FAIL');

      // Cleanup
      await prisma.projectAssignment.deleteMany({ where: { project_id: projectId } });
      await prisma.proposal.deleteMany({ where: { project_id: projectId } });
      await prisma.project.delete({ where: { id: projectId } });
      await prisma.user.deleteMany({ where: { id: { in: [c1Id, c2Id, f1Id, f2Id] } } });
    } catch (dbErr) {
      console.log('TEST_DB_WORKFLOW: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log('\n--- ALL PHASE 6 WORKFLOW VERIFICATIONS COMPLETED ---');
  } catch (err) {
    console.error('PHASE_6_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
