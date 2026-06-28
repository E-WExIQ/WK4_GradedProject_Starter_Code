import { createQuestionService, deleteQuestionService, downvoteQuestionService, getAllQuestionsService, getQuestionByIdService, updateQuestionService, upvoteQuestionService } from '../services/questionService.js';

// ================================
// 4.1.a getAllQuestions
// ================================
// Call the service to get all questions.
// --------------------------------

export const getAllQuestions = async (req, res) => {
    const questions = await getAllQuestionsService();

    res.status(200).json({
        success: true,
        message: 'Questions fetched successfully',
        data: questions,
    });
};

// ================================
// 4.1.b getQuestionById
// ================================
// Extract id from req.params.
// Call the service to get the question by id.
// --------------------------------

export const getQuestionById = async (req, res) => {
    const { id } = req.params;

    const question = await getQuestionByIdService(id);

    res.status(200).json({
        success: true,
        message: 'Question fetched successfully',
        data: question,
    });
};

// ================================
// 4.1.c createQuestion
// ================================
// Extract title, description, tags from req.body.
// Extract author from req.user.id.
// Call the service to create a question.
// --------------------------------

export const createQuestion = async (req, res) => {
    const { title, description, tags } = req.body;
    const author = req.user.id;

    const question = await createQuestionService(title, description, tags, author);

    res.status(201).json({
        success: true,
        message: 'Question created successfully',
        data: question,
    });
};

// ================================
// 4.1.d updateQuestion
// ================================
// Extract id from req.params.
// Extract title, description, tags from req.body.
// Call the service to update a question.
// Pass the full req.user object so service can perform ownership/admin verification.
// --------------------------------

export const updateQuestion = async (req, res) => {
    const { id } = req.params;
    const { title, description, tags } = req.body;

    const question = await updateQuestionService(id, title, description, tags, req.user);

    res.status(200).json({
        success: true,
        message: 'Question updated successfully',
        data: question,
    });
};

// ================================
// 4.1.e deleteQuestion
// ================================
// Call the delete question service with arguments req.params.id and req.user.
// Pass the full req.user object for ownership/admin verification.
// --------------------------------

export const deleteQuestion = async (req, res) => {
    const { id } = req.params;

    const question = await deleteQuestionService(id, req.user);

    res.status(200).json({
        success: true,
        message: 'Question deleted successfully',
        data: question,
    });
};

// ================================
// 4.1.f. upVoteQuestion / downVoteQuestion
// ================================
// Extract the document id from req.params.
// Extract userId from req.user.id (set by the authenticate mddleware).
// Call the appropriate service function to upvote/downvote the question.
// --------------------------------

export const upvoteQuestion = async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;

    const question = await upvoteQuestionService(id, userId);

    res.status(200).json({
        success: true,
        message: 'Question upvoted successfully',
        data: question,
    });
};

export const downvoteQuestion = async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;

    const question = await downvoteQuestionService(id, userId);

    res.status(200).json({
        success: true,
        message: 'Question downvoted successfully',
        data: question,
    });
};






