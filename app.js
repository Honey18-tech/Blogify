require("dotenv").config();

const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const util = require("util");

const Blog = require("./models/blog");

const {
  checkForAuthenticationCookie,
} = require("./middlewares/authentication");
const userRoute = require("./routes/user");
const blogRoute = require("./routes/blog");

const app = express();
const PORT = process.env.PORT || 8000;
const IS_SERVERLESS = Boolean(process.env.VERCEL);

// Reuse a single MongoDB connection across serverless invocations.
let mongoConnection = null;
function connectToDatabase() {
  if (!mongoConnection) {
    mongoConnection = mongoose
      .connect(process.env.MONGO_URL)
      .then((conn) => {
        console.log("MongoDB connected");
        return conn;
      })
      .catch((err) => {
        mongoConnection = null;
        throw err;
      });
  }
  return mongoConnection;
}

if (!IS_SERVERLESS) {
  connectToDatabase().catch((err) => console.error("MongoDB connection failed:", err.message));
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));


// Parse JSON and URL-encoded form bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(checkForAuthenticationCookie("token"));

app.use(express.static(path.join(__dirname, "public")));

// In serverless, make sure MongoDB is connected before any route runs (cold starts).
// Registered after the static handler so assets never wait on (or fail from) the DB.
app.use(async (req, res, next) => {
  if (!IS_SERVERLESS) return next();
  try {
    await connectToDatabase();
    next();
  } catch (err) {
    next(err);
  }
});

app.get("/", async (req, res) => {
  const allBlogs = await Blog.find({}).sort({ createdAt: -1 });
  res.render("home", {
    user: req.user,
    blogs: allBlogs,
  });
});

app.use("/user", userRoute);
app.use("/blog", blogRoute);

// Central error handler to avoid opaque [object Object] responses
app.use((err, req, res, next) => {
  console.error("Unhandled error:", util.inspect(err, { depth: 4 }));
  const message = err?.message || "Something went wrong";

  // If avatar/profile update fails, render the profile page with the error
  if (req.originalUrl.startsWith("/user/profile")) {
    return res.status(500).render("profile", {
      user: req.user || {},
      success: null,
      error: message,
    });
  }

  return res.status(500).send(message);
});

// Ensure the database is connected before handling any request (serverless cold starts).
if (!IS_SERVERLESS) {
  app.listen(PORT, () => console.log(`Server Started at PORT: ${PORT}`));
}

module.exports = app;

