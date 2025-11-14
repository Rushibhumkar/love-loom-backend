const { v4: uuidv4 } = require('uuid');
const { sqlQuery } = require('../../Modules/sqlHandler');
const moment = require('moment');

module.exports = {
  addQuizCategory: async (data) => {
    try {
      const { category_name } = data;
      if (!category_name) return { success: false, message: 'Please enter catagory name', data: [] };
      const category_id = uuidv4();
      const createdAt = moment().format('YYYY-MM-DD HH:mm:ss');
      const updatedAt = moment().format('YYYY-MM-DD HH:mm:ss');
      const result = await sqlQuery(
        `INSERT INTO db_quiz_category (category_id, category_name, created_at, updated_at) VALUES (?, ?, ?, ?)`,
        [category_id, category_name, createdAt, updatedAt]
      );
      if (result) return { success: true, message: 'Catagory added successfully', data: { category_id, category_name, createdAt, updatedAt } };
      return { success: false, message: 'Something went wrong', data: [] };
    } catch (error) {
      console.error('Error Adding Catagory:', error);
      return { success: false, message: error };
    }
  },
  getCategoryByID: async (data) => {
    const { category_id } = data;
    try {
      const result = await sqlQuery(`SELECT * FROM db_quiz_category WHERE category_id = ?`, [category_id]);
      if (result) return { success: true, message: 'Catagory added successfully', data: result };
      return { success: false, message: 'Something went wrong', data: [] };
    } catch (error) {
      console.error('Error Adding Catagory:', error);
      return { success: false, message: error };
    }
  },
  getAllCategories: async (data) => {
    const { search, page, limit } = data;
    try {
      const offset = (page - 1) * limit;
      const result = await sqlQuery(`SELECT * FROM db_quiz_category WHERE category_name LIKE ? LIMIT ? OFFSET ?`, [`%${search}%`, limit, offset]);
      const totalCount = await sqlQuery(`SELECT count(1) as count FROM db_quiz_category WHERE category_name LIKE ?`, [`%${search}%`]);

      if (result) return { success: true, message: 'Catagory added successfully', data: { categories: result, totalCount: totalCount[0].count } };
      return { success: false, message: 'Something went wrong', data: [] };
    } catch (error) {
      console.error('Error Adding Catagory:', error);
      return { success: false, message: error };
    }
  },
  addQuizQuestion: async (data) => {
    const { question_text, question_category_id, question_options, question_language } = data;
    try {

      const question_id = uuidv4();
      const createdAt = moment().format('YYYY-MM-DD HH:mm:ss');
      const updatedAt = moment().format('YYYY-MM-DD HH:mm:ss');
      const language = question_language.toLowerCase();
      const result = await sqlQuery(
        `INSERT INTO db_quiz_question (question_id, question_text, question_category_id, question_options,question_language, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [question_id, question_text, question_category_id, JSON.stringify(question_options), language, createdAt, updatedAt]
      );
      if (result) return { success: true, message: 'Question added successfully', data: { question_id, question_text, question_category_id, question_options, question_language: language, createdAt, updatedAt } };
      return { success: false, message: 'Something went wrong', data: [] };
    } catch (error) {
      console.error('Error Adding Question:', error);
      return { success: false, message: error };
    }
  },
  getAllQuestions: async (data) => {
    const { search, page, limit } = data;
    try {
      const offset = (page - 1) * limit;
      const result = await sqlQuery(`SELECT * FROM db_quiz_question WHERE question_text LIKE ? LIMIT ? OFFSET ?`, [`%${search}%`, limit, offset]);
      const totalCount = await sqlQuery(`SELECT count(1) as count FROM db_quiz_question WHERE question_text LIKE ?`, [`%${search}%`]);

      if (result) return { success: true, message: 'Question added successfully', data: { questions: result, totalCount: totalCount[0].count } };
      return { success: false, message: 'Something went wrong', data: [] };
    } catch (error) {
      console.error('Error Adding Question:', error);
      return { success: false, message: error };
    }
  },
  getAllQuestionsByCategoryID: async (data) => {
    const { category_id, page, limit } = data;
    try {
      const offset = (page - 1) * limit;
      const result = await sqlQuery(`SELECT * FROM db_quiz_question WHERE question_category_id = ? LIMIT ? OFFSET ?`, [category_id, limit, offset]);
      const totalCount = await sqlQuery(`SELECT count(1) as count FROM db_quiz_question WHERE question_category_id = ?`, [category_id]);

      if (result) return { success: true, message: 'Question added successfully', data: { questions: result, totalCount: totalCount[0].count } };
      return { success: false, message: 'Something went wrong', data: [] };
    } catch (error) {
      console.error('Error Adding Question:', error);
      return { success: false, message: error };
    }
  },
  addAnswer: async (data) => {
    //userID 	answer_sessionID 	question_id 	answer 	answer_timestamp 	answer_metadata 	
    const { userID, answer_sessionID, question_id, answer, answer_timestamp, answer_metadata } = data;
    if (!userID) {
      return { success: false, message: 'userID is required' };
    }
    if (answer_metadata && answer_metadata instanceof Object == false) {
      return { success: false, message: 'answer_metadata is required as object' };
    }
    try {
      const result = await sqlQuery(
        `INSERT INTO db_quiz_answer (userID, answer_sessionID, question_id, answer, answer_timestamp, answer_metadata) VALUES (?, ?, ?, ?, ?, ?)`,
        [userID, answer_sessionID, question_id, answer, answer_timestamp, JSON.stringify(answer_metadata)]
      );
      if (result) return { success: true, message: 'Answer added successfully', data: { userID, answer_sessionID, question_id, answer, answer_timestamp, answer_metadata } };
      return { success: false, message: 'Something went wrong', data: [] };
    } catch (error) {
      console.error('Error Adding Answer:', error);
      return { success: false, message: error };
    }
  },
  getAnswerBySessionAndUserID: async (data) => {
    const { userID, answer_sessionID } = data;
    try {
      const result = await sqlQuery(`SELECT * FROM db_quiz_answer WHERE userID = ? AND answer_sessionID = ?`, [userID, answer_sessionID]);
      if (result) return { success: true, message: 'Answer added successfully', data: result };
      return { success: false, message: 'Something went wrong', data: [] };
    } catch (error) {
      console.error('Error Adding Answer:', error);
      return { success: false, message: error };
    }
  },
  saveSessionResult: async (data) => {
    // data = { answer_sessionID, userID, partnerUserID, totalQuestions, correctGuesses }
    const { answer_sessionID, userID, partnerUserID, totalQuestions, correctGuesses } = data;
    try {
      const sql = `
        INSERT INTO db_quiz_session_result
          (answer_sessionID, userID, partnerUserID, totalQuestions, correctGuesses, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE
          partnerUserID = VALUES(partnerUserID),
          totalQuestions = VALUES(totalQuestions),
          correctGuesses = VALUES(correctGuesses),
          created_at = NOW()
      `;
      const params = [answer_sessionID, userID, partnerUserID, totalQuestions, correctGuesses];
      const res = await sqlQuery(sql, params);
      return { success: true, data: res };
    } catch (error) {
      console.error('saveSessionResult error:', error);
      return { success: false, message: String(error) };
    }
  },
};
