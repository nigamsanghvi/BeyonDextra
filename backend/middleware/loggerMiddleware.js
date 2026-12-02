/**
 * Custom logging middleware to log incoming HTTP requests
 * Demonstrates Express middleware chaining and request tracking.
 */
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  const timestamp = new Date().toISOString();

  // Log on response completion to capture status code & execution time
  res.on('finish', () => {
    const duration = Date.now() - start;
    const color = res.statusCode >= 500 ? '\x1b[31m' : res.statusCode >= 400 ? '\x1b[33m' : '\x1b[32m';
    const reset = '\x1b[0m';
    console.log(
      `[${timestamp}] ${req.method} ${req.originalUrl} ${color}${res.statusCode}${reset} - ${duration}ms - IP: ${req.ip || req.socket.remoteAddress}`
    );
  });

  next();
};
