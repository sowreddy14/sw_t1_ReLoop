const AppError = require('../utils/AppError');
const { ZodError } = require('zod');
const { deleteUploadedFile } = require('../utils/helpers');

function validate(schema, source = 'body') {
  return (req, _res, next) => {
    try {
      const parsed = schema.parse(req[source]);
      req[source] = parsed;
      next();
    } catch (err) {
      if (req.file?.filename) {
        deleteUploadedFile(`/uploads/${req.file.filename}`);
      }
      if (err instanceof ZodError) {
        const details = err.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        }));
        return next(new AppError(400, details[0]?.message || 'Validation failed', details));
      }
      next(err);
    }
  };
}

module.exports = validate;
