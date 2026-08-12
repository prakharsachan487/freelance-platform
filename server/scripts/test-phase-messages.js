import app from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { generateToken } from '../src/utils/jwt.js';

const PORT = 5014;
const server = app.listen(PORT, async () => {
  console.log('=== PROJECT PERSISTENT MESSAGING TEST SUITE ===');

  const c1Id = `c-msg-${Date.now()}`;
  const f1Id = `f-msg-${Date.now()}`;

  const clientToken = generateToken({ id: c1Id, email: `${c1Id}@example.com`, role: 'CLIENT' });
  const freelancerToken = generateToken({ id: f1Id, email: `${f1Id}@example.com`, role: 'FREELANCER' });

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
    await prisma.user.createMany({
      data: [
        { id: c1Id, name: 'Client Messaging Test', email: `${c1Id}@example.com`, password_hash: 'hash', role: 'CLIENT' },
        { id: f1Id, name: 'Freelancer Messaging Test', email: `${f1Id}@example.com`, password_hash: 'hash', role: 'FREELANCER' },
      ],
    });

    const proj = await prisma.project.create({
      data: {
        client_id: c1Id,
        title: 'Messaging Feature Project',
        description: 'Testing persistent project-specific messaging',
        budget: 2000,
        status: 'IN_PROGRESS',
      },
    });

    const prop = await prisma.proposal.create({
      data: {
        project_id: proj.id,
        freelancer_id: f1Id,
        cover_letter: 'Pitch',
        bid_amount: 2000,
        estimated_days: 5,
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

    // 1. Client sends message
    const resSend1 = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clientToken}`,
      },
      body: JSON.stringify({ content: 'Hello Freelancer, please review mobile responsiveness.' }),
    });
    const jsonSend1 = await resSend1.json();
    assertTest('1. Client sends project message (201 Created)', resSend1.status === 201 && jsonSend1.data?.content.includes('mobile responsiveness'));

    // 2. Freelancer sends message
    const resSend2 = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freelancerToken}`,
      },
      body: JSON.stringify({ content: 'Sure thing Client, I am working on it today.' }),
    });
    const jsonSend2 = await resSend2.json();
    assertTest('2. Freelancer sends reply message (201 Created)', resSend2.status === 201 && jsonSend2.data?.content.includes('working on it'));

    // 3. Fetch project messages
    const resGet = await fetch(`http://localhost:${PORT}/api/projects/${proj.id}/messages`, {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    const jsonGet = await resGet.json();
    assertTest('3. Client retrieves project message history (200 OK, count 2)', resGet.status === 200 && jsonGet.count === 2);

    // Cleanup
    await prisma.message.deleteMany({ where: { project_id: proj.id } });
    await prisma.projectAssignment.deleteMany({ where: { project_id: proj.id } });
    await prisma.proposal.deleteMany({ where: { project_id: proj.id } });
    await prisma.project.delete({ where: { id: proj.id } });
    await prisma.user.deleteMany({ where: { id: { in: [c1Id, f1Id] } } });

    console.log(`\n==================================================`);
    console.log(`MESSAGING SUMMARY: ${testsPassed} / ${testsTotal} TESTS PASSED`);
    console.log(`==================================================\n`);
  } catch (err) {
    console.error('MESSAGING_TEST_FAILED:', err.message);
  } finally {
    server.close();
    process.exit(0);
  }
});
