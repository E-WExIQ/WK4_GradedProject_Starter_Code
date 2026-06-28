import { createAnswerService, deleteAnswerService, downvoteAnswerService, getAnswersByQuestionIdService, updateAnswerService, upvoteAnswerService } from '../services/answerService.js';

// ================================
// 4.2.a getAnswersByQuestionId
// ================================
// Extract questionId from req.params.
// Call the service to get all answers for the given questionId.
// --------------------------------

export const getAnswersByQuestionId = async (req, res) => {
	const { questionId } = req.params;

	const answers = await getAnswersByQuestionIdService(questionId);

	res.status(200).json({
		success: true,
		message: 'Answers fetched successfully',
		data: answers,
	});
};

// ================================
// 4.2.b createAnswer
// ================================
// Extract questionId from req.params.
// Extract answerText from req.body.
// Extract author from req.user.id.
// Call the service to create an answer.
// Respond with status 201 (Created) instead of 200 for this endpoint.
// Include the created answer in the data field of the response.
// --------------------------------

export const createAnswer = async (req, res) => {
	const { questionId } = req.params;
	const { answerText } = req.body;
	const author = req.user.id;

	const answer = await createAnswerService(questionId, answerText, author);

	res.status(201).json({
		success: true,
		message: 'Answer created successfully',
		data: answer,
	});
};

// ================================
// 4.2.c updateAnswer
// ================================
// Extract answerId from req.params.
// Extract answerText from req.body.
// Call the service to update the answer.
// Pass the full req.user object for ownership/admin verification.
// --------------------------------

export const updateAnswer = async (req, res) => {
	const { answerId } = req.params;
	const { answerText } = req.body;

	const answer = await updateAnswerService(answerId, answerText, req.user);

	res.status(200).json({
		success: true,
		message: 'Answer updated successfully',
		data: answer,
	});
};

// ================================
// 4.2.d deleteAnswer
// ================================
// Extract answerId from req.params.
// Call the service to delete the answer.
// Pass the full req.user object for ownerhip/admin verification.
// No data field is included in the response.
// --------------------------------

export const deleteAnswer = async (req, res) => {
	const { answerId } = req.params;

	await deleteAnswerService(answerId, req.user);

	res.status(200).json({
		success: true,
		message: 'Answer deleted successfully',
	});
};

// ================================
// 4.2.e upvoteAnswer / downvoteAnswer
// ================================
// Extract answerId from req.params.
// Extract userId from req.user.id (set by the authenticate middleware).
// Call the appropriate service function to upvote/downvote the answer.
// --------------------------------

export const upvoteAnswer = async (req, res) => {
	const { answerId } = req.params;
	const userId = req.user.id;

	const answer = await upvoteAnswerService(answerId, userId);

	res.status(200).json({
		success: true,
		message: 'Answer upvoted successfully',
		data: answer,
	});
};

export const downvoteAnswer = async (req, res) => {
	const { answerId } = req.params;
	const userId = req.user.id;

	const answer = await downvoteAnswerService(answerId, userId);

	res.status(200).json({
		success: true,
		message: 'Answer downvoted successfully',
		data: answer,
	});
};



