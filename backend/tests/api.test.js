import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { Admin } from '../src/models/Admin.js';
import { Counter } from '../src/models/Counter.js';
import { Student } from '../src/models/Student.js';
import { CollegeEvent } from '../src/models/CollegeEvent.js';
import { Registration } from '../src/models/Registration.js';
import { seedSampleData } from '../src/seed/seedData.js';

let server;
let baseUrl;
let mongodProc = null;
let tempDbDir = null;

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
    srv.on('error', reject);
  });
}

function waitForPort(port, host = '127.0.0.1', timeoutMs = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.connect(port, host);
      socket.on('connect', () => {
        socket.destroy();
        resolve();
      });
      socket.on('error', () => {
        socket.destroy();
        if (Date.now() - started > timeoutMs) {
          reject(new Error(`Timed out waiting for MongoDB on ${host}:${port}`));
        } else {
          setTimeout(attempt, 200);
        }
      });
    };
    attempt();
  });
}

async function resolveTestMongoUri() {
  if (process.env.TEST_MONGODB_URI) {
    return process.env.TEST_MONGODB_URI;
  }

  const defaultMongod = 'C:\\Program Files\\MongoDB\\Server\\9.0\\bin\\mongod.exe';
  try {
    await fs.access(defaultMongod);
    const port = await getFreePort();
    tempDbDir = await fs.mkdtemp(path.join(os.tmpdir(), 'frigga-mongo-test-'));
    mongodProc = spawn(
      defaultMongod,
      ['--dbpath', tempDbDir, '--port', String(port), '--bind_ip', '127.0.0.1'],
      { stdio: 'ignore' }
    );
    await waitForPort(port);
    return `mongodb://127.0.0.1:${port}/college_event_registration_test`;
  } catch {
    return 'mongodb://127.0.0.1:27017/college_event_registration_test';
  }
}

