import { describe, it, expect, beforeEach } from 'vitest';
import Question from '../../../src/models/Question.js';
import Answer from '../../../src/models/Answer.js';
import User from '../../../src/models/User.js';
import Tag from '../../../src/models/Tag.js';
import { getAllQuestionsService, getQuestionByIdService, createQuestionService, updateQuestionService, deleteQuestionService, upvoteQuestionService, downvoteQuestionService } from '../../../src/services/questionService.js';
import mongoose from 'mongoose';

// ==============================
// 6. Create Unit Tests
// ==============================
// Unit tests for the Question Service functions.
// Generate tests for all service functions, covering success cases and error cases.
// --------------------------------

//getAllQuestionsService Tests
describe('getAllQuestionsService', () => {
	beforeEach(async () => {
		await Promise.all([
			Question.deleteMany({}),
			Answer.deleteMany({}),
			User.deleteMany({}),
			Tag.deleteMany({}),
		]);
	});

	it('returns questions with populated author and tags, and answerCount', async () => {
		const user = await User.create({
			name: 'Alice',
			email: 'alice@example.com',
			password: 'hashedpassword',
		});
		const tag = await Tag.create({ name: 'javascript' });
		const question = await Question.create({
			title: 'What is a closure?',
			description: 'Explain closures in JS.',
			author: user._id,
			tags: [tag._id],
		});
		await Answer.create({
			questionId: question._id,
			answerText: 'A closure is...',
			author: user._id,
		});

		const result = await getAllQuestionsService();

		expect(result).toHaveLength(1);
		expect(result[0].title).toBe('What is a closure?');
		expect(result[0].author.name).toBe('Alice');
		expect(result[0].tags[0].name).toBe('javascript');
		expect(result[0].answerCount).toBe(1);
	});

	it('throws a 404 AppError when no questions exist', async () => {
		await expect(getAllQuestionsService()).rejects.toMatchObject({
			message: 'No questions found',
			statusCode: 404,
		});
	});

	it('returns questions sorted by createdAt descending', async () => {
		const user = await User.create({
			name: 'Bob',
			email: 'bob@example.com',
			password: 'hashedpassword',
		});

		await Question.create({
			title: 'First question',
			description: 'Oldest question.',
			author: user._id,
		});
		// Small delay to ensure distinct createdAt timestamps
		await new Promise((resolve) => setTimeout(resolve, 10));
		await Question.create({
			title: 'Second question',
			description: 'Newest question.',
			author: user._id,
		});

		const result = await getAllQuestionsService();

		expect(result).toHaveLength(2);
		expect(result[0].title).toBe('Second question');
		expect(result[1].title).toBe('First question');
		expect(new Date(result[0].createdAt) >= new Date(result[1].createdAt)).toBe(true);
	});

	it('returns answerCount of 0 when question has no answers', async () => {
		const user = await User.create({
			name: 'Carol',
			email: 'carol@example.com',
			password: 'hashedpassword',
		});
		await Question.create({
			title: 'Unanswered question',
			description: 'No answers yet.',
			author: user._id,
		});

		const result = await getAllQuestionsService();

		expect(result).toHaveLength(1);
		expect(result[0].answerCount).toBe(0);
	});
});

// getQuestionByIdService Tests

describe('getQuestionByIdService', () => {
	beforeEach(async () => {
		await Promise.all([
			Question.deleteMany({}),
			Answer.deleteMany({}),
			User.deleteMany({}),
			Tag.deleteMany({}),
		]);
	});

	it('retrieves a question by ID with populated author and tags, answers array, and increments view count', async () => {
		const user = await User.create({
			name: 'Dave',
			email: 'dave@example.com',
			password: 'hashedpassword',
		});
		const tag = await Tag.create({ name: 'nodejs' });
		const question = await Question.create({
			title: 'What is Node.js?',
			description: 'Explain Node.js.',
			author: user._id,
			tags: [tag._id],
			views: 0,
		});
		await Answer.create({
			questionId: question._id,
			answerText: 'Node.js is a runtime...',
			author: user._id,
		});

		const result = await getQuestionByIdService(question._id);

		expect(result.title).toBe('What is Node.js?');
		expect(result.author.name).toBe('Dave');
		expect(result.tags[0].name).toBe('nodejs');
		expect(result.views).toBe(1);
		expect(result.answers).toHaveLength(1);
		expect(result.answers[0].answerText).toBe('Node.js is a runtime...');
		expect(result.answers[0].author.name).toBe('Dave');
	});

	it('throws a 404 AppError when the question does not exist', async () => {
		const nonExistentId = new mongoose.Types.ObjectId();

		await expect(getQuestionByIdService(nonExistentId)).rejects.toMatchObject({
			message: 'Question not found',
			statusCode: 404,
		});
	});

	it('returns an empty answers array and still increments view count when question has no answers', async () => {
		const user = await User.create({
			name: 'Eve',
			email: 'eve@example.com',
			password: 'hashedpassword',
		});
		const question = await Question.create({
			title: 'Unanswered question',
			description: 'No answers yet.',
			author: user._id,
			views: 2,
		});

		const result = await getQuestionByIdService(question._id);

		expect(result.answers).toHaveLength(0);
		expect(result.views).toBe(3);
	});
});

