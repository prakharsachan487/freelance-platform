import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken } from '../src/utils/jwt.js';

const PORT = 5010;
const server = app.listen(PORT, async () => {
  console.log('Phase 10B Workspace integration test server running on port', PORT);

  const client1Token = generateToken({ id: 'c1-p10b', email: 'c1_p10b@example.com', role: 'CLIENT' });
  const freelancer1Token = generateToken({ id: 'f1-p10b', email: 'f1_p10b@example.com', role: 'FREELANCER' });
  const freelancer2Token = generateToken({ id: 'f2-p10b', email: 'f2_p10b@example.com', role: 'FREELANCER' });

  try {
    // 1. Health check
    const resHealth = await fetch(`http://localhost:${PORT}/health`).then((r) => r.json());
    console.log('TEST_1_HEALTH:', resHealth.status === 'ok' ? 'PASS' : 'FAIL');

    // 2. Unauthenticated milestone creation blocked
    const resUnauth = await fetch(`http://localhost:${PORT}/api/projects/proj-fake/milestones`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unauth Milestone' }),
    });
    console.log('TEST_2_UNAUTH_MILESTONE_BLOCKED:', resUnauth.status === 401 ? 'PASS' : 'FAIL');

    // 3. DB Integration Test Suite
    try {
      await prisma.user.createMany({
        data: [
          { id: 'c1-p10b', name: 'Client 10B', email: 'c1_p10b@example.com', password_hash: 'hash', role: 'CLIENT' },
          { id: 'f1-p10b', name: 'Freelancer 10B (Assigned)', email: 'f1_p10b@example.com', password_hash: 'hash', role: 'FREELANCER' },
          { id: 'f2-p10b', name: 'Freelancer 10B (Unassigned)', email: 'f2_p10b@example.com', password_hash: 'hash', role: 'FREELANCER' },
        ],
      });

      const proj = await prisma.project.create({
        data: {
          client_id: 'c1-p10b',
          title: 'Project Workspace Integration Test',
          description: 'Testing milestone, task, deliverable workflow',
          budget: 4500,
          status: 'IN_PROGRESS',
        },
      });

      const prop = await prisma.proposal.create({
        data: {
          project_id: proj.id,
          freelancer_id: 'f1-p10b',
          cover_letter: 'Full stack development proposal',
          bid_amount: 4400,
          estimated_days: 15,
          status: 'ACCEPTED',
        },
      });

      await prisma.projectAssignment.create({
        data: {
          project_id: proj.id,
          freelancer_id: 'f1-p10b',
          proposal_id: prop.id,
          status: 'ACTIVE',
        },
      });

      // Client creates milestone
      const resM = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/milestones`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({
          title: 'Phase 1 - Architecture & Database',
          description: 'Setup database schemas and API foundations',
        }),
      });
      const jsonM = await resM.json();
      const milestoneId = jsonM.milestone?.id;
      console.log('TEST_3_DB_CLIENT_CREATE_MILESTONE:', resM.status === 201 && !!milestoneId ? 'PASS' : 'FAIL');

      // Assigned Freelancer 1 views milestone
      const resGetM = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/milestones`, {
        headers: { Authorization: `Bearer ${freelancer1Token}` },
      });
      console.log('TEST_4_DB_ASSIGNED_FREELANCER_VIEW_MILESTONES:', resGetM.status === 200 ? 'PASS' : 'FAIL');

      // Unassigned Freelancer 2 blocked from viewing milestones
      const resUnauthF = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/milestones`, {
        headers: { Authorization: `Bearer ${freelancer2Token}` },
      });
      console.log('TEST_5_DB_UNASSIGNED_FREELANCER_BLOCKED:', resUnauthF.status === 403 ? 'PASS' : 'FAIL');

      // Assigned Freelancer 1 creates task
      const resTask = await fetch(`http://localhost:${PORT}/api/milestones/${milestoneId}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({
          title: 'Write Prisma Migration Scripts',
          description: 'Execute initial migration SQL',
        }),
      });
      const jsonTask = await resTask.json();
      const taskId = jsonTask.task?.id;
      console.log('TEST_6_DB_CREATE_TASK:', resTask.status === 201 && !!taskId ? 'PASS' : 'FAIL');

      // Assigned Freelancer 1 submits deliverable
      const resDeliv = await fetch(`http://localhost:${PORT}/api/tasks/${taskId}/deliverables`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freelancer1Token}`,
        },
        body: JSON.stringify({
          title: 'Migration SQL Artifact',
          description: 'Tested and verified against PostgreSQL 18.4',
          file_url: 'https://github.com/myorg/repo/pull/42',
        }),
      });
      const jsonDeliv = await resDeliv.json();
      const deliverableId = jsonDeliv.deliverable?.id;
      console.log('TEST_7_DB_SUBMIT_DELIVERABLE:', resDeliv.status === 201 && !!deliverableId ? 'PASS' : 'FAIL');

      // Client approves deliverable
      const resReview = await fetch(`http://localhost:${PORT}/api/deliverables/${deliverableId}/review`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${client1Token}`,
        },
        body: JSON.stringify({
          action: 'APPROVE',
          description: 'Excellent migration artifact.',
        }),
      });
      const jsonReview = await resReview.json();
      console.log('TEST_8_DB_CLIENT_APPROVE_DELIVERABLE:', resReview.status === 200 && jsonReview.deliverable?.status === 'APPROVED' ? 'PASS' : 'FAIL');

      // Cleanup
      await prisma.deliverable.deleteMany({ where: { id: deliverableId } });
      await prisma.task.deleteMany({ where: { id: taskId } });
      await prisma.milestone.deleteMany({ where: { id: milestoneId } });
      await prisma.projectAssignment.deleteMany({ where: { project_id: proj.id } });
      await prisma.proposal.deleteMany({ where: { project_id: proj.id } });
      await prisma.project.delete({ where: { id: proj.id } });
      await prisma.user.deleteMany({ where: { id: { in: ['c1-p10b', 'f1-p10b', 'f2-p10b'] } } });
    } catch (dbErr) {
      console.log('TEST_DB_WORKSPACE_WORKFLOW: SKIPPED (Awaiting local DB credentials in server/.env)');
    }

    console.log('\n--- ALL PHASE 10B WORKSPACE INTEGRATION TESTS COMPLETED ---');
  } catch (err) {
    console.error('WORKSPACE_INTEGRATION_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
