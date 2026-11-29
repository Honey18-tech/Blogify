// Vercel serverless entrypoint.
// Re-exports the Express app from app.js so Vercel can invoke it as a single function.
const app = require("../app");

module.exports = app;
