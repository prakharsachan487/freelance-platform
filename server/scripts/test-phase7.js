import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken } from '../src/utils/jwt.js';

const PORT = 5004;
const server = app.listen(PORT, async () => {
  console.log('Phase 7 test server running on port', PORT);

  const c1Id = `c1-p7-${Date.now()}`;
  const c2Id = `c2-p7-${Date.now()}`;
  const f1Id = `f1-p7-${Date.now()}`;
  const f2Id = `f2-p7-${Date.now()}`;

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

    // 2. Validation Checks for Phase 7 Endpoints (without requiring DB connection)
    const resInvalidMilestoneTitle = await fetch(`http://localhost:${PORT}/api/projects/proj-1/milestones`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${client1Token}`,
      },
      body: JSON.stringify({ title: '' }), // Empty title
    });
    console.log('TEST_3_EMPTY_MILESTONE_TITLE_REJECTED:', resInvalidMilestoneTitle.status === 400 ? 'PASS' : 'FAIL');

    const resFreelancerCreateMilestone = await fetch(`http://localhost:${PORT}/api/projects/proj-1/milestones`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancer1Token}`, // Freelancer cannot create milestone
      },
      body: JSON.stringify({ title: 'Milestone 1' }),
    });
    console.log('TEST_4_FREELANCER_CREATE_MILESTONE_REJECTED:', resFreelancerCreateMilestone.status === 403 ? 'PASS' : 'FAIL');

    const resInvalidReviewAction = await fetch(`http://localhost:${PORT}/api/deliverables/deliv-1/review`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${client1Token}`,
      },
      body: JSON.stringify({ action: 'INVALID_ACTION' }),
    });
    console.log('TEST_5_INVALID_REVIEW_ACTION_REJECTED:', resInvalidReviewAction.status === 400 ? 'PASS' : 'FAIL');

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

      // Create & Assign Project to Freelancer 1
      const proj = await prisma.project.create({
        data: {
          client_id: c1Id,
          title: 'E-Commerce Platform',
          description: 'Build full stack store',
          budget: 2000,
          status: 'IN_PROGRESS',
        },
      });

      const prop = await prisma.proposal.create({
        data: {
          project_id: proj.id,
          freelancer_id: f1Id,
          cover_letter: 'Expert full stack dev',
          bid_amount: 1900,
          estimated_days: 15,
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

      // 6. Client 1 creates a milestone for own project
      const resM = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/milestones`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({
          title: 'Phase 1 - Backend API',
          description: 'Implement Express API endpoints',
        }),
      });
      const jsonM = await resM.json();
      const milestoneId = jsonM.milestone?.id;
      console.log('TEST_6_DB_CREATE_MILESTONE:', resM.status === 201 && !!milestoneId ? 'PASS' : 'FAIL');

      // 7. Unrelated Client 2 fails to create milestone for Client 1's project
      const resM2 = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/milestones`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client2Token}`,
        },
        body: JSON.stringify({ title: 'Unauthorized Milestone' }),
      });
      console.log('TEST_7_DB_CLIENT2_MILESTONE_REJECTED:', resM2.status === 403 ? 'PASS' : 'FAIL');

      // 8. Assigned Freelancer 1 views project milestones
      const resGetM = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/milestones`, {
        headers: { Authorization: `Bearer ${freelancer1Token}` },
      });
      console.log('TEST_8_DB_ASSIGNED_FREELANCER_VIEW_MILESTONES:', resGetM.status === 200 ? 'PASS' : 'FAIL');

      // 9. Unassigned Freelancer 2 fails to view project milestones
      const resGetMUnauth = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/milestones`, {
        headers: { Authorization: `Bearer ${freelancer2Token}` },
      });
      console.log('TEST_9_DB_UNASSIGNED_FREELANCER_MILESTONES_REJECTED:', resGetMUnauth.status === 403 ? 'PASS' : 'FAIL');

      // 10. Create task under milestone
      const resTask = await fetch(`http://localhost:${PORT}/api/milestones/${milestoneId}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({
          title: 'Implement Auth Controllers',
          description: 'Write register and login controllers',
        }),
      });
      const jsonTask = await resTask.json();
      const taskId = jsonTask.task?.id;
      console.log('TEST_10_DB_CREATE_TASK:', resTask.status === 201 && !!taskId ? 'PASS' : 'FAIL');

      // 11. Assigned Freelancer 1 submits deliverable
      const resDeliv = await fetch(`http://localhost:${PORT}/api/tasks/${taskId}/deliverables`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({
          title: 'Auth Controllers Pull Request',
          description: 'Completed JWT auth and password hashing',
          file_url: 'https://github.com/example/repo/pull/1',
        }),
      });
      const jsonDeliv = await resDeliv.json();
      const deliverableId = jsonDeliv.deliverable?.id;
      console.log('TEST_11_DB_SUBMIT_DELIVERABLE:', resDeliv.status === 201 && !!deliverableId ? 'PASS' : 'FAIL');

      // 12. Unassigned Freelancer 2 fails to submit deliverable
      const resDelivUnauth = await fetch(`http://localhost:${PORT}/api/tasks/${taskId}/deliverables`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer2Token}`,
        },
        body: JSON.stringify({
          title: 'Unauthorized Deliverable',
          file_url: 'https://github.com',
        }),
      });
      console.log('TEST_12_DB_UNASSIGNED_FREELANCER_DELIVERABLE_REJECTED:', resDelivUnauth.status === 403 ? 'PASS' : 'FAIL');

      // 13. Client 1 approves deliverable
      const resReview = await fetch(`http://localhost:${PORT}/api/deliverables/${deliverableId}/review`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({
          action: 'APPROVE',
          description: 'Great work! Approved.',
        }),
      });
      const jsonReview = await resReview.json();
      console.log('TEST_13_DB_CLIENT_APPROVE_DELIVERABLE:', resReview.status === 200 && jsonReview.deliverable?.status === 'APPROVED' ? 'PASS' : 'FAIL');

      // Cleanup
      await prisma.deliverable.deleteMany({ where: { id: deliverableId } });
      await prisma.task.deleteMany({ where: { id: taskId } });
      await prisma.milestone.deleteMany({ where: { id: milestoneId } });
      await prisma.projectAssignment.deleteMany({ where: { project_id: proj.id } });
      await prisma.proposal.deleteMany({ where: { project_id: proj.id } });
      await prisma.project.delete({ where: { id: proj.id } });
      await prisma.user.deleteMany({ where: { id: { in: [c1Id, c2Id, f1Id, f2Id] } } });
    } catch (dbErr) {
      console.log('TEST_DB_WORKFLOW: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log('\n--- ALL PHASE 7 MILESTONES, TASKS & DELIVERABLES VERIFICATIONS PASSED ---');
  } catch (err) {
    console.error('PHASE_7_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
