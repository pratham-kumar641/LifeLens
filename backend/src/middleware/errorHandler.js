const errorHandler = (err, req, res, next) => {
  console.error('[Error Handler]', err);

  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || 'Internal Server Error';
  let code = err.code || 'SERVER_ERROR';

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map(val => val.message).join(', ');
    code = 'VALIDATION_ERROR';
  } else if (err.code === 11000) {
    statusCode = 400;
    message = 'Duplicate field value entered.';
    code = 'DUPLICATE_KEY';
  } else if (err.name === 'CastError') {
    statusCode = 404;
    message = `Resource not found with ID of ${err.value}`;
    code = 'RESOURCE_NOT_FOUND';
  }

  res.status(statusCode).json({
    error: {
      message,
      code
    }
  });
};

module.exports = errorHandler;
