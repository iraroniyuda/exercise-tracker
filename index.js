require("dotenv").config();

const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const app = express();

app.use(cors());
app.use(express.static("public"));

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.get("/", function (req, res) {
  res.sendFile(__dirname + "/views/index.html");
});

// Store data in memory.
// globalThis helps Vercel keep data during warm serverless sessions.
const store = globalThis.__exerciseTrackerStore || {
  users: [],
  exercises: []
};

globalThis.__exerciseTrackerStore = store;

function createId() {
  return crypto.randomBytes(12).toString("hex");
}

// Create user
app.post("/api/users", function (req, res) {
  const username = req.body.username;

  const newUser = {
    username: username,
    _id: createId()
  };

  store.users.push(newUser);

  res.json(newUser);
});

// Get all users
app.get("/api/users", function (req, res) {
  res.json(store.users);
});

// Add exercise
app.post("/api/users/:_id/exercises", function (req, res) {
  const userId = req.params._id;
  const user = store.users.find((item) => item._id === userId);

  if (!user) {
    return res.json({ error: "User not found" });
  }

  const description = req.body.description;
  const duration = Number(req.body.duration);
  const dateInput = req.body.date;

  const exerciseDate = dateInput ? new Date(dateInput) : new Date();

  const newExercise = {
    userId: user._id,
    description: description,
    duration: duration,
    date: exerciseDate
  };

  store.exercises.push(newExercise);

  res.json({
    username: user.username,
    description: newExercise.description,
    duration: newExercise.duration,
    date: newExercise.date.toDateString(),
    _id: user._id
  });
});

// Get logs
app.get("/api/users/:_id/logs", function (req, res) {
  const userId = req.params._id;
  const user = store.users.find((item) => item._id === userId);

  if (!user) {
    return res.json({ error: "User not found" });
  }

  let userExercises = store.exercises.filter(
    (exercise) => exercise.userId === userId
  );

  const from = req.query.from;
  const to = req.query.to;
  const limit = req.query.limit;

  if (from) {
    const fromDate = new Date(from);
    userExercises = userExercises.filter(
      (exercise) => exercise.date >= fromDate
    );
  }

  if (to) {
    const toDate = new Date(to);
    userExercises = userExercises.filter(
      (exercise) => exercise.date <= toDate
    );
  }

  if (limit) {
    userExercises = userExercises.slice(0, Number(limit));
  }

  const log = userExercises.map((exercise) => ({
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date.toDateString()
  }));

  res.json({
    username: user.username,
    count: log.length,
    _id: user._id,
    log: log
  });
});

module.exports = app;

if (require.main === module) {
  const listener = app.listen(process.env.PORT || 3000, function () {
    console.log("Your app is listening on port " + listener.address().port);
  });
}