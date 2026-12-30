const { poolPromise } = require('../config/db');
const { getIO } = require('../config/socket');

// Get all bookings (with details) or filtered by workplace
const getBookings = async (req, res) => {
  const { workplaceId, patientId } = req.query;
  try {
    const pool = await poolPromise;
    let query = `
      SELECT b.BookID, b.StartTime, b.EndTime, b.Date,
             CASE
               WHEN b.Date < CAST(GETDATE() AS DATE) THEN 'Past'
               WHEN b.Date = CAST(GETDATE() AS DATE) AND b.StartTime < CAST(GETDATE() AS TIME) THEN 'Past'
               ELSE b.Status
             END AS Status,
             b.PatientID,
             p.FullName as PatientName, p.PhoneNumber as PatientPhone,
             b.WorkplaceID, w.Name as WorkplaceName, b.CauseID, c.Note as CauseNote, b.CreatedAt
      FROM Book b
      LEFT JOIN Patient p ON b.PatientID = p.PatientID
      LEFT JOIN Workplace w ON b.WorkplaceID = w.WorkplaceID
      LEFT JOIN Cause c ON b.CauseID = c.CauseID
    `;

    const request = pool.request();
    const conditions = [];
    if (workplaceId) {
      conditions.push(`b.WorkplaceID = @workplaceId`);
      request.input('workplaceId', workplaceId);
    }
    if (patientId) {
      conditions.push(`b.PatientID = @patientId AND b.Date >= CAST(GETDATE() AS DATE)`);
      request.input('patientId', patientId);
    }
    if (conditions.length > 0) {
      query += ` WHERE ` + conditions.join(' AND ');
    }

    query += ` ORDER BY b.Date ASC, b.StartTime ASC`;

    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
};

// Create a new booking
const createBooking = async (req, res) => {
  const { PatientID, WorkplaceID, Date: bookingDate, StartTime, EndTime, CauseID } = req.body;
  
  if (!PatientID || !WorkplaceID || !bookingDate || !StartTime || !EndTime || !CauseID) {
    return res.status(400).json({ 
      error: 'Missing required fields',
      messageEn: 'All fields are required.',
      messageAr: 'جميع الحقول مطلوبة.'
    });
  }

  try {
    const pool = await poolPromise;

    // Check for double-booking at the same workplace slot
    const doubleBookCheck = await pool.request()
      .input('workplaceId', WorkplaceID)
      .input('date', bookingDate)
      .input('startTime', StartTime)
      .query(`
        SELECT COUNT(*) as count 
        FROM Book 
        WHERE WorkplaceID = @workplaceId 
          AND Date = @date 
          AND StartTime = @startTime
          AND (Status IS NULL OR Status != 'Cancelled')
      `);

    if (doubleBookCheck.recordset[0].count > 0) {
      return res.status(400).json({
        error: 'Double booking',
        messageEn: 'This time slot is already booked for this workplace.',
        messageAr: 'هذا الوقت محجوز بالفعل في هذه العيادة.'
      });
    }

    // Insert the booking
    const result = await pool.request()
      .input('patientId', PatientID)
      .input('workplaceId', WorkplaceID)
      .input('date', bookingDate)
      .input('startTime', StartTime)
      .input('endTime', EndTime)
      .input('causeId', CauseID)
      .query(`
        INSERT INTO Book (PatientID, WorkplaceID, Date, StartTime, EndTime, CauseID, Status, CreatedAt)
        OUTPUT INSERTED.BookID
        VALUES (@patientId, @workplaceId, @date, @startTime, @endTime, @causeId, 'Active', GETDATE())
      `);

    getIO()?.emit('booking:created', { BookID: result.recordset[0].BookID, WorkplaceID: Number(WorkplaceID) });
    res.status(201).json({
      message: 'Booking created successfully',
      BookID: result.recordset[0].BookID
    });
  } catch (err) {
    console.error('Error creating booking:', err);
    res.status(500).json({ error: 'Failed to create booking' });
  }
};

// Update an existing booking
const updateBooking = async (req, res) => {
  const { id } = req.params;
  const { PatientID, WorkplaceID, Date: bookingDate, StartTime, EndTime, CauseID, Status } = req.body;

  if (!PatientID || !WorkplaceID || !bookingDate || !StartTime || !EndTime || !CauseID) {
    return res.status(400).json({ 
      error: 'Missing required fields',
      messageEn: 'All fields are required.',
      messageAr: 'جميع الحقول مطلوبة.'
    });
  }

  try {
    const pool = await poolPromise;

    // Check for double-booking (excluding this specific booking)
    const doubleBookCheck = await pool.request()
      .input('id', id)
      .input('workplaceId', WorkplaceID)
      .input('date', bookingDate)
      .input('startTime', StartTime)
      .query(`
        SELECT COUNT(*) as count 
        FROM Book 
        WHERE WorkplaceID = @workplaceId 
          AND Date = @date 
          AND StartTime = @startTime 
          AND BookID != @id
          AND (Status IS NULL OR Status != 'Cancelled')
      `);

    if (doubleBookCheck.recordset[0].count > 0) {
      return res.status(400).json({
        error: 'Double booking',
        messageEn: 'This time slot is already booked for this workplace.',
        messageAr: 'هذا الوقت محجوز بالفعل في هذه العيادة.'
      });
    }

    // Update the booking
    await pool.request()
      .input('id', id)
      .input('patientId', PatientID)
      .input('workplaceId', WorkplaceID)
      .input('date', bookingDate)
      .input('startTime', StartTime)
      .input('endTime', EndTime)
      .input('causeId', CauseID)
      .input('status', Status || 'Active')
      .query(`
        UPDATE Book 
        SET PatientID = @patientId, 
            WorkplaceID = @workplaceId, 
            Date = @date, 
            StartTime = @startTime, 
            EndTime = @endTime, 
            CauseID = @causeId,
            Status = @status
        WHERE BookID = @id
      `);

    getIO()?.emit('booking:updated', { BookID: Number(id), WorkplaceID: Number(WorkplaceID) });
    res.json({ message: 'Booking updated successfully' });
  } catch (err) {
    console.error('Error updating booking:', err);
    res.status(500).json({ error: 'Failed to update booking' });
  }
};

// Cancel (Delete) a booking
const deleteBooking = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', id)
      .query('DELETE FROM Book WHERE BookID = @id');
    
    getIO()?.emit('booking:deleted', { BookID: Number(id), WorkplaceID: null });
    res.json({ message: 'Booking cancelled successfully' });
  } catch (err) {
    console.error('Error deleting booking:', err);
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
};

// Get all booking causes
const getCauses = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT CauseID, Note FROM Cause ORDER BY Note ASC');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching causes:', err);
    res.status(500).json({ error: 'Failed to fetch causes' });
  }
};

// Create a new booking cause
const createCause = async (req, res) => {
  const { Note } = req.body;
  if (!Note || Note.trim() === '') {
    return res.status(400).json({ error: 'Cause note is required' });
  }
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('note', Note.trim())
      .query(`
        INSERT INTO Cause (Note) 
        OUTPUT INSERTED.CauseID, INSERTED.Note 
        VALUES (@note)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error('Error creating cause:', err);
    res.status(500).json({ error: 'Failed to create cause' });
  }
};

module.exports = {
  getBookings,
  createBooking,
  updateBooking,
  deleteBooking,
  getCauses,
  createCause
};
