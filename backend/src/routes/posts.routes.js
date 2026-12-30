const express = require('express');
const router = express.Router();
const postsController = require('../controllers/posts.controller');
const uploadPost = require('../config/multerPost');

router.get('/', postsController.getPosts);
router.post('/', postsController.createPost);
router.put('/:id', postsController.updatePost);
router.delete('/:id', postsController.deletePost);

router.post('/upload/photo', uploadPost.single('photo'), postsController.uploadPostPhoto);
router.post('/upload/video', uploadPost.single('video'), postsController.uploadPostVideo);

module.exports = router;
