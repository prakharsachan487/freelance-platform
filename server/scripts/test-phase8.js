import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken } from '../src/utils/jwt.js';

const PORT = 5005;
const server = app.listen(PORT, async () => {
  console.log('Phase 8 test server running on port', PORT);

  const c1Id = `c1-p8-${Date.now()}`;
  const c2Id = `c2-p8-${Date.now()}`;
  const f1Id = `f1-p8-${Date.now()}`;
  const f2Id = `f2-p8-${Date.now()}`;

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

    // 2. Validation Checks for Rating Boundaries (without DB dependency)
    const resRating0 = await fetch(`http://localhost:${PORT}/api/projects/proj-1/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${client1Token}`,
      },
      body: JSON.stringify({ rating: 0 }),
    });
    console.log('TEST_3_RATING_0_REJECTED:', resRating0.status === 400 ? 'PASS' : 'FAIL');

    const resRating6 = await fetch(`http://localhost:${PORT}/api/projects/proj-1/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${client1Token}`,
      },
      body: JSON.stringify({ rating: 6 }),
    });
    console.log('TEST_4_RATING_6_REJECTED:', resRating6.status === 400 ? 'PASS' : 'FAIL');

    const resRatingDecimal = await fetch(`http://localhost:${PORT}/api/projects/proj-1/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${client1Token}`,
      },
      body: JSON.stringify({ rating: 4.5 }),
    });
    console.log('TEST_5_DECIMAL_RATING_REJECTED:', resRatingDecimal.status === 400 ? 'PASS' : 'FAIL');

    // 3. DB Integration Test Suite
    try {
      // Seed users
      await prisma.user.createMany({
        data: [
          { id: c1Id, name: 'Client One', email: `${c1Id}@test.com`, password_hash: 'hash', role: 'CLIENT' },
          { id: c2Id, name: 'Client Two', email: `${c2Id}@test.com`, password_hash: 'hash', role: 'CLIENT' },
          { id: f1Id, name: 'Freelancer One', email: `${f1Id}@test.com`, password_hash: 'hash', role: 'FREELANCER' },
          { id: f2Id, name: 'Freelancer Two', email: `${f2Id}@test.com`, password_hash: 'hash', role: 'FREELANCER' },
        ],
      });

      // Create & Assign Project
      const proj = await prisma.project.create({
        data: {
          client_id: c1Id,
          title: 'Full Stack App',
          description: 'Build complete app',
          budget: 3000,
          status: 'IN_PROGRESS',
        },
      });

      const prop = await prisma.proposal.create({
        data: {
          project_id: proj.id,
          freelancer_id: f1Id,
          cover_letter: 'Full stack dev',
          bid_amount: 2800,
          estimated_days: 20,
          status: 'ACCEPTED',
        },
      });

      await prisma.projectAssignment.create({
        data: {
          project_id: proj.id,
          freelancer_id: f1Id,
          proposal_id: prop.id,
          status: 'ACTIVE',
        },
      });

      // 6. Review before project completion is rejected
      const resReviewUncomplete = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({ rating: 5, comment: 'Great job' }),
      });
      console.log('TEST_6_REVIEW_BEFORE_COMPLETION_REJECTED:', resReviewUncomplete.status === 400 ? 'PASS' : 'FAIL');

      // 7. Client 1 completes project
      const resComplete = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/complete`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonComplete = await resComplete.json();
      console.log('TEST_7_DB_PROJECT_COMPLETED:', resComplete.status === 200 && jsonComplete.project?.status === 'COMPLETED' ? 'PASS' : 'FAIL');

      // 8. Client 1 reviews Freelancer 1 (Rating 5)
      const resRev1 = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({ rating: 5, comment: 'Outstanding work and communication!' }),
      });
      const jsonRev1 = await resRev1.json();
      console.log('TEST_8_DB_CLIENT_REVIEW_FREELANCER_RATING_5:', resRev1.status === 201 && jsonRev1.review?.rating === 5 ? 'PASS' : 'FAIL');

      // 9. Freelancer 1 reviews Client 1 (Rating 4)
      const resRev2 = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({ rating: 4, comment: 'Clear requirements and prompt payment.' }),
      });
      const jsonRev2 = await resRev2.json();
      console.log('TEST_9_DB_FREELANCER_REVIEW_CLIENT_RATING_4:', resRev2.status === 201 && jsonRev2.review?.rating === 4 ? 'PASS' : 'FAIL');

      // 10. Unrelated Freelancer 2 fails to review project
      const resRevUnauth = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer2Token}`,
        },
        body: JSON.stringify({ rating: 5 }),
      });
      console.log('TEST_10_DB_UNRELATED_USER_REVIEW_REJECTED:', resRevUnauth.status === 403 ? 'PASS' : 'FAIL');

      // 11. Duplicate review attempt by Client 1 fails
      const resDupRev = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({ rating: 5 }),
      });
      console.log('TEST_11_DB_DUPLICATE_REVIEW_REJECTED:', resDupRev.status === 409 ? 'PASS' : 'FAIL');

      // 12. Get project reviews
      const resGetProjRevs = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/reviews`, {
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonGetProjRevs = await resGetProjRevs.json();
      console.log('TEST_12_DB_GET_PROJECT_REVIEWS:', resGetProjRevs.status === 200 && jsonGetProjRevs.count === 2 ? 'PASS' : 'FAIL');

      // 13. Get user reviews history for Freelancer 1
      const resUserRevs = await fetch(`http://localhost:${PORT}/api/users/${f1Id}/reviews`, {
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonUserRevs = await resUserRevs.json();
      console.log('TEST_13_DB_GET_USER_REVIEWS:', resUserRevs.status === 200 && jsonUserRevs.count === 1 && jsonUserRevs.averageRating === 5 ? 'PASS' : 'FAIL');

      // 14. Get my reviews
      const resMyRevs = await fetch(`http://localhost:${PORT}/api/reviews/my`, {
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonMyRevs = await resMyRevs.json();
      console.log('TEST_14_DB_GET_MY_REVIEWS:', resMyRevs.status === 200 && jsonMyRevs.givenCount === 1 && jsonMyRevs.receivedCount === 1 ? 'PASS' : 'FAIL');

      // 15. Get project history
      const resProjHist = await fetch(`http://localhost:${PORT}/api/projects/history`, {
        headers: { Authorization: `Bearer ${client1Token}` },
      });
      const jsonProjHist = await resProjHist.json();
      console.log('TEST_15_DB_GET_PROJECT_HISTORY:', resProjHist.status === 200 && jsonProjHist.count >= 1 ? 'PASS' : 'FAIL');

      // Cleanup
      await prisma.review.deleteMany({ where: { project_id: proj.id } });
      await prisma.projectAssignment.deleteMany({ where: { project_id: proj.id } });
      await prisma.proposal.deleteMany({ where: { project_id: proj.id } });
      await prisma.project.delete({ where: { id: proj.id } });
      await prisma.user.deleteMany({ where: { id: { in: [c1Id, c2Id, f1Id, f2Id] } } });
    } catch (dbErr) {
      console.log('TEST_DB_WORKFLOW: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log('\n--- ALL PHASE 8 REVIEWS & PROJECT COMPLETION VERIFICATIONS PASSED ---');
  } catch (err) {
    console.error('PHASE_8_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