// createQuestionService Tests

describe('createQuestionService', () => {
	beforeEach(async () => {
		await Promise.all([
			Question.deleteMany({}),
			Answer.deleteMany({}),
			User.deleteMany({}),
			Tag.deleteMany({}),
		]);
	});

	it('successfully creates a question with title, description, comma-separated tags, and author', async () => {
		const user = await User.create({
			name: 'Frank',
			email: 'frank@example.com',
			password: 'hashedpassword',
		});

		const result = await createQuestionService(
			'What is Express?',
			'Explain the Express framework.',
			'express, nodejs',
			user._id
		);

		expect(result.title).toBe('What is Express?');
		expect(result.description).toBe('Explain the Express framework.');
		expect(result.author.toString()).toBe(user._id.toString());
		expect(result.tags).toHaveLength(2);

		const tags = await Tag.find({ _id: { $in: result.tags } });
		const tagNames = tags.map((t) => t.name);
		expect(tagNames).toContain('express');
		expect(tagNames).toContain('nodejs');
	});

	it('creates new Tag documents when tag names do not already exist', async () => {
		const user = await User.create({
			name: 'Grace',
			email: 'grace@example.com',
			password: 'hashedpassword',
		});

		const beforeCount = await Tag.countDocuments({});
		await createQuestionService(
			'What is GraphQL?',
			'Describe GraphQL.',
			'graphql, api',
			user._id
		);
		const afterCount = await Tag.countDocuments({});

		expect(afterCount).toBe(beforeCount + 2);
		const graphqlTag = await Tag.findOne({ name: 'graphql' });
		const apiTag = await Tag.findOne({ name: 'api' });
		expect(graphqlTag).not.toBeNull();
		expect(apiTag).not.toBeNull();
	});

	it('reuses existing Tag documents and deduplicates duplicate tag names', async () => {
		const user = await User.create({
			name: 'Hank',
			email: 'hank@example.com',
			password: 'hashedpassword',
		});
		const existing = await Tag.create({ name: 'typescript' });

		const result = await createQuestionService(
			'TypeScript generics?',
			'How do generics work?',
			'typescript, typescript, generics',
			user._id
		);

		// 'typescript' is duplicated — should be deduplicated to one reference
		expect(result.tags).toHaveLength(2);

		const totalTypescriptTags = await Tag.countDocuments({ name: 'typescript' });
		expect(totalTypescriptTags).toBe(1);
        const genericsTag = await Tag.findOne({ name: 'generics' });
        expect(genericsTag).not.toBeNull();

		const tagIds = result.tags.map((id) => id.toString());
		expect(tagIds).toContain(existing._id.toString());
	});
});

// updateQuestionService Tests

