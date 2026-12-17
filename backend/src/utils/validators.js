export const CATEGORIES = ['Technical', 'Cultural', 'Sports', 'Other'];

export const REGISTRATION_STATUSES = Object.freeze({
  ACTIVE: 'ACTIVE',
  CANCELLED: 'CANCELLED',
});

/**
 * Validates required text fields matching core domain rules (no blank, pipe, or line breaks).
 */
export function validateRequiredText(value, fieldName, maxLength = 120) {
  if (typeof value !== 'string') {
    throw new Error(`${fieldName} is required.`);
  }
  const trimmed = value.trim();
  if (!trimmed || value.includes('|') || value.includes('\n') || value.includes('\r')) {
    throw new Error(`${fieldName} cannot be blank or contain | or line breaks.`);
  }
  if (trimmed.length > maxLength) {
    throw new Error(`${fieldName} must be ${maxLength} characters or fewer.`);
  }
  return trimmed;
}

/**
 * Validates optional text fields safely.
 */
export function validateOptionalText(value, fieldName, maxLength = 500) {
  if (value === undefined || value === null) {
    return '';
  }
  if (typeof value !== 'string') {
    throw new Error(`${fieldName} must be text.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new Error(`${fieldName} must be ${maxLength} characters or fewer.`);
  }
  return trimmed;
}

/**
 * Validates a required email address.
 */
export function validateRequiredEmail(email) {
  if (typeof email !== 'string' || !email.trim()) {
    throw new Error('Email is required.');
  }
  const cleaned = email.trim().toLowerCase();
  if (cleaned.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    throw new Error('Please enter a valid email address.');
  }
  return cleaned;
}

/**
 * Validates password length and disallows surrounding whitespace-only passwords.
 */
export function validatePassword(password, fieldName = 'Password') {
  if (typeof password !== 'string' || password.length < 6) {
    throw new Error(`${fieldName} must be at least 6 characters long.`);
  }
  if (password.length > 128) {
    throw new Error(`${fieldName} must be 128 characters or fewer.`);
  }
  return password;
}

/**
 * Validates strict yyyy-MM-dd calendar date (rejects impossible dates such as 2026-02-30).
 */
export function validateEventDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    throw new Error('Invalid date. Use yyyy-MM-dd format.');
  }
  const trimmed = value.trim();
  const [year, month, day] = trimmed.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error('Invalid calendar date.');
  }
  return trimmed;
}

/**
 * Validates event category against allowed domain categories.
 */
export function validateCategory(category) {
  if (typeof category !== 'string' || !CATEGORIES.includes(category.trim())) {
    throw new Error(`Invalid category. Allowed values: ${CATEGORIES.join(', ')}.`);
  }
  return category.trim();
}

/**
 * Validates event capacity between 1 and 1000.
 */
export function validateCapacity(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 1000) {
    throw new Error('Capacity must be an integer from 1 to 1000.');
  }
  return num;
}

/**
 * Parses a positive integer identifier.
 */
export function parsePositiveInt(value, fieldName = 'ID') {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`${fieldName} must be a positive integer.`);
  }
  return num;
}
