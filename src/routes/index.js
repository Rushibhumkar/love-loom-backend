const express = require('express');
const testing = require('./testing');
const users = require('./users');
const payment = require('./payment');
const chats = require('./chats');
const quiz = require('./quiz');

const router = express.Router();
router.use('/uploads', require('./uploads'));
router.use('/testing', testing);
router.use('/users', users);
router.use('/payment', payment);
router.use('/chats', chats);
router.use('/quiz', quiz);

module.exports = router;