describe('updateQuestionService', () => {
	beforeEach(async () => {
		await Promise.all([
			Question.deleteMany({}),
			Answer.deleteMany({}),
			User.deleteMany({}),
			Tag.deleteMany({}),
		]);
	});

	it('successfully updates title, description, and tags when the logged-in user is the author', async () => {
		const author = await User.create({
			name: 'Ivy',
			email: 'ivy@example.com',
			password: 'hashedpassword',
		});
		const question = await Question.create({
			title: 'Old title',
			description: 'Old description.',
			author: author._id,
		});

		const result = await updateQuestionService(
			question._id,
			'New title',
			'New description.',
			'react, hooks',
			{ id: author._id.toString(), isAdmin: false }
		);

		expect(result.title).toBe('New title');
		expect(result.description).toBe('New description.');
		expect(result.tags).toHaveLength(2);
		const tags = await Tag.find({ _id: { $in: result.tags } });
		const tagNames = tags.map((t) => t.name);
		expect(tagNames).toContain('react');
		expect(tagNames).toContain('hooks');
	});

	it('successfully updates a question when the logged-in user is an admin', async () => {
		const author = await User.create({
			name: 'Jack',
			email: 'jack@example.com',
			password: 'hashedpassword',
		});
		const admin = await User.create({
			name: 'AdminUser',
			email: 'admin@example.com',
			password: 'hashedpassword',
			isAdmin: true,
		});
		const question = await Question.create({
			title: 'Original title',
			description: 'Original description.',
			author: author._id,
		});

		const result = await updateQuestionService(
			question._id,
			'Admin updated title',
			'Admin updated description.',
			'testing',
			{ id: admin._id.toString(), isAdmin: true }
		);

		expect(result.title).toBe('Admin updated title');
		expect(result.description).toBe('Admin updated description.');
		expect(result.tags).toHaveLength(1);
	});

	it('throws a 403 AppError when the logged-in user is not the author and not an admin', async () => {
		const author = await User.create({
			name: 'Karen',
			email: 'karen@example.com',
			password: 'hashedpassword',
		});
		const other = await User.create({
			name: 'Leo',
			email: 'leo@example.com',
			password: 'hashedpassword',
		});
		const question = await Question.create({
			title: 'Some title',
			description: 'Some description.',
			author: author._id,
		});

		await expect(
			updateQuestionService(
				question._id,
				'Hacked title',
				'Hacked description.',
				'spam',
				{ id: other._id.toString(), isAdmin: false }
			)
		).rejects.toMatchObject({
			message: 'Not authorized to update this question',
			statusCode: 403,
		});
	});

	it('throws a 404 AppError when the question does not exist', async () => {
		const nonExistentId = new mongoose.Types.ObjectId();

		await expect(
			updateQuestionService(
				nonExistentId,
				'Title',
				'Description.',
				'tag',
				{ id: new mongoose.Types.ObjectId().toString(), isAdmin: false }
			)
		).rejects.toMatchObject({
			message: 'Question not found',
			statusCode: 404,
		});
	});
});

// deleteQuestionService Tests

describe('deleteQuestionService', () => {
	beforeEach(async () => {
		await Promise.all([
			Question.deleteMany({}),
			Answer.deleteMany({}),
			User.deleteMany({}),
			Tag.deleteMany({}),
		]);
	});

	it('successfully deletes a question and all related answers when the logged-in user is the author', async () => {
		const author = await User.create({
			name: 'Mia',
			email: 'mia@example.com',
			password: 'hashedpassword',
		});
		const question = await Question.create({
			title: 'Question to delete',
			description: 'Will be deleted.',
			author: author._id,
		});
		await Answer.create({
			questionId: question._id,
			answerText: 'Answer 1',
			author: author._id,
		});
		await Answer.create({
			questionId: question._id,
			answerText: 'Answer 2',
			author: author._id,
		});

		await deleteQuestionService(question._id, { id: author._id.toString(), isAdmin: false });

		const deletedQuestion = await Question.findById(question._id);
		const remainingAnswers = await Answer.countDocuments({ questionId: question._id });
		expect(deletedQuestion).toBeNull();
		expect(remainingAnswers).toBe(0);
	});

	it('successfully deletes a question when the logged-in user is an admin', async () => {
		const author = await User.create({
			name: 'Ned',
			email: 'ned@example.com',
			password: 'hashedpassword',
		});
		const admin = await User.create({
			name: 'AdminUser',
			email: 'admin2@example.com',
			password: 'hashedpassword',
			isAdmin: true,
		});
		const question = await Question.create({
			title: 'Admin deletes this',
			description: 'Admin-deleted question.',
			author: author._id,
		});

		await deleteQuestionService(question._id, { id: admin._id.toString(), isAdmin: true });

		const deletedQuestion = await Question.findById(question._id);
		expect(deletedQuestion).toBeNull();
	});

	it('throws a 403 AppError when the logged-in user is not the author and not an admin', async () => {
		const author = await User.create({
			name: 'Olivia',
			email: 'olivia@example.com',
			password: 'hashedpassword',
		});
		const other = await User.create({
			name: 'Pete',
			email: 'pete@example.com',
			password: 'hashedpassword',
		});
		const question = await Question.create({
			title: 'Protected question',
			description: 'Should not be deleted by others.',
			author: author._id,
		});

		await expect(
			deleteQuestionService(question._id, { id: other._id.toString(), isAdmin: false })
		).rejects.toMatchObject({
			message: 'Not authorized to delete this question',
			statusCode: 403,
		});

		const stillExists = await Question.findById(question._id);
		expect(stillExists).not.toBeNull();
	});

	it('throws a 404 AppError when the question does not exist', async () => {
		const nonExistentId = new mongoose.Types.ObjectId();

		await expect(
			deleteQuestionService(
				nonExistentId,
				{ id: new mongoose.Types.ObjectId().toString(), isAdmin: false }
			)
		).rejects.toMatchObject({
			message: 'Question not found',
			statusCode: 404,
		});
	});
});

