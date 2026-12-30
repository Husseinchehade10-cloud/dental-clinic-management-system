const express = require('express');
const router  = express.Router();
const chatController = require('../controllers/chat.controller');

router.get('/days',         chatController.getMessageDays);
router.get('/messages',     chatController.getMessages);
router.post('/messages',    chatController.sendMessage);
router.post('/mark-read',   chatController.markRead);
router.get('/unread-count', chatController.getUnreadCount);

module.exports = router;