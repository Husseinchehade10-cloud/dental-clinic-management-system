const { poolPromise, sql } = require('../config/db');

// GET /chat/messages?date=YYYY-MM-DD
// Returns all messages for a specific calendar date (local server date).
// If date is omitted or invalid, defaults to today.
const getMessages = async (req, res) => {
  const raw  = req.query.date;
  const date = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
  try {
    const pool    = await poolPromise;
    const request = pool.request();
    let query;
    if (date) {
      request.input('date', sql.Date, date);
      query = `
        SELECT MessageID, SenderRole, SenderName, MessageText,
               CONVERT(VARCHAR(23), SentAt, 126) AS SentAt,
               CONVERT(VARCHAR(23), ReadAt, 126)  AS ReadAt
        FROM   ChatMessage
        WHERE  CAST(SentAt AS DATE) = @date
        ORDER  BY SentAt ASC, MessageID ASC
      `;
    } else {
      query = `
        SELECT MessageID, SenderRole, SenderName, MessageText,
               CONVERT(VARCHAR(23), SentAt, 126) AS SentAt,
               CONVERT(VARCHAR(23), ReadAt, 126)  AS ReadAt
        FROM   ChatMessage
        WHERE  CAST(SentAt AS DATE) = CAST(GETDATE() AS DATE)
        ORDER  BY SentAt ASC, MessageID ASC
      `;
    }
    const result = await request.query(query);
    return res.status(200).json(result.recordset);
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching messages', error: error.message });
  }
};

// GET /chat/days
// Returns distinct calendar dates (YYYY-MM-DD) that have messages, newest first.
const getMessageDays = async (_req, res) => {
  try {
    const pool   = await poolPromise;
    const result = await pool.request().query(`
      SELECT DISTINCT CONVERT(VARCHAR(10), SentAt, 23) AS day
      FROM   ChatMessage
      ORDER  BY day DESC
    `);
    return res.status(200).json(result.recordset.map(r => r.day));
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching message days', error: error.message });
  }
};

// POST /chat/messages  — body: { senderRole, senderName, messageText }
const sendMessage = async (req, res) => {
  const { senderRole, senderName, messageText } = req.body;
  if (!senderRole || !senderName || !messageText?.trim()) {
    return res.status(400).json({ message: 'senderRole, senderName, and messageText are required' });
  }
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('senderRole',  sql.NVarChar(20),      senderRole)
      .input('senderName',  sql.NVarChar(100),     senderName)
      .input('messageText', sql.NVarChar(sql.MAX), messageText.trim())
      .query(`
        INSERT INTO ChatMessage (SenderRole, SenderName, MessageText)
        VALUES (@senderRole, @senderName, @messageText)
      `);
    return res.status(201).json({ message: 'Message sent' });
  } catch (error) {
    return res.status(500).json({ message: 'Error sending message', error: error.message });
  }
};

// POST /chat/mark-read  — body: { readerRole }
const markRead = async (req, res) => {
  const { readerRole } = req.body;
  if (!readerRole) {
    return res.status(400).json({ message: 'readerRole is required' });
  }
  const otherRole = readerRole === 'Doctor' ? 'Secretary' : 'Doctor';
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('otherRole', sql.NVarChar(20), otherRole)
      .query(`
        UPDATE ChatMessage
        SET    ReadAt = GETDATE()
        WHERE  SenderRole = @otherRole AND ReadAt IS NULL
      `);
    return res.status(200).json({ message: 'Messages marked as read' });
  } catch (error) {
    return res.status(500).json({ message: 'Error marking messages as read', error: error.message });
  }
};

// GET /chat/unread-count?role=Doctor
const getUnreadCount = async (req, res) => {
  const { role } = req.query;
  if (!role) {
    return res.status(400).json({ message: 'role query param is required' });
  }
  const otherRole = role === 'Doctor' ? 'Secretary' : 'Doctor';
  try {
    const pool   = await poolPromise;
    const result = await pool.request()
      .input('otherRole', sql.NVarChar(20), otherRole)
      .query(`
        SELECT COUNT(*) AS count
        FROM   ChatMessage
        WHERE  SenderRole = @otherRole AND ReadAt IS NULL
      `);
    return res.status(200).json({ count: result.recordset[0].count });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching unread count', error: error.message });
  }
};

module.exports = { getMessages, getMessageDays, sendMessage, markRead, getUnreadCount };