// upvoteQuestionService and downvoteQuestionService Tests

describe('upvoteQuestionService', () => {
	beforeEach(async () => {
		await Promise.all([
			Question.deleteMany({}),
			Answer.deleteMany({}),
			User.deleteMany({}),
			Tag.deleteMany({}),
		]);
	});

	it('successfully upvotes a question and updates voteCount', async () => {
		const user = await User.create({
			name: 'Quinn',
			email: 'quinn@example.com',
			password: 'hashedpassword',
		});
		const question = await Question.create({
			title: 'Upvote test',
			description: 'Testing upvote.',
			author: user._id,
		});

		const result = await upvoteQuestionService(question._id, user._id);

		expect(result.upvotes.map((id) => id.toString())).toContain(user._id.toString());
		expect(result.downvotes).toHaveLength(0);
		expect(result.voteCount).toBe(1);
	});

	it('repeating the same upvote does not duplicate the vote', async () => {
		const user = await User.create({
			name: 'Rosa',
			email: 'rosa@example.com',
			password: 'hashedpassword',
		});
		const question = await Question.create({
			title: 'Duplicate upvote test',
			description: 'Should not duplicate.',
			author: user._id,
		});

		await upvoteQuestionService(question._id, user._id);
		const result = await upvoteQuestionService(question._id, user._id);

		expect(result.upvotes).toHaveLength(1);
		expect(result.voteCount).toBe(1);
	});

	it('throws an error when the question does not exist', async () => {
		const nonExistentId = new mongoose.Types.ObjectId();
		const userId = new mongoose.Types.ObjectId();

		await expect(upvoteQuestionService(nonExistentId, userId)).rejects.toThrow('Document not found');
	});
});

describe('downvoteQuestionService', () => {
	beforeEach(async () => {
		await Promise.all([
			Question.deleteMany({}),
			Answer.deleteMany({}),
			User.deleteMany({}),
			Tag.deleteMany({}),
		]);
	});

	it('successfully downvotes a question and updates voteCount', async () => {
		const user = await User.create({
			name: 'Sam',
			email: 'sam@example.com',
			password: 'hashedpassword',
		});
		const question = await Question.create({
			title: 'Downvote test',
			description: 'Testing downvote.',
			author: user._id,
		});

		const result = await downvoteQuestionService(question._id, user._id);

		expect(result.downvotes.map((id) => id.toString())).toContain(user._id.toString());
		expect(result.upvotes).toHaveLength(0);
		expect(result.voteCount).toBe(-1);
	});

	it('switching from upvote to downvote removes the upvote, adds the downvote, and updates voteCount', async () => {
		const user = await User.create({
			name: 'Tina',
			email: 'tina@example.com',
			password: 'hashedpassword',
		});
		const question = await Question.create({
			title: 'Vote switch test',
			description: 'Upvote then downvote.',
			author: user._id,
		});

		await upvoteQuestionService(question._id, user._id);
		const result = await downvoteQuestionService(question._id, user._id);

		expect(result.upvotes).toHaveLength(0);
		expect(result.downvotes.map((id) => id.toString())).toContain(user._id.toString());
		expect(result.voteCount).toBe(-1);
	});

	it('repeating the same downvote does not duplicate the vote', async () => {
		const user = await User.create({
			name: 'Uma',
			email: 'uma@example.com',
			password: 'hashedpassword',
		});
		const question = await Question.create({
			title: 'Duplicate downvote test',
			description: 'Should not duplicate.',
			author: user._id,
		});

		await downvoteQuestionService(question._id, user._id);
		const result = await downvoteQuestionService(question._id, user._id);

		expect(result.downvotes).toHaveLength(1);
		expect(result.voteCount).toBe(-1);
	});

	it('throws an error when the question does not exist', async () => {
		const nonExistentId = new mongoose.Types.ObjectId();
		const userId = new mongoose.Types.ObjectId();

		await expect(downvoteQuestionService(nonExistentId, userId)).rejects.toThrow('Document not found');
	});
});

