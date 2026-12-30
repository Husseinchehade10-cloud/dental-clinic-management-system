const { poolPromise } = require('../config/db');
const { getIO } = require('../config/socket');

// GET /posts — list all posts
const getPosts = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT p.PostID, p.Title, p.Description, p.MediaVideo, p.MediaLink, p.MediaPhoto, p.SpecialityID, s.Name AS SpecialityName
      FROM Post p
      LEFT JOIN Speciality s ON p.SpecialityID = s.SpecialityID
    `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching posts:', error);
    return res.status(500).json({ message: 'Internal server error fetching posts', error: error.message });
  }
};

// POST /posts — create a new post
const createPost = async (req, res) => {
  const { Title, Description, MediaVideo, MediaLink, MediaPhoto, SpecialityID } = req.body;

  if (!SpecialityID) {
    return res.status(400).json({ message: 'SpecialityID is required' });
  }

  try {
    const pool = await poolPromise;
    await pool.request()
      .input('title', Title ? Title.trim() : null)
      .input('description', Description ? Description.trim() : null)
      .input('mediaVideo', MediaVideo ? MediaVideo.trim() : null)
      .input('mediaLink', MediaLink ? MediaLink.trim() : null)
      .input('mediaPhoto', MediaPhoto ? MediaPhoto.trim() : null)
      .input('specialityId', SpecialityID)
      .query(`
        INSERT INTO Post (Title, Description, MediaVideo, MediaLink, MediaPhoto, SpecialityID)
        VALUES (@title, @description, @mediaVideo, @mediaLink, @mediaPhoto, @specialityId)
      `);

    getIO()?.emit('posts:changed', {});
    return res.status(201).json({ message: 'Post created successfully' });
  } catch (error) {
    console.error('Error creating post:', error);
    return res.status(500).json({ message: 'Internal server error creating post', error: error.message });
  }
};

// PUT /posts/:id — update a post
const updatePost = async (req, res) => {
  const { id } = req.params;
  const { Title, Description, MediaVideo, MediaLink, MediaPhoto, SpecialityID } = req.body;

  try {
    const pool = await poolPromise;
    
    // Check if post exists
    const check = await pool.request()
      .input('id', id)
      .query(`SELECT PostID FROM Post WHERE PostID = @id`);
    
    if (check.recordset.length === 0) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const request = pool.request().input('id', id);
    const setParts = [];

    if (Title !== undefined)        { request.input('title', Title ? Title.trim() : null); setParts.push('Title = @title'); }
    if (Description !== undefined)  { request.input('description', Description ? Description.trim() : null); setParts.push('Description = @description'); }
    if (MediaVideo !== undefined)   { request.input('mediaVideo', MediaVideo ? MediaVideo.trim() : null); setParts.push('MediaVideo = @mediaVideo'); }
    if (MediaLink !== undefined)    { request.input('mediaLink', MediaLink ? MediaLink.trim() : null); setParts.push('MediaLink = @mediaLink'); }
    if (MediaPhoto !== undefined)   { request.input('mediaPhoto', MediaPhoto ? MediaPhoto.trim() : null); setParts.push('MediaPhoto = @mediaPhoto'); }
    if (SpecialityID !== undefined) { request.input('specialityId', SpecialityID); setParts.push('SpecialityID = @specialityId'); }

    if (setParts.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    await request.query(`UPDATE Post SET ${setParts.join(', ')} WHERE PostID = @id`);
    getIO()?.emit('posts:changed', {});
    return res.status(200).json({ message: 'Post updated successfully' });
  } catch (error) {
    console.error('Error updating post:', error);
    return res.status(500).json({ message: 'Internal server error updating post', error: error.message });
  }
};

// DELETE /posts/:id — delete a post
const deletePost = async (req, res) => {
  const { id } = req.params;

  try {
    const pool = await poolPromise;
    const check = await pool.request()
      .input('id', id)
      .query(`SELECT PostID FROM Post WHERE PostID = @id`);

    if (check.recordset.length === 0) {
      return res.status(404).json({ message: 'Post not found' });
    }

    await pool.request()
      .input('id', id)
      .query(`DELETE FROM Post WHERE PostID = @id`);

    getIO()?.emit('posts:changed', {});
    return res.status(200).json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Error deleting post:', error);
    return res.status(500).json({ message: 'Internal server error deleting post', error: error.message });
  }
};

// POST /posts/upload/photo — upload post photo
const uploadPostPhoto = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No photo file uploaded' });
  }

  const host = req.get('host') || 'localhost:3001';
  const protocol = req.protocol || 'http';
  const photoUrl = `${protocol}://${host}/uploads/posts/${req.file.filename}`;

  return res.status(200).json({ message: 'Post photo uploaded successfully', photoUrl });
};

// POST /posts/upload/video — upload post video
const uploadPostVideo = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No video file uploaded' });
  }

  const host = req.get('host') || 'localhost:3001';
  const protocol = req.protocol || 'http';
  const videoUrl = `${protocol}://${host}/uploads/posts/${req.file.filename}`;

  return res.status(200).json({ message: 'Post video uploaded successfully', videoUrl });
};

module.exports = {
  getPosts,
  createPost,
  updatePost,
  deletePost,
  uploadPostPhoto,
  uploadPostVideo,
};
