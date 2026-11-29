function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.name === 'MulterError' && error.code === 'LIMIT_FILE_SIZE') {
    const maxMb = process.env.MAX_FILE_SIZE_MB || 4;
    return res.status(400).json({ message: `That file is too large. The maximum size is ${maxMb} MB.` });
  }

  // A request body that is not valid JSON. Do not echo the parser's own text.
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request could not be read. Please try again.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'That request is too large.' });
  }

  if (error.code === 11000) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) {
    console.error(error);
  }

  const message = statusCode >= 500
    ? 'Something went wrong. Please try again.'
    : error.message;

  return res.status(statusCode).json({ message });
}

module.exports = errorHandler;
