import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORIES,
  parsePositiveInt,
  validateCapacity,
  validateCategory,
  validateEventDate,
  validatePassword,
  validateRequiredEmail,
  validateRequiredText,
} from '../src/utils/validators.js';
import { hashPassword, signJwt, verifyJwt, verifyPassword } from '../src/utils/authCrypto.js';

test('validateRequiredText accepts trimmed text and rejects pipe or line breaks', () => {
  assert.equal(validateRequiredText('  Ananya Rao  ', 'Name'), 'Ananya Rao');
  assert.throws(() => validateRequiredText('   ', 'Name'), /cannot be blank/);
  assert.throws(() => validateRequiredText('bad|name', 'Name'), /\|/);
  assert.throws(() => validateRequiredText('line1\nline2', 'Name'), /line breaks/);
});

test('validateRequiredEmail and validatePassword enforce email and minimum length', () => {
  assert.equal(validateRequiredEmail('  User@College.EDU '), 'user@college.edu');
  assert.throws(() => validateRequiredEmail('invalid-email'), /valid email/);
  assert.equal(validatePassword('Secret123'), 'Secret123');
  assert.throws(() => validatePassword('12345'), /at least 6 characters/);
});

test('hashPassword encrypts password and verifyPassword checks in constant time', () => {
  const hash = hashPassword('MyPass@123');
  assert.notEqual(hash, 'MyPass@123');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword('MyPass@123', hash), true);
  assert.equal(verifyPassword('WrongPass', hash), false);
});

test('signJwt and verifyJwt issue and validate HS256 JWT tokens', () => {
  const token = signJwt({ sub: '123', role: 'student', userId: 'STU-0001' }, 60);
  const decoded = verifyJwt(token);
  assert.equal(decoded.sub, '123');
  assert.equal(decoded.role, 'student');
  assert.equal(decoded.userId, 'STU-0001');
  assert.throws(() => verifyJwt(`${token}tampered`), /Invalid authentication token/);
});

test('validateEventDate validates strict yyyy-MM-dd calendar dates', () => {
  assert.equal(validateEventDate('2026-12-15'), '2026-12-15');
  assert.throws(() => validateEventDate('15-12-2026'), /yyyy-MM-dd/);
  assert.throws(() => validateEventDate('2026-02-30'), /Invalid calendar date/);
  assert.throws(() => validateEventDate('2025-02-29'), /Invalid calendar date/);
  assert.equal(validateEventDate('2024-02-29'), '2024-02-29');
});

test('validateCategory enforces supported categories', () => {
  for (const cat of CATEGORIES) {
    assert.equal(validateCategory(cat), cat);
  }
  assert.throws(() => validateCategory('Workshop'), /Invalid category/);
});

test('validateCapacity enforces integer bounds 1..1000', () => {
  assert.equal(validateCapacity(1), 1);
  assert.equal(validateCapacity('1000'), 1000);
  assert.throws(() => validateCapacity(0), /1 to 1000/);
  assert.throws(() => validateCapacity(1001), /1 to 1000/);
  assert.throws(() => validateCapacity(12.5), /1 to 1000/);
});

test('parsePositiveInt rejects non-positive or non-integer values', () => {
  assert.equal(parsePositiveInt('7', 'Student ID'), 7);
  assert.throws(() => parsePositiveInt(0, 'Student ID'), /positive integer/);
  assert.throws(() => parsePositiveInt('-3', 'Student ID'), /positive integer/);
  assert.throws(() => parsePositiveInt('abc', 'Student ID'), /positive integer/);
});
