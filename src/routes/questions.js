import express from 'express';
import authenticate from '../middleware/authHandler.js';
// CoPilot generated { authenticate } import statement, however authHandler.js has a default export of authenticate.
import {
	getAllQuestions,
	getQuestionById,
	createQuestion,
	updateQuestion,
	deleteQuestion,
	upvoteQuestion,
	downvoteQuestion,
} from '../controllers/questionController.js';
import {
	getAnswersByQuestionId,
	createAnswer,
} from '../controllers/answerController.js';

// ==============================
// 5.a Question Public/Protected Routes
// ==============================
// Define public routes for questions and answers.
//  GET / (get all questions).
//  GET /:id (get question by ID).
//  GET /:questionId/answers (get answers for a given question).
// Define protected routes for questions and answers.
//  POST / (create question).
//  PUT /:id (update question).
//  DELETE /:id (delete question).
//  POST /:id/upvote (upvote question).
//  POST /:id/downvote (downvote question).
//  POST /:questionId/answers (create answer for a given question).
// Export the router and ensure it is mounted in src/routes/index.js with a prefix /questions.
// --------------------------------

const router = express.Router();

// Public routes - no authentication required
router.get('/', getAllQuestions);
router.get('/:id', getQuestionById);
router.get('/:questionId/answers', getAnswersByQuestionId);

// Protected routes - authentication required
router.post('/', authenticate, createQuestion);
router.put('/:id', authenticate, updateQuestion);
router.delete('/:id', authenticate, deleteQuestion);
router.post('/:id/upvote', authenticate, upvoteQuestion);
router.post('/:id/downvote', authenticate, downvoteQuestion);
router.post('/:questionId/answers', authenticate, createAnswer);

export default router;





