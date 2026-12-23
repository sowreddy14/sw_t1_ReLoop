export function errorHandler(err, _req, res, _next) {
  console.error('[ReLoop Error]', err.message);
  const status = err.status || 500;
  return res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
}
