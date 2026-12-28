import multer from 'multer';

export function errorHandler(err, _req, res, _next) {
  console.error('[ReLoop Error]', err.message);

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? 'Image file size must be 5MB or less' : err.message;
    return res.status(400).json({ error: message });
  }

  const status = err.status || 500;
  return res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
}
