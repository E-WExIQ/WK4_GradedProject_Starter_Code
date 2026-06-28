import express from "express";
import authRouter from "./auth.js";
import tagsRouter from "./tags.js";
import questionsRouter from "./questions.js";
import answersRouter from "./answers.js";

const router = express.Router();

// Route for user registration
router.use("/auth", authRouter);

// ==============================
// 5.a/b Question/Answer Public/Protected Routes
// ==============================
// Export the router and ensure it is mounted in src/routes/index.js with a prefix /questions and /answers.
// --------------------------------

router.use("/questions", questionsRouter);
router.use("/answers", answersRouter);

// Routes for Tags
router.use("/tags", tagsRouter);

export default router;
