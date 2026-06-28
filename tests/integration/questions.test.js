import request from 'supertest';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';

import app from '../../src/app.js';
import Question from '../../src/models/Question.js';
import Answer from '../../src/models/Answer.js';
import User from '../../src/models/User.js';
import Tag from '../../src/models/Tag.js';

dotenv.config();

if (!process.env.JWT_SECRET) {
	process.env.JWT_SECRET = 'test-secret';
}

// ===============================
// 6 Integration Tests for Questions API
// ===============================
// Integration tests for the Questions API endpoints.
// Generate tests for all endpoints, covering success cases and error cases.
// --------------------------------

const clearCollections = async () => {
	await Promise.all([
		Question.deleteMany({}),
		Answer.deleteMany({}),
		User.deleteMany({}),
		Tag.deleteMany({}),
	]);
};

const createQuestionFixture = async ({
	title = 'How do closures work?',
	description = 'Need a practical explanation of closures.',
	authorId,
	authorName = 'Alice',
	authorEmail = 'alice@example.com',
	tags = ['javascript', 'functions'],
	views = 0,
} = {}) => {
	const author = authorId
		? await User.findById(authorId)
		: await User.create({
			name: authorName,
			email: authorEmail,
			password: 'hashedpassword',
		});

	const tagDocs = await Promise.all(
		tags.map((name) => Tag.create({ name }))
	);

	return Question.create({
		title,
		description,
		author: author._id,
		tags: tagDocs.map((tag) => tag._id),
		views,
	});
};

const createAuthenticatedUser = async ({
	name,
	email,
	isAdmin = false,
} = {}) => {
	const user = await User.create({
		name,
		email,
		password: 'hashedpassword',
		isAdmin,
	});

	const token = jwt.sign(
		{ id: user._id.toString(), isAdmin: user.isAdmin },
		process.env.JWT_SECRET,
		{ expiresIn: '1h' }
	);

	return { user, token };
};

const authHeader = (token) => ({
	Authorization: `Bearer ${token}`,
});

