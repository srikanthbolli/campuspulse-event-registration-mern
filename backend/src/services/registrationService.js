import { CollegeEvent } from '../models/CollegeEvent.js';
import { Registration } from '../models/Registration.js';
import { Student } from '../models/Student.js';
import { getNextSequence } from '../models/Counter.js';
import { AppError } from '../middleware/errorHandler.js';
import { REGISTRATION_STATUSES, parsePositiveInt } from '../utils/validators.js';

/**
 * Registers a student for an event while enforcing duplicate and capacity constraints.
 */
export async function registerStudentForEvent(rawStudentId, rawEventId) {
  let studentId;
  let eventId;
  try {
    studentId = parsePositiveInt(rawStudentId, 'Student ID');
    eventId = parsePositiveInt(rawEventId, 'Event ID');
  } catch (err) {
    throw new AppError(err.message, 400, 'VALIDATION_ERROR');
  }

  const [student, event] = await Promise.all([
    Student.findOne({ studentId }),
    CollegeEvent.findOne({ eventId }),
  ]);

  if (!student) {
    throw new AppError('Student not found.', 404, 'STUDENT_NOT_FOUND');
  }
  if (!event) {
    throw new AppError('Event not found.', 404, 'EVENT_NOT_FOUND');
  }

  const existingActive = await Registration.findOne({
    studentId,
    eventId,
    status: REGISTRATION_STATUSES.ACTIVE,
  }).lean();

  if (existingActive) {
    throw new AppError(
      'You already have an active registration.',
      409,
      'DUPLICATE_REGISTRATION'
    );
  }

  const activeCount = await Registration.countDocuments({
    eventId,
    status: REGISTRATION_STATUSES.ACTIVE,
  });

  if (activeCount >= event.capacity) {
    throw new AppError('This event is full.', 409, 'EVENT_FULL');
  }

  const registrationId = await getNextSequence('registrationId');

  try {
    const registration = await Registration.create({
      registrationId,
      student: student._id,
      event: event._id,
      studentId,
      eventId,
      status: REGISTRATION_STATUSES.ACTIVE,
    });

    return {
      registration: registration.toObject(),
      placesLeft: Math.max(0, event.capacity - (activeCount + 1)),
    };
  } catch (err) {
    if (err?.code === 11000) {
      throw new AppError(
        'You already have an active registration.',
        409,
        'DUPLICATE_REGISTRATION'
      );
    }
    throw err;
  }
}

/**
 * Cancels an active registration only if owned by the requesting student.
 */
export async function cancelStudentRegistration(rawRegistrationId, rawStudentId) {
  let registrationId;
  let studentId;
  try {
    registrationId = parsePositiveInt(rawRegistrationId, 'Registration ID');
    studentId = parsePositiveInt(rawStudentId, 'Student ID');
  } catch (err) {
    throw new AppError(err.message, 400, 'VALIDATION_ERROR');
  }

  const registration = await Registration.findOne({ registrationId });
  if (!registration) {
    throw new AppError('Registration not found.', 404, 'REGISTRATION_NOT_FOUND');
  }

  if (registration.studentId !== studentId) {
    throw new AppError(
      'You can cancel only your own registration.',
      403,
      'FORBIDDEN_CANCELLATION'
    );
  }

  if (registration.status !== REGISTRATION_STATUSES.ACTIVE) {
    throw new AppError(
      'This registration is already cancelled.',
      400,
      'ALREADY_CANCELLED'
    );
  }

  registration.status = REGISTRATION_STATUSES.CANCELLED;
  registration.cancelledAt = new Date();
  await registration.save();

  const [event, activeCount] = await Promise.all([
    CollegeEvent.findOne({ eventId: registration.eventId }).lean(),
    Registration.countDocuments({
      eventId: registration.eventId,
      status: REGISTRATION_STATUSES.ACTIVE,
    }),
  ]);

  return {
    registration: registration.toObject(),
    placesLeft: event ? Math.max(0, event.capacity - activeCount) : null,
  };
}

/**
 * Returns full registration history (ACTIVE + CANCELLED) for a student.
 */
export async function getStudentHistory(rawStudentId) {
  let studentId;
  try {
    studentId = parsePositiveInt(rawStudentId, 'Student ID');
  } catch (err) {
    throw new AppError(err.message, 400, 'VALIDATION_ERROR');
  }

  const student = await Student.findOne({ studentId }).lean();
  if (!student) {
    throw new AppError('Student not found.', 404, 'STUDENT_NOT_FOUND');
  }

  const registrations = await Registration.find({ studentId })
    .populate('event', 'eventId title date category capacity venue')
    .sort({ registrationId: -1 })
    .lean();

  return {
    student,
    registrations,
  };
}

/**
 * Returns active participants for an event.
 */
export async function getEventParticipants(rawEventId) {
  let eventId;
  try {
    eventId = parsePositiveInt(rawEventId, 'Event ID');
  } catch (err) {
    throw new AppError(err.message, 400, 'VALIDATION_ERROR');
  }

  const event = await CollegeEvent.findOne({ eventId }).lean();
  if (!event) {
    throw new AppError('Event not found.', 404, 'EVENT_NOT_FOUND');
  }

  const activeRegistrations = await Registration.find({
    eventId,
    status: REGISTRATION_STATUSES.ACTIVE,
  })
    .populate('student', 'studentId userId firstName name department email')
    .sort({ registrationId: 1 })
    .lean();

  return {
    event,
    participants: activeRegistrations.map((reg) => ({
      registrationId: reg.registrationId,
      registeredAt: reg.createdAt,
      student: reg.student,
    })),
  };
}
