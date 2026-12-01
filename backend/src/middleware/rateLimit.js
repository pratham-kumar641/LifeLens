/**
 * Lightweight in-memory sliding-window rate limiter for authentication endpoints.
 */
const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 30, message = 'Too many requests, please try again later.' } = {}) => {
  const hits = new Map();

  // Periodically prune expired entries to prevent unbounded memory growth
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of hits.entries()) {
      const valid = timestamps.filter((t) => now - t < windowMs);
      if (valid.length === 0) {
        hits.delete(key);
      } else {
        hits.set(key, valid);
      }
    }
  }, windowMs);
  if (cleanupInterval.unref) cleanupInterval.unref();

  return (req, res, next) => {
    if (process.env.NODE_ENV === 'test') return next();
    const key = req.ip || req.connection?.remoteAddress || 'unknown';
    const now = Date.now();
    const timestamps = (hits.get(key) || []).filter((t) => now - t < windowMs);

    if (timestamps.length >= max) {
      return res.status(429).json({
        error: {
          message,
          code: 'RATE_LIMIT_EXCEEDED'
        }
      });
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    next();
  };
};

module.exports = { createRateLimiter };
