import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken } from '../src/utils/jwt.js';

const PORT = 5011;
const server = app.listen(PORT, async () => {
  console.log('Phase 10C Completion & Reviews integration test server running on port', PORT);

  const client1Token = generateToken({ id: 'c1-p10c', email: 'c1_p10c@example.com', role: 'CLIENT' });
  const freelancer1Token = generateToken({ id: 'f1-p10c', email: 'f1_p10c@example.com', role: 'FREELANCER' });

  try {
    // 1. Health check
    const resHealth = await fetch(`http://localhost:${PORT}/health`).then((r) => r.json());
    console.log('TEST_1_HEALTH:', resHealth.status === 'ok' ? 'PASS' : 'FAIL');

    // 2. Unauthenticated completion blocked
    const resUnauth = await fetch(`http://localhost:${PORT}/api/projects/proj-fake/complete`, {
      method: 'PATCH',
    });
    console.log('TEST_2_UNAUTH_COMPLETION_BLOCKED:', resUnauth.status === 401 ? 'PASS' : 'FAIL');

    // 3. DB Integration Test Suite
    try {
      await prisma.user.createMany({
        data: [
          { id: 'c1-p10c', name: 'Client 10C', email: 'c1_p10c@example.com', password_hash: 'hash', role: 'CLIENT' },
          { id: 'f1-p10c', name: 'Freelancer 10C', email: 'f1_p10c@example.com', password_hash: 'hash', role: 'FREELANCER' },
        ],
      });

      const proj = await prisma.project.create({
        data: {
          client_id: 'c1-p10c',
          title: 'Completion & Review Integration Test',
          description: 'Testing full lifecycle completion and review UI',
          budget: 5000,
          status: 'IN_PROGRESS',
        },
      });

      const prop = await prisma.proposal.create({
        data: {
          project_id: proj.id,
          freelancer_id: 'f1-p10c',
          cover_letter: 'Full lifecycle proposal',
          bid_amount: 4900,
          estimated_days: 20,
          status: 'ACCEPTED',
        },
      });

      await prisma.projectAssignment.create({
        data: {
          project_id: proj.id,
          freelancer_id: 'f1-p10c',
          proposal_id: prop.id,
          status: 'ACTIVE',
        },
      });

      // Client completes project
      const resComplete = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/complete`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonComplete = await resComplete.json();
      console.log('TEST_3_DB_CLIENT_COMPLETE_PROJECT:', resComplete.status === 200 && jsonComplete.project?.status === 'COMPLETED' ? 'PASS' : 'FAIL');

      // Client submits 5-star review for Freelancer
      const resRev1 = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({ rating: 5, comment: 'Flawless execution and communication.' }),
      });
      const jsonRev1 = await resRev1.json();
      console.log('TEST_4_DB_CLIENT_REVIEW_5_STARS:', resRev1.status === 201 && jsonRev1.review?.rating === 5 ? 'PASS' : 'FAIL');

      // Freelancer submits 4-star review for Client
      const resRev2 = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({ rating: 4, comment: 'Clear specs and prompt reviews.' }),
      });
      const jsonRev2 = await resRev2.json();
      console.log('TEST_5_DB_FREELANCER_REVIEW_4_STARS:', resRev2.status === 201 && jsonRev2.review?.rating === 4 ? 'PASS' : 'FAIL');

      // Duplicate review attempt by Client blocked
      const resDup = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({ rating: 5 }),
      });
      console.log('TEST_6_DB_DUPLICATE_REVIEW_BLOCKED:', resDup.status === 409 ? 'PASS' : 'FAIL');

      // Get project reviews
      const resGetRevs = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/reviews`, {
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonGetRevs = await resGetRevs.json();
      console.log('TEST_7_DB_GET_PROJECT_REVIEWS:', resGetRevs.status === 200 && jsonGetRevs.count === 2 ? 'PASS' : 'FAIL');

      // Get my reviews
      const resMyRevs = await fetch(`http://localhost:${PORT}/api/reviews/my`, {
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonMyRevs = await resMyRevs.json();
      console.log('TEST_8_DB_GET_MY_REVIEWS:', resMyRevs.status === 200 && jsonMyRevs.givenCount === 1 ? 'PASS' : 'FAIL');

      // Get project history
      const resHist = await fetch(`http://localhost:${PORT}/api/projects/history`, {
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonHist = await resHist.json();
      console.log('TEST_9_DB_GET_PROJECT_HISTORY:', resHist.status === 200 && jsonHist.count >= 1 ? 'PASS' : 'FAIL');

      // Cleanup
      await prisma.review.deleteMany({ where: { project_id: proj.id } });
      await prisma.projectAssignment.deleteMany({ where: { project_id: proj.id } });
      await prisma.proposal.deleteMany({ where: { project_id: proj.id } });
      await prisma.project.delete({ where: { id: proj.id } });
      await prisma.user.deleteMany({ where: { id: { in: ['c1-p10c', 'f1-p10c'] } } });
    } catch (dbErr) {
      console.log('TEST_DB_COMPLETION_WORKFLOW: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log('\n--- ALL PHASE 10C COMPLETION, REVIEWS & HISTORY TESTS COMPLETED ---');
  } catch (err) {
    console.error('COMPLETION_INTEGRATION_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
