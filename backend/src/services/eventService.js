import { CollegeEvent } from '../models/CollegeEvent.js';
import { Registration } from '../models/Registration.js';
import { getNextSequence } from '../models/Counter.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  CATEGORIES,
  REGISTRATION_STATUSES,
  parsePositiveInt,
  validateCapacity,
  validateCategory,
  validateEventDate,
  validateOptionalText,
  validateRequiredText,
} from '../utils/validators.js';

/**
 * Computes active registration counts keyed by numeric eventId.
 */
export async function getActiveCountsByEvent(eventIds = null) {
  const match = { status: REGISTRATION_STATUSES.ACTIVE };
  if (Array.isArray(eventIds) && eventIds.length > 0) {
    match.eventId = { $in: eventIds };
  }

  const rows = await Registration.aggregate([
    { $match: match },
    { $group: { _id: '$eventId', count: { $sum: 1 } } },
  ]);

  const counts = new Map();
  for (const row of rows) {
    counts.set(row._id, row.count);
  }
  return counts;
}

function attachAvailability(eventDoc, activeCount) {
  return {
    ...eventDoc,
    activeCount,
    placesLeft: Math.max(0, eventDoc.capacity - activeCount),
    isFull: activeCount >= eventDoc.capacity,
  };
}

function parseEventPayload(payload) {
  try {
    const title = validateRequiredText(payload.title, 'Title', 150);
    const date = validateEventDate(payload.date);
    const category = validateCategory(payload.category);
    const capacity = validateCapacity(payload.capacity);
    const venue = validateOptionalText(payload.venue, 'Venue', 120) || 'Main Auditorium';
    const description = validateOptionalText(payload.description, 'Description', 500);
    return { title, date, category, capacity, venue, description };
  } catch (err) {
    throw new AppError(err.message, 400, 'VALIDATION_ERROR');
  }
}

/**
 * Creates a new college event with validated date, category, and capacity.
 */
export async function createEvent(payload) {
  const data = parseEventPayload(payload);
  const eventId = await getNextSequence('eventId');

  const created = await CollegeEvent.create({
    eventId,
    ...data,
  });

  return attachAvailability(created.toObject(), 0);
}

/**
 * Lists all events with live active registration counts and placesLeft.
 */
export async function listEvents({ search = '', category = '' } = {}) {
  const query = {};
  if (category.trim() && category !== 'All') {
    if (!CATEGORIES.includes(category.trim())) {
      throw new AppError('Invalid category filter.', 400, 'VALIDATION_ERROR');
    }
    query.category = category.trim();
  }
  if (search.trim()) {
    const trimmedSearch = search.trim();
    const escaped = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const numericId = Number(trimmedSearch);
    query.$or = [{ title: regex }, { venue: regex }, { description: regex }];
    if (Number.isInteger(numericId) && numericId > 0) {
      query.$or.push({ eventId: numericId });
    }
  }

  const events = await CollegeEvent.find(query).sort({ date: 1, eventId: 1 }).lean();
  const counts = await getActiveCountsByEvent(events.map((e) => e.eventId));
  return events.map((event) => attachAvailability(event, counts.get(event.eventId) || 0));
}

/**
 * Fetches a single event with availability stats by numeric eventId.
 */
export async function getEventById(rawEventId) {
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
  const counts = await getActiveCountsByEvent([eventId]);
  return attachAvailability(event, counts.get(eventId) || 0);
}

/**
 * Updates an event while ensuring capacity never drops below active registrations.
 */
export async function updateEvent(rawEventId, payload) {
  const existing = await getEventById(rawEventId);
  const data = parseEventPayload(payload);

  if (data.capacity < existing.activeCount) {
    throw new AppError(
      `Capacity cannot be less than current active registrations (${existing.activeCount}).`,
      400,
      'CAPACITY_BELOW_ACTIVE'
    );
  }

  const updated = await CollegeEvent.findOneAndUpdate(
    { eventId: existing.eventId },
    { $set: data },
    { new: true, runValidators: true }
  ).lean();

  return attachAvailability(updated, existing.activeCount);
}

/**
 * Deletes an event only if it has no active registrations (preserves audit integrity).
 */
export async function deleteEvent(rawEventId) {
  const existing = await getEventById(rawEventId);
  if (existing.activeCount > 0) {
    throw new AppError(
      'Cannot delete an event with active registrations. Cancel registrations first.',
      409,
      'EVENT_HAS_ACTIVE_REGISTRATIONS'
    );
  }

  await CollegeEvent.deleteOne({ eventId: existing.eventId });
  await Registration.deleteMany({ eventId: existing.eventId });
  return { eventId: existing.eventId, deleted: true };
}
