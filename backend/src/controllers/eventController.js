import { asyncHandler } from '../middleware/errorHandler.js';
import * as eventService from '../services/eventService.js';
import * as registrationService from '../services/registrationService.js';

export const createEvent = asyncHandler(async (req, res) => {
  const event = await eventService.createEvent(req.body || {});
  res.status(201).json({ success: true, data: event });
});

export const listEvents = asyncHandler(async (req, res) => {
  const { search = '', category = '' } = req.query;
  const events = await eventService.listEvents({ search, category });
  res.json({ success: true, data: events });
});

export const getEventById = asyncHandler(async (req, res) => {
  const event = await eventService.getEventById(req.params.eventId);
  res.json({ success: true, data: event });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEvent(req.params.eventId, req.body || {});
  res.json({ success: true, data: event });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const result = await eventService.deleteEvent(req.params.eventId);
  res.json({ success: true, data: result });
});

export const getEventParticipants = asyncHandler(async (req, res) => {
  const result = await registrationService.getEventParticipants(req.params.eventId);
  res.json({ success: true, data: result });
});
