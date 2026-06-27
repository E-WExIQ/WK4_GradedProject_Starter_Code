import Answer from '../models/Answer.js';
import { createAppError } from '../utils/createAppError.js';
import { handleVote } from './voteService.js';

// ================================
// 2.2.a getAnswersByQuestionIdService
// ================================
// Retrieve all the answers for the given questionID.
// Populate the author name for each answer.
// Throw a 404 AppError if null or empty.
// --------------------------------

export const getAnswersByQuestionIdService = async (questionId) => {
	const answers = await Answer.find({ questionId }).populate({
		path: 'author',
		select: 'name',
	});

	if (!answers || !answers.length) {
		throw createAppError('No answers found', 404);
	}

	return answers;
};

// ================================
// 2.2.b createAnswerService
// ================================
// Create a new answer for the given questionID.
// Populate the authori's name in the newly created answer.
// Return the populated document.
// --------------------------------

export const createAnswerService = async (questionId, answerText, author) => {
	const answer = await Answer.create({
		questionId,
		answerText,
		author,
	});

	await answer.populate({ path: 'author', select: 'name' });

	return answer;
};

// ================================
// 2.2.c updateAnswerService
// ================================
// Verify the requester is the owner or an admin.
// Update the answer text.
// Return the updated document.
// Throw a 404 AppError if the answer is not found.
// Throw a 403 AppError if the requester is not authorized to update the answer.
// --------------------------------

export const updateAnswerService = async (answerId, answerText, loggedInUser) => {
	const answer = await Answer.findById(answerId);

	if (!answer) {
		throw createAppError('Answer not found', 404);
	}

	if (answer.author.toString() !== loggedInUser.id && !loggedInUser.isAdmin) {
		throw createAppError('Not authorized to update this answer', 403);
	}

	answer.answerText = answerText;
	await answer.save();

	return answer;
};

// ================================
// 2.2.d deleteAnswerService
// ================================
// Verify the requester is the owner or an admin.
// Delete the answer with the given answerId.
// Throw a 404 AppError if answer not found.
// Throw a 403 AppError if requester is not authorized to delete the answer.
// --------------------------------

export const deleteAnswerService = async (answerId, loggedInUser) => {
	const answer = await Answer.findById(answerId);

	if (!answer) {
		throw createAppError('Answer not found', 404);
	}

	if (answer.author.toString() !== loggedInUser.id && !loggedInUser.isAdmin) {
		throw createAppError('Not authorized to delete this answer', 403);
	}

	await answer.deleteOne();

	return answer;
};

// ================================
// 2.2.e upvoteAnswerService / downvoteAnswerService
// ================================
// Call the voteService.handleVote function with the appropriate arguments.
// Throw a 400 AppError if the vote operation returns a falsy result.
// Return the updated answer document returned by voteService.handleVote.
// --------------------------------

export const upvoteAnswerService = async (answerId, userId) => {
	const updatedAnswer = await handleVote(Answer, answerId, userId, 'upvote');

	if (!updatedAnswer) {
		throw createAppError('Vote operation failed', 400);
	}

	return updatedAnswer;
};

export const downvoteAnswerService = async (answerId, userId) => {
	const updatedAnswer = await handleVote(Answer, answerId, userId, 'downvote');

	if (!updatedAnswer) {
		throw createAppError('Vote operation failed', 400);
	}

	return updatedAnswer;
};

