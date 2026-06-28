import express from "express";
import authenticate from "../middleware/authHandler.js";
// CoPilot generated { authenticate } import statement, however authHandler.js has a default export of authenticate.
import {
	updateAnswer,
	deleteAnswer,
	upvoteAnswer,
	downvoteAnswer,
} from "../controllers/answerController.js";

// ==============================
// 5.b Answer Protected Routes
// ==============================
// Define protected routes for answers.
//  PUT /:answerId (update answer).
//  DELETE /:answerId (delete answer).
//  POST /:answerId/upvote (upvote answer).
//  POST /:answerId/downvote (downvote answer).
// Export the router and ensure it is mounted in src/routes/index.js with a prefix /answers.
// --------------------------------

const router = express.Router();

// Protected routes - authentication required
router.put("/:answerId", authenticate, updateAnswer);
router.delete("/:answerId", authenticate, deleteAnswer);
router.post("/:answerId/upvote", authenticate, upvoteAnswer);
router.post("/:answerId/downvote", authenticate, downvoteAnswer);

export default router;

