const express = require("express");
const { quizController } = require('../controllers');

const {
  addQuizCategory,
  addQuizQuestion,
  bulkAddQuizQuestion,
  getAllCategories,
  getAllQuestions,
  getQuestionsByCategoryID,
} = quizController();

const router = express.Router();

router.route("/add-category").post(addQuizCategory);
router.route("/add-question").post(addQuizQuestion);
router.route("/add-question/bulk").post(bulkAddQuizQuestion);
router.route("/get-categories").get(getAllCategories);
router.route("/get-questions").get(getAllQuestions);
router.route("/get-questions/:categoryID").get(getQuestionsByCategoryID);

module.exports = router;