async function apiJson(route, options = {}) {
  const { token, headers = {}, ...rest } = options;
  const res = await fetch(`${baseUrl}${route}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...rest,
  });
  const body = await res.json();
  return { status: res.status, body };
}

async function loginAsDefaultAdmin() {
  const res = await apiJson('/auth/admin/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier: process.env.ADMIN_EMAIL || 'admin@college.edu',
      password: process.env.ADMIN_PASSWORD || 'Admin@123',
    }),
  });
  assert.equal(res.status, 200);
  return res.body.data.token;
}

before(async () => {
  const mongoUri = await resolveTestMongoUri();
  await connectDatabase(mongoUri);
  await Promise.all([
    Admin.init(),
    Student.init(),
    CollegeEvent.init(),
    Registration.init(),
    Counter.init(),
  ]);

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

beforeEach(async () => {
  await Promise.all([
    Registration.deleteMany({}),
    CollegeEvent.deleteMany({}),
    Student.deleteMany({}),
    Admin.deleteMany({}),
    Counter.deleteMany({}),
  ]);
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  if (mongodProc) {
    mongodProc.kill('SIGTERM');
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  if (tempDbDir) {
    await fs.rm(tempDbDir, { recursive: true, force: true });
  }
});

test('GET /api/health reports connected MongoDB', async () => {
  const { status, body } = await apiJson('/health');
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.database, 'connected');
});

test('Student auth: register encrypts password, assigns unique userId, supports login by userId or email, and forgot/reset password', async () => {
  const mismatch = await apiJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      firstName: 'Ananya',
      department: 'CSE',
      email: 'ananya@college.edu',
      password: 'Password123',
      confirmPassword: 'Different123',
    }),
  });
  assert.equal(mismatch.status, 400);

  const missingConfirm = await apiJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      firstName: 'Ananya',
      department: 'CSE',
      email: 'ananya@college.edu',
      password: 'Password123',
    }),
  });
  assert.equal(missingConfirm.status, 400);

  const reg = await apiJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      firstName: 'Ananya',
      department: 'CSE',
      email: 'ananya@college.edu',
      password: 'Password123',
      confirmPassword: 'Password123',
    }),
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.data.user.userId, 'STU-0001');
  assert.equal(reg.body.data.user.studentId, 1);
  assert.equal(reg.body.data.user.passwordHash, undefined);
  assert.ok(reg.body.data.token);

  // Confirm stored passwordHash is encrypted in MongoDB
  const stored = await Student.findOne({ studentId: 1 }).select('+passwordHash').lean();
  assert.notEqual(stored.passwordHash, 'Password123');
  assert.ok(stored.passwordHash.includes(':'));

  // Login by Email
  const loginByEmail = await apiJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'ananya@college.edu', password: 'Password123' }),
  });
  assert.equal(loginByEmail.status, 200);
  assert.equal(loginByEmail.body.data.user.userId, 'STU-0001');

  // Login by Unique User ID
  const loginByUserId = await apiJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'STU-0001', password: 'Password123' }),
  });
  assert.equal(loginByUserId.status, 200);
  assert.equal(loginByUserId.body.data.user.email, 'ananya@college.edu');

  // Forgot & Reset Password
  const forgot = await apiJson('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'STU-0001' }),
  });
  assert.equal(forgot.status, 200);
  const code = forgot.body.data.resetCodePreview;
  assert.ok(code);

  const reset = await apiJson('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({
      identifier: 'ananya@college.edu',
      resetCode: code,
      newPassword: 'NewPassword456',
      confirmPassword: 'NewPassword456',
    }),
  });
  assert.equal(reset.status, 200);

  const oldPassFail = await apiJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'STU-0001', password: 'Password123' }),
  });
  assert.equal(oldPassFail.status, 401);

  const newPassOk = await apiJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'STU-0001', password: 'NewPassword456' }),
  });
  assert.equal(newPassOk.status, 200);
});

test('RBAC: students cannot access admin portal or reports endpoints', async () => {
  const stu = await apiJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      firstName: 'Ravi',
      department: 'ECE',
      email: 'ravi@college.edu',
      password: 'Password123',
      confirmPassword: 'Password123',
    }),
  });
  const studentToken = stu.body.data.token;

  // Unauthenticated checks -> 401
  const unauthEvent = await apiJson('/events', {
    method: 'POST',
    body: JSON.stringify({ title: 'Unauthorized', date: '2026-12-20', category: 'Technical', capacity: 10 }),
  });
  assert.equal(unauthEvent.status, 401);

  // Student tries admin endpoints -> 403
  const stuCreateEvent = await apiJson('/events', {
    method: 'POST',
    token: studentToken,
    body: JSON.stringify({ title: 'Blocked', date: '2026-12-20', category: 'Technical', capacity: 10 }),
  });
  assert.equal(stuCreateEvent.status, 403);

  const stuListStudents = await apiJson('/students', { token: studentToken });
  assert.equal(stuListStudents.status, 403);

  const stuReports = await apiJson('/reports', { token: studentToken });
  assert.equal(stuReports.status, 403);

  // Student cannot log in via admin login endpoint -> 401
  const stuAdminLogin = await apiJson('/auth/admin/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'ravi@college.edu', password: 'Password123' }),
  });
  assert.equal(stuAdminLogin.status, 401);

  // Admin CAN access admin endpoints & reports
  const adminToken = await loginAsDefaultAdmin();
  const adminCreateEvent = await apiJson('/events', {
    method: 'POST',
    token: adminToken,
    body: JSON.stringify({ title: 'Admin Summit', date: '2026-12-22', category: 'Technical', capacity: 30 }),
  });
  assert.equal(adminCreateEvent.status, 201);

  const adminReports = await apiJson('/reports', { token: adminToken });
  assert.equal(adminReports.status, 200);
});

test('Full JWT registration workflow: capacity limit, duplicate rejection, ownership cancellation, and re-registration', async () => {
  const adminToken = await loginAsDefaultAdmin();

  const s1 = await apiJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      firstName: 'Vishnu',
      department: 'CSE',
      email: 'vishnu.t@college.edu',
      password: 'Password123',
      confirmPassword: 'Password123',
    }),
  });
  const s2 = await apiJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      firstName: 'Srikanth',
      department: 'IT',
      email: 'srikanth.t@college.edu',
      password: 'Password123',
      confirmPassword: 'Password123',
    }),
  });

  const token1 = s1.body.data.token;
  const token2 = s2.body.data.token;
  const student2Id = s2.body.data.user.studentId;

  const ev = await apiJson('/events', {
    method: 'POST',
    token: adminToken,
    body: JSON.stringify({
      title: 'Cloud Workshop',
      date: '2026-12-20',
      category: 'Technical',
      capacity: 1,
    }),
  });
  assert.equal(ev.status, 201);
  const eventId = ev.body.data.eventId;

  // 1. Register student 1 -> succeeds, 0 places left
  const r1 = await apiJson('/registrations', {
    method: 'POST',
    token: token1,
    body: JSON.stringify({ eventId }),
  });
  assert.equal(r1.status, 201);
  assert.equal(r1.body.data.placesLeft, 0);
  const regId = r1.body.data.registration.registrationId;

  // 2. Duplicate registration by student 1 -> rejected (409)
  const dup = await apiJson('/registrations', {
    method: 'POST',
    token: token1,
    body: JSON.stringify({ eventId }),
  });
  assert.equal(dup.status, 409);

  // 3. Registration by student 2 when event is full -> rejected (409)
  const full = await apiJson('/registrations', {
    method: 'POST',
    token: token2,
    body: JSON.stringify({ eventId }),
  });
  assert.equal(full.status, 409);

  // 4. Student 2 cannot cancel student 1's registration -> 403
  const forbiddenCancel = await apiJson(`/registrations/${regId}/cancel`, {
    method: 'PATCH',
    token: token2,
  });
  assert.equal(forbiddenCancel.status, 403);

  // 5. Student 1 cancels own registration -> succeeds, seat opens up
  const ownCancel = await apiJson(`/registrations/${regId}/cancel`, {
    method: 'PATCH',
    token: token1,
  });
  assert.equal(ownCancel.status, 200);
  assert.equal(ownCancel.body.data.registration.status, 'CANCELLED');
  assert.equal(ownCancel.body.data.placesLeft, 1);

  // 6. Student 2 can now register in the freed seat
  const r2 = await apiJson('/registrations', {
    method: 'POST',
    token: token2,
    body: JSON.stringify({ eventId }),
  });
  assert.equal(r2.status, 201);

  // 7. Student 1's /registrations/my preserves CANCELLED record
  const history = await apiJson('/registrations/my', { token: token1 });
  assert.equal(history.status, 200);
  assert.equal(history.body.data.registrations.length, 1);
  assert.equal(history.body.data.registrations[0].status, 'CANCELLED');

  // 8. Admin event participants list shows only ACTIVE participant (student 2)
  const participants = await apiJson(`/events/${eventId}/participants`, { token: adminToken });
  assert.equal(participants.status, 200);
  assert.equal(participants.body.data.participants.length, 1);
  assert.equal(participants.body.data.participants[0].student.studentId, student2Id);
});

test('Seeded data generates expected admin report analytics and formatted text report', async () => {
  const seeded = await seedSampleData();
  assert.equal(seeded.seeded, true);

  const adminToken = await loginAsDefaultAdmin();

  const report = await apiJson('/reports', { token: adminToken });
  assert.equal(report.status, 200);
  assert.equal(report.body.data.summary.totalStudents, 7);
  assert.equal(report.body.data.summary.totalEvents, 5);
  assert.equal(report.body.data.summary.activeRegistrations, 3);
  assert.equal(report.body.data.summary.cancelledRegistrations, 3);
  assert.equal(report.body.data.summary.distinctParticipatingDepartments, 2);
  assert.equal(report.body.data.categoryCounts.Technical, 4);
  assert.equal(report.body.data.categoryCounts.Sports, 1);

  const textRes = await fetch(`${baseUrl}/reports/download`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(textRes.status, 200);
  const textBody = await textRes.text();
  assert.match(textBody, /Cancelled registrations: 3/);
});

test('Admin event update/delete safeguards, search by ID, and student re-registration after cancel', async () => {
  const adminToken = await loginAsDefaultAdmin();

  const stu = await apiJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      firstName: 'Kavya',
      department: 'CSE',
      email: 'kavya@college.edu',
      password: 'Password123',
      confirmPassword: 'Password123',
    }),
  });
  const studentToken = stu.body.data.token;

  const ev = await apiJson('/events', {
    method: 'POST',
    token: adminToken,
    body: JSON.stringify({
      title: 'Robotics Expo',
      date: '2026-12-28',
      category: 'Technical',
      capacity: 2,
    }),
  });
  assert.equal(ev.status, 201);
  const eventId = ev.body.data.eventId;

  // Search by numeric eventId and category
  const byId = await apiJson(`/events?search=${eventId}&category=Technical`);
  assert.equal(byId.status, 200);
  assert.equal(byId.body.data.length, 1);
  assert.equal(byId.body.data[0].title, 'Robotics Expo');

  // Student registers
  const reg1 = await apiJson('/registrations', {
    method: 'POST',
    token: studentToken,
    body: JSON.stringify({ eventId }),
  });
  assert.equal(reg1.status, 201);
  const regId1 = reg1.body.data.registration.registrationId;

  // Admin cannot delete event with active registrations -> 409
  const blockedDelete = await apiJson(`/events/${eventId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(blockedDelete.status, 409);

  // Admin can update event when capacity >= activeCount (1)
  const validUpdate = await apiJson(`/events/${eventId}`, {
    method: 'PUT',
    token: adminToken,
    body: JSON.stringify({
      title: 'Robotics Expo 2026',
      date: '2026-12-28',
      category: 'Technical',
      capacity: 1,
    }),
  });
  assert.equal(validUpdate.status, 200);
  assert.equal(validUpdate.body.data.placesLeft, 0);

  // Student cancels, then re-registers -> allowed, history keeps both records
  const cancelled = await apiJson(`/registrations/${regId1}/cancel`, {
    method: 'PATCH',
    token: studentToken,
  });
  assert.equal(cancelled.status, 200);

  const rereg = await apiJson('/registrations', {
    method: 'POST',
    token: studentToken,
    body: JSON.stringify({ eventId }),
  });
  assert.equal(rereg.status, 201);

  const history = await apiJson('/registrations/my', { token: studentToken });
  assert.equal(history.status, 200);
  assert.equal(history.body.data.registrations.length, 2);
  assert.equal(history.body.data.registrations[0].status, 'ACTIVE');
  assert.equal(history.body.data.registrations[1].status, 'CANCELLED');

  // Cancel second registration so Admin can delete the event cleanly
  await apiJson(`/registrations/${rereg.body.data.registration.registrationId}/cancel`, {
    method: 'PATCH',
    token: studentToken,
  });

  const deleted = await apiJson(`/events/${eventId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(deleted.status, 200);
  assert.equal(deleted.body.data.deleted, true);
});
