export function errorHandler(err, _req, res, _next) {
  if (err.name === 'MulterError' || err.message?.includes('Invalid image format')) {
    return res.status(400).json({ error: err.message });
  }

  console.error('[ReLoop Error]', err.message);
  const status = err.status || 500;
  return res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
}
