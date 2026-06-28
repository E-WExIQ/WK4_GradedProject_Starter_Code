import Question from '../models/Question.js';
import Answer from '../models/Answer.js';
import Tag from '../models/Tag.js';
import { createAppError } from '../utils/createAppError.js';
import { handleVote } from './voteService.js';

// ================================
// 2.1.a getAllQuestionsService
// ================================
// Fetch all the questions in the database.
// Populate the author name and tags for each question.
// Attach the answerCount to each question.
// Throw a 404 AppError if null or empty.
// --------------------------------

export const getAllQuestionsService = async () => {
	const questions = await Question.find({})
		.populate({ path: 'author', select: 'name' })
		.populate('tags')
		.sort({ createdAt: -1 });

	if (!questions.length) {
		throw createAppError('No questions found', 404);
	}

	const questionsWithCount = await Promise.all(
		questions.map(async (q) => {
			const answerCount = await Answer.countDocuments({ questionId: q._id });
			return { ...(q.toObject?.() ?? q), answerCount };
		})
	);

	return questionsWithCount;
};

// ================================
// 2.1.b getQuestionbyIdService
// ================================
// Fetch a question by its ID.
// Populate the author name and tags for the question.
// Attach the answerCount to the question.
// Throw a 404 AppError if null or empty.
// --------------------------------

export const getQuestionByIdService = async (id) => {
	const question = await Question.findById(id);

	if (!question) {
		throw createAppError('Question not found', 404);
	}

	question.views += 1;
	await question.save();

	await question.populate({ path: 'author', select: 'name' });
	await question.populate('tags');

	const answers = await Answer.find({ questionId: question._id }).populate({
		path: 'author',
		select: 'name',
	});

	return { ...(question.toObject?.() ?? question), answers };
};

// ================================
// 2.1.c createQuestionService
// ================================
// Create a new question with title, description, tags, and author.
// Accept tags as comma-separated string.
// Resolve each tag name to its ID.
// Create tag if it doesn't exist.
// Save and return the new question.
// --------------------------------

export const createQuestionService = async (title, description, tags, author) => {
	const tagNames = [...new Set((tags || '').split(',').map((tag) => tag.trim()).filter(Boolean))];

	const tagIds = await Promise.all(
		tagNames.map(async (tagName) => {
			let tag = await Tag.findOne({ name: tagName });
			if (!tag) {
				tag = await Tag.create({ name: tagName });
			}
			return tag._id;
		})
	);

	const question = await Question.create({
		title,
		description,
		tags: tagIds,
		author,
	});

	return question;
};

// ================================
// 2.1.d updateQuestionService
// ================================
// Update the question with the given id.
// Verify requester is the owner/admin.
// Accept tags as comma-separated string.
// Resolve tag names to IDs.
// Create tag if it doesn't exist.
// Update the question and return the updated question.
// Throw a 404 AppError if question not found.
// Throw a 403 AppError if requester is not the authorized to update the question.
// --------------------------------

export const updateQuestionService = async (id, title, description, tags, loggedInUser) => {
	const question = await Question.findById(id);

	if (!question) {
		throw createAppError('Question not found', 404);
	}

	if (question.author.toString() !== loggedInUser.id.toString() && !loggedInUser.isAdmin) {
		throw createAppError('Not authorized to update this question', 403);
	}

	const tagNames = [...new Set((tags || '').split(',').map((tag) => tag.trim()).filter(Boolean))];

	const tagIds = await Promise.all(
		tagNames.map(async (tagName) => {
			let tag = await Tag.findOne({ name: tagName });
			if (!tag) {
				tag = await Tag.create({ name: tagName });
			}
			return tag._id;
		})
	);

	question.title = title;
	question.description = description;
	question.tags = tagIds;

	await question.save();

	return question;
};

// ================================
// 2.1.e deleteQuestionService
// ================================
// Verify that the requester is the owner or an admin.
// Delete the question with the given id.
// Throw a 404 AppError if question not found.
// Throw a 403 AppError if requester is not authorized to delete the question.
// --------------------------------

export const deleteQuestionService = async (id, loggedInUser) => {
	const question = await Question.findById(id);

	if (!question) {
		throw createAppError('Question not found', 404);
	}

	if (question.author.toString() !== loggedInUser.id.toString() && !loggedInUser.isAdmin) {
		throw createAppError('Not authorized to delete this question', 403);
	}

	await Answer.deleteMany({ questionId: question._id });
	await question.deleteOne();

	return question;
};

// ================================
// 2.1.f upvoteQuestionService / downvoteQuestionService
// ================================
// Call the voteService.handleVote function with the appropriate arguments.
// Throw a 404 AppError if the vote operation returns a falsy result.
// Return the updated question document returned by voteService.handleVote.
// --------------------------------

export const upvoteQuestionService = async (questionId, userId) => {
	const updatedQuestion = await handleVote(Question, questionId, userId, 'upvote');

	if (!updatedQuestion) {
		throw createAppError('Vote operation failed', 400);
	}

	return updatedQuestion;
};

export const downvoteQuestionService = async (questionId, userId) => {
	const updatedQuestion = await handleVote(Question, questionId, userId, 'downvote');

	if (!updatedQuestion) {
		throw createAppError('Vote operation failed', 400);
	}

	return updatedQuestion;
};




