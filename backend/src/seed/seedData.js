import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { Counter, syncSequence } from '../models/Counter.js';
import { Student } from '../models/Student.js';
import { CollegeEvent } from '../models/CollegeEvent.js';
import { Registration } from '../models/Registration.js';
import { REGISTRATION_STATUSES } from '../utils/validators.js';
import { hashPassword } from '../utils/authCrypto.js';
import { ensureDefaultAdmin, formatStudentUserId } from '../services/authService.js';

// Migrated initial dataset from the original Core Java data/*.txt files
export const INITIAL_STUDENTS = [
  { studentId: 1, firstName: 'Vishnu', department: 'CSE', email: 'vishnu@college.edu' },
  { studentId: 2, firstName: 'Srikanth', department: 'IT', email: 'srikanth@college.edu' },
  { studentId: 3, firstName: 'Arjun', department: 'IT', email: 'arjun@college.edu' },
  { studentId: 4, firstName: 'Saicharan', department: 'CSE', email: 'saicharan@college.edu' },
  { studentId: 5, firstName: 'Ajay', department: 'AI', email: 'ajay@college.edu' },
  { studentId: 6, firstName: 'Swamy', department: 'ECE', email: 'swamy@college.edu' },
  { studentId: 7, firstName: 'Sai', department: 'EEE', email: 'sai@college.edu' },
];

export const INITIAL_EVENTS = [
  {
    eventId: 1,
    title: 'Hackathon 2026',
    date: '2026-12-15',
    category: 'Technical',
    capacity: 50,
    venue: 'Innovation Lab Block A',
    description: '24-hour inter-departmental software prototyping sprint.',
  },
  {
    eventId: 2,
    title: 'Inter-College Kabaddi',
    date: '2026-10-10',
    category: 'Sports',
    capacity: 50,
    venue: 'Central Sports Arena',
    description: 'Annual campus kabaddi championship.',
  },
  {
    eventId: 3,
    title: 'Tech Quiz Bowl',
    date: '2026-12-11',
    category: 'Technical',
    capacity: 20,
    venue: 'Seminar Hall 2',
    description: 'Rapid-fire engineering and CS fundamentals quiz.',
  },
  {
    eventId: 4,
    title: 'CodeThantra Challenge',
    date: '2026-12-11',
    category: 'Technical',
    capacity: 20,
    venue: 'Computer Center 1',
    description: 'Competitive programming and algorithmic problem solving.',
  },
  {
    eventId: 5,
    title: 'PPT Presentation',
    date: '2026-11-12',
    category: 'Technical',
    capacity: 30,
    venue: 'Main Auditorium',
    description: 'Technical paper and project presentation showcase.',
  },
];

export const INITIAL_REGISTRATIONS = [
  { registrationId: 1, studentId: 1, eventId: 1, status: REGISTRATION_STATUSES.CANCELLED },
  { registrationId: 2, studentId: 2, eventId: 1, status: REGISTRATION_STATUSES.ACTIVE },
  { registrationId: 3, studentId: 4, eventId: 1, status: REGISTRATION_STATUSES.ACTIVE },
  { registrationId: 4, studentId: 1, eventId: 3, status: REGISTRATION_STATUSES.ACTIVE },
  { registrationId: 5, studentId: 5, eventId: 4, status: REGISTRATION_STATUSES.CANCELLED },
  { registrationId: 6, studentId: 5, eventId: 5, status: REGISTRATION_STATUSES.CANCELLED },
];

/**
 * Seeds MongoDB with default admin and converted initial records when collections are empty.
 */
export async function seedSampleData({ force = false } = {}) {
  await ensureDefaultAdmin();

  const legacyStudents = await Student.find({
    $or: [{ userId: { $exists: false } }, { passwordHash: { $exists: false } }],
  }).select('+passwordHash');

  if (legacyStudents.length > 0) {
    const fallbackHash = hashPassword('Student@123');
    for (const s of legacyStudents) {
      if (!s.userId) s.userId = formatStudentUserId(s.studentId);
      if (!s.firstName) s.firstName = s.name;
      if (!s.email) s.email = `student${s.studentId}@college.edu`;
      if (!s.passwordHash) s.passwordHash = fallbackHash;
      await s.save();
    }
  }

  const existingCounts = await Promise.all([
    Student.countDocuments(),
    CollegeEvent.countDocuments(),
    Registration.countDocuments(),
  ]);

  const hasExisting = existingCounts.some((count) => count > 0);
  if (hasExisting && !force) {
    return { seeded: false, reason: 'Collections already contain data.' };
  }

  if (force) {
    await Promise.all([
      Registration.deleteMany({}),
      CollegeEvent.deleteMany({}),
      Student.deleteMany({}),
      Counter.deleteMany({}),
    ]);
  }

  const defaultStudentPasswordHash = hashPassword('Student@123');
  const studentDocs = INITIAL_STUDENTS.map((s) => ({
    ...s,
    userId: formatStudentUserId(s.studentId),
    name: s.firstName,
    passwordHash: defaultStudentPasswordHash,
    role: 'student',
  }));

  const createdStudents = await Student.insertMany(studentDocs);
  const createdEvents = await CollegeEvent.insertMany(INITIAL_EVENTS);

  const studentMap = new Map(createdStudents.map((s) => [s.studentId, s._id]));
  const eventMap = new Map(createdEvents.map((e) => [e.eventId, e._id]));

  await Registration.insertMany(
    INITIAL_REGISTRATIONS.map((reg) => ({
      ...reg,
      student: studentMap.get(reg.studentId),
      event: eventMap.get(reg.eventId),
      cancelledAt: reg.status === REGISTRATION_STATUSES.CANCELLED ? new Date() : null,
    }))
  );

  await Promise.all([
    syncSequence('studentId', INITIAL_STUDENTS.length),
    syncSequence('eventId', INITIAL_EVENTS.length),
    syncSequence('registrationId', INITIAL_REGISTRATIONS.length),
  ]);

  return {
    seeded: true,
    students: INITIAL_STUDENTS.length,
    events: INITIAL_EVENTS.length,
    registrations: INITIAL_REGISTRATIONS.length,
  };
}

async function runCli() {
  const force = process.argv.includes('--force');
  try {
    await connectDatabase();
    const result = await seedSampleData({ force });
    console.log('Seed result:', result);
  } finally {
    await disconnectDatabase();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
