// Vercel entry point. Vercel turns every file in the "api" folder into a
// serverless function, and vercel.json sends all requests to this one.
// An Express app is itself a (request, response) function, so it can be
// handed to Vercel directly.

// A promise that fails with nobody waiting for it would normally stop the
// whole function. Log it instead, so one bad request cannot take the API down.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

let app;
let startupError;
try {
  app = require('../app');
} catch (error) {
  // If the app cannot even be loaded (a missing package, a bad setting),
  // remember why. Without this, Vercel only shows "FUNCTION_INVOCATION_FAILED".
  startupError = error;
  console.error('The API failed to start:', error);
}

module.exports = (req, res) => {
  if (startupError) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      ok: false,
      message: 'The API failed to start.',
      reason: String(startupError.message || startupError).split('\n')[0],
    }));
    return;
  }
  app(req, res);
};
