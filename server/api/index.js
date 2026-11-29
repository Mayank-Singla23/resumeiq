// Vercel entry point. Vercel turns every file in the "api" folder into a
// serverless function, and vercel.json sends all requests to this one.
// An Express app is itself a (request, response) function, so exporting it is enough.
module.exports = require('../app');
