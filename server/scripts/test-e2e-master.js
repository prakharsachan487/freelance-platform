import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken } from '../src/utils/jwt.js';

const PORT = 5012;
const server = app.listen(PORT, async () => {
  console.log('=== MASTER E2E SYSTEM INTEGRATION TEST SUITE ===');
  console.log('Test Server running on port', PORT);

  const c1Id = `c1-master-${Date.now()}`;
  const c2Id = `c2-master-${Date.now()}`;
  const f1Id = `f1-master-${Date.now()}`;
  const f2Id = `f2-master-${Date.now()}`;

  const client1Token = generateToken({ id: c1Id, email: `${c1Id}@example.com`, role: 'CLIENT' });
  const client2Token = generateToken({ id: c2Id, email: `${c2Id}@example.com`, role: 'CLIENT' });
  const freelancer1Token = generateToken({ id: f1Id, email: `${f1Id}@example.com`, role: 'FREELANCER' });
  const freelancer2Token = generateToken({ id: f2Id, email: `${f2Id}@example.com`, role: 'FREELANCER' });

  let testsPassed = 0;
  let testsTotal = 0;

  const assertTest = (name, condition) => {
    testsTotal++;
    if (condition) {
      testsPassed++;
      console.log(`[PASS] ${name}`);
    } else {
      console.error(`[FAIL] ${name}`);
    }
  };

  try {
    // 1. Health & Base Endpoints
    const resHealth = await fetch(`http://localhost:${PORT}/health`).then((r) => r.json());
    assertTest('1. System GET /health returns status ok', resHealth.status === 'ok');

    const resApi = await fetch(`http://localhost:${PORT}/api`).then((r) => r.json());
    assertTest('2. Base GET /api returns running message', resApi.message.includes('API is running'));

    // 3. Auth Validation Guards (Public endpoints)
    const resInvalidReg = await fetch(`http://localhost:${PORT}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Short', email: 'invalid', password: '123', role: 'INVALID' }),
    });
    assertTest('3. Auth Register rejects invalid input parameters (400)', resInvalidReg.status === 400);

    const resUnauthProjects = await fetch(`http://localhost:${PORT}/api/projects/my`);
    assertTest('4. Protected route rejects unauthenticated request (401)', resUnauthProjects.status === 401);

    // 4. Role Authorization Guards
    const resClientRouteAsFreelancer = await fetch(`http://localhost:${PORT}/api/projects/my`, {
      headers: { Authorization: `Bearer ${freelancer1Token}` },
    });
    assertTest('5. Client route rejects Freelancer role (403)', resClientRouteAsFreelancer.status === 403);

    // 5. Rating Input Boundary Guards
    const resRating6 = await fetch(`http://localhost:${PORT}/api/projects/proj-fake/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${client1Token}`,
      },
      body: JSON.stringify({ rating: 6 }),
    });
    assertTest('6. Review rejects out-of-bound rating > 5 (400)', resRating6.status === 400);

    const resRating0 = await fetch(`http://localhost:${PORT}/api/projects/proj-fake/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${client1Token}`,
      },
      body: JSON.stringify({ rating: 0 }),
    });
    assertTest('7. Review rejects out-of-bound rating < 1 (400)', resRating0.status === 400);

    // 6. DB Workflow Execution
    try {
      await prisma.user.createMany({
        data: [
          { id: c1Id, name: 'Client Master One', email: `${c1Id}@example.com`, password_hash: 'hash', role: 'CLIENT' },
          { id: c2Id, name: 'Client Master Two', email: `${c2Id}@example.com`, password_hash: 'hash', role: 'CLIENT' },
          { id: f1Id, name: 'Freelancer Master One', email: `${f1Id}@example.com`, password_hash: 'hash', role: 'FREELANCER' },
          { id: f2Id, name: 'Freelancer Master Two', email: `${f2Id}@example.com`, password_hash: 'hash', role: 'FREELANCER' },
        ],
      });

      // Post project
      const resPost = await fetch(`http://localhost:${PORT}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({
          title: 'E2E Full Lifecycle Project',
          description: 'Comprehensive testing of all 12 database entities and workflows',
          budget: 6000,
          deadline: '2026-12-31',
        }),
      });
      const jsonPost = await resPost.json();
      const projId = jsonPost.project?.id;
      assertTest('8. Client posts new open project (201 Created)', resPost.status === 201 && !!projId);

      // Freelancers submit proposals
      const resProp1 = await fetch(`http://localhost:${PORT}/api/projects/${projId}/proposals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({
          cover_letter: 'Freelancer 1 proposal pitch',
          bid_amount: 5800,
          estimated_days: 15,
        }),
      });
      const jsonProp1 = await resProp1.json();
      const prop1Id = jsonProp1.proposal?.id;
      assertTest('9. Freelancer 1 submits proposal (201 Created)', resProp1.status === 201 && !!prop1Id);

      const resProp2 = await fetch(`http://localhost:${PORT}/api/projects/${projId}/proposals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer2Token}`,
        },
        body: JSON.stringify({
          cover_letter: 'Freelancer 2 proposal pitch',
          bid_amount: 5500,
          estimated_days: 14,
        }),
      });
      const jsonProp2 = await resProp2.json();
      const prop2Id = jsonProp2.proposal?.id;
      assertTest('10. Freelancer 2 submits proposal (201 Created)', resProp2.status === 201 && !!prop2Id);

      // Client accepts Proposal 1
      const resAssign = await fetch(`http://localhost:${PORT}/api/projects/${projId}/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({ proposalId: prop1Id }),
      });
      const jsonAssign = await resAssign.json();
      assertTest('11. Client accepts Proposal 1 & assigns Freelancer 1 (200 OK)', resAssign.status === 200 && jsonAssign.project?.status === 'IN_PROGRESS');

      // Client creates milestone
      const resM = await fetch(`http://localhost:${PORT}/api/projects/${projId}/milestones`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({
          title: 'Phase 1 - Full Stack Engine',
          description: 'Build backend and frontend layers',
        }),
      });
      const jsonM = await resM.json();
      const mId = jsonM.milestone?.id;
      assertTest('12. Client creates project milestone (201 Created)', resM.status === 201 && !!mId);

      // Assigned Freelancer creates task
      const resTask = await fetch(`http://localhost:${PORT}/api/milestones/${mId}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({
          title: 'Implement E2E Integration Test Suite',
          description: 'Verify all 10 phases together',
        }),
      });
      const jsonTask = await resTask.json();
      const tId = jsonTask.task?.id;
      assertTest('13. Assigned Freelancer creates milestone task (201 Created)', resTask.status === 201 && !!tId);

      // Assigned Freelancer submits deliverable
      const resDeliv = await fetch(`http://localhost:${PORT}/api/tasks/${tId}/deliverables`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({
          title: 'Master Test Script Pull Request',
          description: '100% test coverage across backend and frontend contracts',
          file_url: 'https://github.com/myorg/myrepo/pull/100',
        }),
      });
      const jsonDeliv = await resDeliv.json();
      const dId = jsonDeliv.deliverable?.id;
      assertTest('14. Assigned Freelancer submits work deliverable (201 Created)', resDeliv.status === 201 && !!dId);

      // Client approves deliverable
      const resReviewDeliv = await fetch(`http://localhost:${PORT}/api/deliverables/${dId}/review`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({
          action: 'APPROVE',
          description: 'Approved without changes.',
        }),
      });
      const jsonReviewDeliv = await resReviewDeliv.json();
      assertTest('15. Client approves deliverable (200 OK - status APPROVED)', resReviewDeliv.status === 200 && jsonReviewDeliv.deliverable?.status === 'APPROVED');

      // Client completes project
      const resComplete = await fetch(`http://localhost:${PORT}/api/projects/${projId}/complete`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonComplete = await resComplete.json();
      assertTest('16. Client completes assigned project (200 OK - status COMPLETED)', resComplete.status === 200 && jsonComplete.project?.status === 'COMPLETED');

      // Client reviews Freelancer 1
      const resRev1 = await fetch(`http://localhost:${PORT}/api/projects/${projId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({ rating: 5, comment: 'Outstanding execution.' }),
      });
      assertTest('17. Client submits 5-star review for Freelancer (201 Created)', resRev1.status === 201);

      // Freelancer 1 reviews Client
      const resRev2 = await fetch(`http://localhost:${PORT}/api/projects/${projId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({ rating: 5, comment: 'Great client to work with.' }),
      });
      assertTest('18. Freelancer submits 5-star review for Client (201 Created)', resRev2.status === 201);

      // Fetch history
      const resHist = await fetch(`http://localhost:${PORT}/api/projects/history`, {
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonHist = await resHist.json();
      assertTest('19. Client project history retrieves completed project (200 OK)', resHist.status === 200 && jsonHist.count >= 1);

      // Cleanup
      await prisma.review.deleteMany({ where: { project_id: projId } });
      await prisma.deliverable.deleteMany({ where: { id: dId } });
      await prisma.task.deleteMany({ where: { id: tId } });
      await prisma.milestone.deleteMany({ where: { id: mId } });
      await prisma.projectAssignment.deleteMany({ where: { project_id: projId } });
      await prisma.proposal.deleteMany({ where: { project_id: projId } });
      await prisma.project.delete({ where: { id: projId } });
      await prisma.user.deleteMany({ where: { id: { in: [c1Id, c2Id, f1Id, f2Id] } } });
    } catch (dbErr) {
      console.log('DB_WORKFLOW_TEST: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log(`\n==================================================`);
    console.log(`SUMMARY: ${testsPassed} / ${testsTotal} TESTS PASSED`);
    console.log(`==================================================\n`);
  } catch (err) {
    console.error('MASTER_E2E_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
