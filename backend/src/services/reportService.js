import { CollegeEvent } from '../models/CollegeEvent.js';
import { Registration } from '../models/Registration.js';
import { Student } from '../models/Student.js';
import { CATEGORIES, REGISTRATION_STATUSES } from '../utils/validators.js';
import { getActiveCountsByEvent } from './eventService.js';

/**
 * Builds structured analytics and the formatted plain-text report matching the legacy report.txt.
 */
export async function generateReport() {
  const [events, students, registrations, activeCounts] = await Promise.all([
    CollegeEvent.find().sort({ eventId: 1 }).lean(),
    Student.find().lean(),
    Registration.find().lean(),
    getActiveCountsByEvent(),
  ]);

  const categoryCounts = Object.fromEntries(CATEGORIES.map((cat) => [cat, 0]));
  for (const event of events) {
    if (categoryCounts[event.category] !== undefined) {
      categoryCounts[event.category] += 1;
    }
  }

  const studentById = new Map(students.map((s) => [s.studentId, s]));
  const participatingDepartments = new Set();
  let activeRegistrationsTotal = 0;
  let cancelledRegistrationsTotal = 0;

  for (const reg of registrations) {
    if (reg.status === REGISTRATION_STATUSES.CANCELLED) {
      cancelledRegistrationsTotal += 1;
    } else if (reg.status === REGISTRATION_STATUSES.ACTIVE) {
      activeRegistrationsTotal += 1;
      const student = studentById.get(reg.studentId);
      if (student?.department) {
        participatingDepartments.add(student.department.trim().toUpperCase());
      }
    }
  }

  const eventBreakdown = events.map((event) => {
    const activeCount = activeCounts.get(event.eventId) || 0;
    const utilization = event.capacity > 0 ? Math.round((activeCount / event.capacity) * 100) : 0;
    return {
      eventId: event.eventId,
      title: event.title,
      date: event.date,
      category: event.category,
      capacity: event.capacity,
      activeCount,
      placesLeft: Math.max(0, event.capacity - activeCount),
      utilizationPercent: utilization,
    };
  });

  const textLines = [
    'COLLEGE EVENT REGISTRATION REPORT',
    '--------------------------------',
    'EVENT COUNTS BY CATEGORY',
    ...CATEGORIES.map((cat) => `${cat}: ${categoryCounts[cat]}`),
    '',
    'ACTIVE REGISTRATIONS PER EVENT',
    ...eventBreakdown.map((e) => `${e.title} (ID ${e.eventId}): ${e.activeCount}`),
    '',
    `Distinct participating departments: ${participatingDepartments.size}`,
    `Cancelled registrations: ${cancelledRegistrationsTotal}`,
  ];

  return {
    summary: {
      totalStudents: students.length,
      totalEvents: events.length,
      activeRegistrations: activeRegistrationsTotal,
      cancelledRegistrations: cancelledRegistrationsTotal,
      distinctParticipatingDepartments: participatingDepartments.size,
      departments: Array.from(participatingDepartments).sort(),
    },
    categoryCounts,
    eventBreakdown,
    textReport: textLines.join('\n'),
    generatedAt: new Date().toISOString(),
  };
}