describe('Questions API public endpoints', () => {
	beforeEach(async () => {
		await clearCollections();
	});

	describe('GET /api/questions', () => {
		it('returns all questions with populated author, tags, and answerCount', async () => {
			const firstQuestion = await createQuestionFixture({
				title: 'What is Node.js?',
				description: 'Explain the runtime.',
				authorName: 'Bob',
				authorEmail: 'bob@example.com',
				tags: ['nodejs'],
			});
			const secondQuestion = await createQuestionFixture({
				title: 'What is Express?',
				description: 'Explain the framework.',
				authorName: 'Carol',
				authorEmail: 'carol@example.com',
				tags: ['express', 'api'],
			});

			await Answer.create({
				questionId: firstQuestion._id,
				answerText: 'Node.js runs JavaScript on the server.',
				author: secondQuestion.author,
			});

			const response = await request(app).get('/api/questions');

			expect(response.status).toBe(200);
			expect(response.body).toMatchObject({
				success: true,
				message: 'Questions fetched successfully',
			});
			expect(response.body.data).toHaveLength(2);
			expect(response.body.data[0]).toMatchObject({
				title: 'What is Express?',
				author: expect.objectContaining({ name: 'Carol' }),
				answerCount: 0,
			});
			expect(response.body.data[1]).toMatchObject({
				title: 'What is Node.js?',
				author: expect.objectContaining({ name: 'Bob' }),
				tags: [expect.objectContaining({ name: 'nodejs' })],
				answerCount: 1,
			});
		});

		it('returns questions sorted by createdAt descending', async () => {
			const olderQuestion = await createQuestionFixture({
				title: 'Older question',
				authorName: 'Diana',
				authorEmail: 'diana@example.com',
				tags: ['sort-older'],
			});
			await new Promise((resolve) => setTimeout(resolve, 10));
			const newerQuestion = await createQuestionFixture({
				title: 'Newer question',
				authorName: 'Evan',
				authorEmail: 'evan@example.com',
				tags: ['sort-newer'],
			});

			const response = await request(app).get('/api/questions');

			expect(response.status).toBe(200);
			expect(response.body.data).toHaveLength(2);
			expect(response.body.data[0]._id).toBe(newerQuestion._id.toString());
			expect(response.body.data[1]._id).toBe(olderQuestion._id.toString());
		});

		it('returns a 404 when no questions exist', async () => {
			const response = await request(app).get('/api/questions');

			expect(response.status).toBe(404);
			expect(response.body).toMatchObject({
				success: false,
				message: 'No questions found',
			});
		});
	});

	describe('GET /api/questions/:id', () => {
		it('returns a question with populated author, tags, answers, and increments views', async () => {
			const question = await createQuestionFixture({
				title: 'What is a closure?',
				description: 'Explain closures in JavaScript.',
				authorName: 'Frank',
				authorEmail: 'frank@example.com',
				tags: ['javascript'],
				views: 3,
			});
			const answerAuthor = await User.create({
				name: 'Grace',
				email: 'grace@example.com',
				password: 'hashedpassword',
			});

			await Answer.create({
				questionId: question._id,
				answerText: 'A closure is a function plus its lexical scope.',
				author: answerAuthor._id,
			});

			const response = await request(app).get(`/api/questions/${question._id}`);

			expect(response.status).toBe(200);
			expect(response.body).toMatchObject({
				success: true,
				message: 'Question fetched successfully',
			});
			expect(response.body.data).toMatchObject({
				_id: question._id.toString(),
				title: 'What is a closure?',
				views: 4,
				author: expect.objectContaining({ name: 'Frank' }),
				tags: [expect.objectContaining({ name: 'javascript' })],
			});
			expect(response.body.data.answers).toHaveLength(1);
			expect(response.body.data.answers[0]).toMatchObject({
				answerText: 'A closure is a function plus its lexical scope.',
				author: expect.objectContaining({ name: 'Grace' }),
			});

			const storedQuestion = await Question.findById(question._id);
			expect(storedQuestion.views).toBe(4);
		});

		it('returns a 404 when the question does not exist', async () => {
			const missingId = new mongoose.Types.ObjectId();

			const response = await request(app).get(`/api/questions/${missingId}`);

			expect(response.status).toBe(404);
			expect(response.body).toMatchObject({
				success: false,
				message: 'Question not found',
			});
		});

		it('returns a 500 for an invalid question id', async () => {
			const response = await request(app).get('/api/questions/not-a-valid-id');

			expect(response.status).toBe(500);
			expect(response.body).toMatchObject({
				success: false,
			});
		});
	});

	describe('GET /api/questions/:questionId/answers', () => {
		it('returns answers for a question with populated author names', async () => {
			const question = await createQuestionFixture({
				title: 'What is dependency injection?',
				description: 'Explain the pattern.',
				authorName: 'Hannah',
				authorEmail: 'hannah@example.com',
				tags: ['architecture'],
			});
			const answerAuthor = await User.create({
				name: 'Ian',
				email: 'ian@example.com',
				password: 'hashedpassword',
			});

			await Answer.create([
				{
					questionId: question._id,
					answerText: 'It is a technique for supplying dependencies.',
					author: answerAuthor._id,
				},
				{
					questionId: question._id,
					answerText: 'It improves testability and flexibility.',
					author: answerAuthor._id,
				},
			]);

			const response = await request(app).get(`/api/questions/${question._id}/answers`);

			expect(response.status).toBe(200);
			expect(response.body).toMatchObject({
				success: true,
				message: 'Answers fetched successfully',
			});
			expect(response.body.data).toHaveLength(2);
			expect(response.body.data).toEqual(
				expect.arrayContaining([
					expect.objectContaining({
						answerText: 'It is a technique for supplying dependencies.',
						author: expect.objectContaining({ name: 'Ian' }),
					}),
					expect.objectContaining({
						answerText: 'It improves testability and flexibility.',
						author: expect.objectContaining({ name: 'Ian' }),
					}),
				])
			);
		});

		it('returns a 404 when the question has no answers', async () => {
			const question = await createQuestionFixture({
				title: 'Unanswered question',
				description: 'No answers yet.',
				authorName: 'Jill',
				authorEmail: 'jill@example.com',
				tags: ['empty'],
			});

			const response = await request(app).get(`/api/questions/${question._id}/answers`);

			expect(response.status).toBe(404);
			expect(response.body).toMatchObject({
				success: false,
				message: 'No answers found',
			});
		});

		it('returns a 500 for an invalid question id', async () => {
			const response = await request(app).get('/api/questions/not-a-valid-id/answers');

			expect(response.status).toBe(500);
			expect(response.body).toMatchObject({
				success: false,
			});
		});
	});
});

