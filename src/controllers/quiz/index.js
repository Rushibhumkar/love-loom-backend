const quizUseCase = require('./quizUseCase');

module.exports = (dependencies) => {
    return {
        addQuizCategory: async (req, res) => {
            const { category_name } = req.body;
            if (!category_name) {
                return res.status(400).json({ success: false, message: 'Please enter category_name', data: [] });
            }
            const result = await quizUseCase.addQuizCategory({ category_name });
            res.status(result.success ? 200 : 500).json(result);
        },
        addQuizQuestion: async (req, res) => {
            const { question_text, question_options, question_category_id, question_language } = req.body;

            if (!question_text || !question_options || !question_category_id || !question_language) {
                return res.status(400).json({ success: false, message: 'Please enter question_text, question_options, question_category_id, question_language', data: [] });
            }

            if (!question_options.length || !question_options instanceof Array) {
                return res.status(400).json({ success: false, message: 'Please enter question_options as Array', data: [] });
            }
            // validate question_category_id
            const categoryResult = await quizUseCase.getCategoryByID({ category_id: question_category_id });
            if (!categoryResult.success || !categoryResult.data.length) {
                return res.status(400).json({ success: false, message: 'Please enter valid question_category_id', data: [] });
            }

            const result = await quizUseCase.addQuizQuestion({ question_text, question_options, question_language, question_category_id });
            res.status(result.success ? 200 : 500).json(result);
        },
        bulkAddQuizQuestion: async (req, res) => {
            const { questions } = req.body;
            if (!questions || !questions.length || !questions instanceof Array) {
                return res.status(400).json({ success: false, message: 'Please enter questions as Array [{ question_text, question_options, question_category_id, question_language}]', data: [] });
            }

            // Do the validation on all Objects of Questions if anything fails then return
            for (let index = 0; index < questions.length; index++) {
                const { question_text, question_options, question_category_id, question_language } = questions[index];
                if (!question_text || !question_options || !question_category_id || !question_language) {
                    return res.status(400).json({ success: false, message: `Please enter question_text, question_options, question_category_id, question_language on index ${index}`, data: [] });
                }

                if (!question_options.length || !question_options instanceof Array) {
                    return res.status(400).json({ success: false, message: 'Please enter question_options as Array', data: [] });
                }
                // validate question_category_id
                const categoryResult = await quizUseCase.getCategoryByID({ category_id: question_category_id });
                if (!categoryResult.success || !categoryResult.data.length) {
                    return res.status(400).json({ success: false, message: 'Please enter valid question_category_id', data: [] });
                }
            }

            // Concurrently add them all
            const promises = questions.map(async (question) => await quizUseCase.addQuizQuestion(question));
            const results = await Promise.all(promises);
            // Check the Status of all of them
            const success = results.every((result) => result.success);
            const message = success ? 'Questions added successfully' : 'Something went wrong';
            const data = success ? results : [];
            res.status(success ? 200 : 500).json({ success, message, data });
        },
        getAllQuestions: async (req, res) => {
            const { search, page, limit } = req.query;
            const _search = search || '';
            const _page = parseInt(page) || 1;
            const _limit = parseInt(limit) || 10;
            const result = await quizUseCase.getAllQuestions({ search: _search, page: _page, limit: _limit });
            res.status(result.success ? 200 : 500).json(result);
        },
        getQuestionsByCategoryID: async (req, res) => {
            const {  page, limit } = req.query;
            const {  categoryID } = req.params;
            if (!categoryID) {
                return res.status(400).json({ success: false, message: 'Please enter category_id', data: [] });
            }
            const _category_id = categoryID;
            const _page = parseInt(page) || 1;
            const _limit = parseInt(limit) || 10;
            const result = await quizUseCase.getAllQuestionsByCategoryID({ category_id: _category_id, page: _page, limit: _limit });
            res.status(result.success ? 200 : 500).json(result);
        },
        getAllCategories: async (req, res) => {
            const { search, page, limit } = req.query;
            const _search = search || '';
            const _page = parseInt(page) || 1;
            const _limit = parseInt(limit) || 10;
            console.log({ search: _search, page: _page, limit: _limit });

            const result = await quizUseCase.getAllCategories({ search: _search, page: _page, limit: _limit });
            res.status(result.success ? 200 : 500).json(result);
        },
    }
};