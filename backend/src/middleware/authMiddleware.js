import { AppError } from './errorHandler.js';
import { verifyJwt } from '../utils/authCrypto.js';

/**
 * Verifies the Bearer JWT from the Authorization header and attaches req.user.
 */
export function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED'));
  }

  const token = authHeader.slice('Bearer '.length).trim();
  try {
    req.user = verifyJwt(token);
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Restricts route access to users holding one of the permitted roles.
 */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          'Access denied. Only authorized administrators can access this resource.',
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}