describe('Questions API protected endpoints', () => {
	beforeEach(async () => {
		await clearCollections();
	});

	describe('POST /api/questions', () => {
		it('creates a question for the authenticated user and creates new tags', async () => {
			const { user, token } = await createAuthenticatedUser({
				name: 'Kara',
				email: 'kara@example.com',
			});

			const response = await request(app)
				.post('/api/questions')
				.set(authHeader(token))
				.send({
					title: 'How do I test auth?',
					description: 'Need an integration test pattern.',
					tags: 'testing, api, testing',
				});

			expect(response.status).toBe(201);
			expect(response.body).toMatchObject({
				success: true,
				message: 'Question created successfully',
			});
			expect(response.body.data).toMatchObject({
				title: 'How do I test auth?',
				description: 'Need an integration test pattern.',
				author: user._id.toString(),
			});
			expect(response.body.data.tags).toHaveLength(2);

			const createdTags = await Tag.find({ name: { $in: ['testing', 'api'] } });
			expect(createdTags).toHaveLength(2);
		});

		it('returns a 401 when no token is provided', async () => {
			const response = await request(app)
				.post('/api/questions')
				.send({
					title: 'Missing auth',
					description: 'This request should be rejected.',
					tags: 'security',
				});

			expect(response.status).toBe(401);
			expect(response.body).toMatchObject({
				success: false,
				message: 'No token provided, authorization denied.',
			});
		});

		it('returns a validation error when required fields are missing', async () => {
			const { token } = await createAuthenticatedUser({
				name: 'Lena',
				email: 'lena@example.com',
			});

			const response = await request(app)
				.post('/api/questions')
				.set(authHeader(token))
				.send({
					description: 'Missing title should fail.',
					tags: 'validation',
				});

			expect(response.status).toBe(500);
			expect(response.body.success).toBe(false);
			expect(response.body.message).toContain('Question validation failed');
		});
	});

	describe('PUT /api/questions/:id', () => {
		it('updates the authenticated user question', async () => {
			const { user, token } = await createAuthenticatedUser({
				name: 'Maya',
				email: 'maya@example.com',
			});
			const question = await createQuestionFixture({
				authorId: user._id,
				title: 'Old title',
				description: 'Old description',
				tags: ['old'],
			});

			const response = await request(app)
				.put(`/api/questions/${question._id}`)
				.set(authHeader(token))
				.send({
					title: 'New title',
					description: 'New description',
					tags: 'new, testing',
				});

			expect(response.status).toBe(200);
			expect(response.body).toMatchObject({
				success: true,
				message: 'Question updated successfully',
			});
			expect(response.body.data).toMatchObject({
				_id: question._id.toString(),
				title: 'New title',
				description: 'New description',
			});
			expect(response.body.data.tags).toHaveLength(2);
		});

		it('returns a 401 when no token is provided', async () => {
			const question = await createQuestionFixture({
				title: 'Needs auth',
				description: 'Update should be protected.',
				tags: ['auth'],
			});

			const response = await request(app)
				.put(`/api/questions/${question._id}`)
				.send({
					title: 'Ignored title',
					description: 'Ignored description',
					tags: 'ignored',
				});

			expect(response.status).toBe(401);
			expect(response.body).toMatchObject({
				success: false,
				message: 'No token provided, authorization denied.',
			});
		});

		it('returns a 403 when a non-owner attempts to update the question', async () => {
			const owner = await createAuthenticatedUser({
				name: 'Nina',
				email: 'nina@example.com',
			});
			const otherUser = await createAuthenticatedUser({
				name: 'Owen',
				email: 'owen@example.com',
			});
			const question = await createQuestionFixture({
				authorId: owner.user._id,
				title: 'Owner title',
				description: 'Owner description',
				tags: ['owner'],
			});

			const response = await request(app)
				.put(`/api/questions/${question._id}`)
				.set(authHeader(otherUser.token))
				.send({
					title: 'Unauthorized title',
					description: 'Unauthorized description',
					tags: 'forbidden',
				});

			expect(response.status).toBe(403);
			expect(response.body).toMatchObject({
				success: false,
				message: 'Not authorized to update this question',
			});
		});
	});

	describe('DELETE /api/questions/:id', () => {
		it('deletes the authenticated user question and its answers', async () => {
			const { user, token } = await createAuthenticatedUser({
				name: 'Pia',
				email: 'pia@example.com',
			});
			const question = await createQuestionFixture({
				authorId: user._id,
				title: 'Delete me',
				description: 'Delete this question.',
				tags: ['cleanup'],
			});
			await Answer.create({
				questionId: question._id,
				answerText: 'Answer to be removed.',
				author: user._id,
			});

			const response = await request(app)
				.delete(`/api/questions/${question._id}`)
				.set(authHeader(token));

			expect(response.status).toBe(200);
			expect(response.body).toMatchObject({
				success: true,
				message: 'Question deleted successfully',
			});

			expect(await Question.findById(question._id)).toBeNull();
			expect(await Answer.countDocuments({ questionId: question._id })).toBe(0);
		});

		it('returns a 401 when no token is provided', async () => {
			const question = await createQuestionFixture({
				title: 'Protected delete',
				description: 'No auth should fail.',
				tags: ['delete'],
			});

			const response = await request(app).delete(`/api/questions/${question._id}`);

			expect(response.status).toBe(401);
			expect(response.body).toMatchObject({
				success: false,
				message: 'No token provided, authorization denied.',
			});
		});

		it('returns a 403 when a non-owner attempts to delete the question', async () => {
			const owner = await createAuthenticatedUser({
				name: 'Quinn',
				email: 'quinn@example.com',
			});
			const otherUser = await createAuthenticatedUser({
				name: 'Ravi',
				email: 'ravi@example.com',
			});
			const question = await createQuestionFixture({
				authorId: owner.user._id,
				title: 'Keep me',
				description: 'Another user should not delete this.',
				tags: ['ownership'],
			});

			const response = await request(app)
				.delete(`/api/questions/${question._id}`)
				.set(authHeader(otherUser.token));

			expect(response.status).toBe(403);
			expect(response.body).toMatchObject({
				success: false,
				message: 'Not authorized to delete this question',
			});
		});
	});

	describe('POST /api/questions/:id/upvote', () => {
		it('upvotes the question for the authenticated user', async () => {
			const { user, token } = await createAuthenticatedUser({
				name: 'Sara',
				email: 'sara@example.com',
			});
			const question = await createQuestionFixture({
				title: 'Upvote me',
				description: 'Need one upvote.',
				tags: ['votes'],
			});

			const response = await request(app)
				.post(`/api/questions/${question._id}/upvote`) 
				.set(authHeader(token));

			expect(response.status).toBe(200);
			expect(response.body).toMatchObject({
				success: true,
				message: 'Question upvoted successfully',
			});
			expect(response.body.data.voteCount).toBe(1);
			expect(response.body.data.upvotes).toHaveLength(1);

			const storedQuestion = await Question.findById(question._id);
			expect(storedQuestion.voteCount).toBe(1);
			expect(storedQuestion.upvotes.map((vote) => vote.toString())).toContain(user._id.toString());
		});

		it('returns a 401 when no token is provided', async () => {
			const question = await createQuestionFixture({
				title: 'No auth upvote',
				description: 'Should be blocked.',
				tags: ['votes'],
			});

			const response = await request(app).post(`/api/questions/${question._id}/upvote`);

			expect(response.status).toBe(401);
			expect(response.body).toMatchObject({
				success: false,
				message: 'No token provided, authorization denied.',
			});
		});

		it('keeps the question unchanged when the same user upvotes twice', async () => {
			const { token } = await createAuthenticatedUser({
				name: 'Tara',
				email: 'tara@example.com',
			});
			const question = await createQuestionFixture({
				title: 'Double upvote',
				description: 'Should remain idempotent.',
				tags: ['idempotent'],
			});

			await request(app)
				.post(`/api/questions/${question._id}/upvote`)
				.set(authHeader(token));

			const response = await request(app)
				.post(`/api/questions/${question._id}/upvote`)
				.set(authHeader(token));

			expect(response.status).toBe(200);
			expect(response.body.data.voteCount).toBe(1);
			expect(response.body.data.upvotes).toHaveLength(1);
		});
	});

	describe('POST /api/questions/:id/downvote', () => {
		it('downvotes the question for the authenticated user', async () => {
			const { user, token } = await createAuthenticatedUser({
				name: 'Uma',
				email: 'uma@example.com',
			});
			const question = await createQuestionFixture({
				title: 'Downvote me',
				description: 'Need one downvote.',
				tags: ['votes'],
			});

			const response = await request(app)
				.post(`/api/questions/${question._id}/downvote`)
				.set(authHeader(token));

			expect(response.status).toBe(200);
			expect(response.body).toMatchObject({
				success: true,
				message: 'Question downvoted successfully',
			});
			expect(response.body.data.voteCount).toBe(-1);
			expect(response.body.data.downvotes).toHaveLength(1);

			const storedQuestion = await Question.findById(question._id);
			expect(storedQuestion.voteCount).toBe(-1);
			expect(storedQuestion.downvotes.map((vote) => vote.toString())).toContain(user._id.toString());
		});

		it('returns a 401 when no token is provided', async () => {
			const question = await createQuestionFixture({
				title: 'No auth downvote',
				description: 'Should be blocked.',
				tags: ['votes'],
			});

			const response = await request(app).post(`/api/questions/${question._id}/downvote`);

			expect(response.status).toBe(401);
			expect(response.body).toMatchObject({
				success: false,
				message: 'No token provided, authorization denied.',
			});
		});

		it('keeps the question unchanged when the same user downvotes twice', async () => {
			const { token } = await createAuthenticatedUser({
				name: 'Victor',
				email: 'victor@example.com',
			});
			const question = await createQuestionFixture({
				title: 'Double downvote',
				description: 'Should remain idempotent.',
				tags: ['idempotent'],
			});

			await request(app)
				.post(`/api/questions/${question._id}/downvote`)
				.set(authHeader(token));

			const response = await request(app)
				.post(`/api/questions/${question._id}/downvote`)
				.set(authHeader(token));

			expect(response.status).toBe(200);
			expect(response.body.data.voteCount).toBe(-1);
			expect(response.body.data.downvotes).toHaveLength(1);
		});
	});

	describe('POST /api/questions/:questionId/answers', () => {
		it('creates an answer for the authenticated user', async () => {
			const { user, token } = await createAuthenticatedUser({
				name: 'Wes',
				email: 'wes@example.com',
			});
			const question = await createQuestionFixture({
				authorId: user._id,
				title: 'Answer me',
				description: 'Need a response.',
				tags: ['answers'],
			});

			const response = await request(app)
				.post(`/api/questions/${question._id}/answers`)
				.set(authHeader(token))
				.send({
					answerText: 'Here is a helpful answer.',
				});

			expect(response.status).toBe(201);
			expect(response.body).toMatchObject({
				success: true,
				message: 'Answer created successfully',
			});
			expect(response.body.data).toMatchObject({
				answerText: 'Here is a helpful answer.',
				author: expect.objectContaining({ name: 'Wes' }),
			});
			expect(await Answer.countDocuments({ questionId: question._id })).toBe(1);
		});

		it('returns a 401 when no token is provided', async () => {
			const question = await createQuestionFixture({
				title: 'Protected answer',
				description: 'No auth should fail.',
				tags: ['answers'],
			});

			const response = await request(app)
				.post(`/api/questions/${question._id}/answers`)
				.send({ answerText: 'Blocked answer.' });

			expect(response.status).toBe(401);
			expect(response.body).toMatchObject({
				success: false,
				message: 'No token provided, authorization denied.',
			});
		});

		it('returns a validation error when answerText is missing', async () => {
			const { token } = await createAuthenticatedUser({
				name: 'Yara',
				email: 'yara@example.com',
			});
			const question = await createQuestionFixture({
				title: 'Validate answer text',
				description: 'Missing text should fail.',
				tags: ['answers'],
			});

			const response = await request(app)
				.post(`/api/questions/${question._id}/answers`)
				.set(authHeader(token))
				.send({});

			expect(response.status).toBe(500);
			expect(response.body.success).toBe(false);
			expect(response.body.message).toContain('Answer validation failed');
		});
	});
});


