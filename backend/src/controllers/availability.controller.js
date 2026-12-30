const { poolPromise } = require('../config/db');

// --- Workplaces ---

const getWorkplaces = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM Workplace WHERE DoctorID = 1');
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching workplaces:', error);
    return res.status(500).json({ message: 'Internal server error fetching workplaces' });
  }
};

const createWorkplace = async (req, res) => {
  const { name, location } = req.body;
  if (!name || !location) {
    return res.status(400).json({ message: 'Name and location are required' });
  }

  try {
    const pool = await poolPromise;
    const dup = await pool.request()
      .input('name', name)
      .input('location', location)
      .query('SELECT COUNT(*) AS cnt FROM Workplace WHERE Name = @name AND Location = @location AND DoctorID = 1');
    if (dup.recordset[0].cnt > 0) {
      return res.status(409).json({
        error: 'Duplicate workplace',
        message: 'A workplace with this name and location already exists.',
        messageFr: 'Un lieu de travail avec ce nom et cette adresse existe déjà.'
      });
    }
    await pool.request()
      .input('name', name)
      .input('location', location)
      .query('INSERT INTO Workplace (Name, Location, DoctorID) VALUES (@name, @location, 1)');
    return res.status(201).json({ message: 'Workplace created successfully' });
  } catch (error) {
    console.error('Error creating workplace:', error);
    return res.status(500).json({ message: 'Internal server error creating workplace' });
  }
};

const updateWorkplace = async (req, res) => {
  const { id } = req.params;
  const { name, location } = req.body;

  try {
    const pool = await poolPromise;
    const dup = await pool.request()
      .input('name', name)
      .input('location', location)
      .input('id', id)
      .query('SELECT COUNT(*) AS cnt FROM Workplace WHERE Name = @name AND Location = @location AND DoctorID = 1 AND WorkplaceID != @id');
    if (dup.recordset[0].cnt > 0) {
      return res.status(409).json({
        error: 'Duplicate workplace',
        message: 'A workplace with this name and location already exists.',
        messageFr: 'Un lieu de travail avec ce nom et cette adresse existe déjà.'
      });
    }
    await pool.request()
      .input('id', id)
      .input('name', name)
      .input('location', location)
      .query('UPDATE Workplace SET Name = @name, Location = @location WHERE WorkplaceID = @id AND DoctorID = 1');
    return res.status(200).json({ message: 'Workplace updated successfully' });
  } catch (error) {
    console.error('Error updating workplace:', error);
    return res.status(500).json({ message: 'Internal server error updating workplace' });
  }
};

const deleteWorkplace = async (req, res) => {
  const { id } = req.params;
  
  try {
    const pool = await poolPromise;
    // FK order: preserve past bookings as history (NULL out ref), delete active, then schedules, then workplace
    await pool.request().input('id', id).query(`
      UPDATE Book SET WorkplaceID = NULL
      WHERE WorkplaceID = @id
        AND (Date < CAST(GETDATE() AS DATE)
          OR (Date = CAST(GETDATE() AS DATE) AND StartTime < CAST(GETDATE() AS TIME)))
    `);
    await pool.request().input('id', id).query('DELETE FROM Book WHERE WorkplaceID = @id');
    await pool.request().input('id', id).query('DELETE FROM Availability WHERE WorkplaceID = @id');
    await pool.request().input('id', id).query('DELETE FROM Workplace WHERE WorkplaceID = @id AND DoctorID = 1');
    return res.status(200).json({ message: 'Workplace deleted successfully' });
  } catch (error) {
    console.error('Error deleting workplace:', error);
    return res.status(500).json({ message: 'Internal server error deleting workplace' });
  }
};

// --- Dates ---

const getDates = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT DateID, Name FROM Date');
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching dates:', error);
    return res.status(500).json({ message: 'Internal server error fetching dates' });
  }
};

// --- Availability ---

const getSchedules = async (req, res) => {
  const { workplaceId } = req.params;
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('wid', workplaceId)
      .query(`
        SELECT a.WorkplaceID, a.DateID, d.Name as DateName, a.StartTime, a.EndTime, a.SlotDuration 
        FROM Availability a
        JOIN Date d ON a.DateID = d.DateID
        WHERE a.WorkplaceID = @wid
      `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching schedules:', error);
    return res.status(500).json({ message: 'Internal server error fetching schedules' });
  }
};

const createSchedule = async (req, res) => {
  const { workplaceId } = req.params;
  const { dateId, startTime, endTime, slotDuration } = req.body;
  
  if (!dateId || !startTime || !endTime || !slotDuration) {
    return res.status(400).json({ message: 'Missing schedule fields' });
  }
  
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('wid', workplaceId)
      .input('did', dateId)
      .input('st', startTime)
      .input('et', endTime)
      .input('sd', slotDuration)
      .query(`
        INSERT INTO Availability (WorkplaceID, DateID, StartTime, EndTime, SlotDuration)
        VALUES (@wid, @did, @st, @et, @sd)
      `);
    return res.status(201).json({ message: 'Schedule added successfully' });
  } catch (error) {
    console.error('Error creating schedule:', error);
    return res.status(500).json({ message: 'Internal server error creating schedule' });
  }
};

const deleteSchedule = async (req, res) => {
  const { workplaceId, dateId, startTime } = req.params;
  
  try {
    const pool = await poolPromise;
    // Decode startTime since it might have colons
    const decodedStart = decodeURIComponent(startTime);
    await pool.request()
      .input('wid', workplaceId)
      .input('did', dateId)
      .input('st', decodedStart)
      .query('DELETE FROM Availability WHERE WorkplaceID = @wid AND DateID = @did AND StartTime = @st');
    return res.status(200).json({ message: 'Schedule deleted successfully' });
  } catch (error) {
    console.error('Error deleting schedule:', error);
    return res.status(500).json({ message: 'Internal server error deleting schedule' });
  }
};

module.exports = {
  getWorkplaces,
  createWorkplace,
  updateWorkplace,
  deleteWorkplace,
  getDates,
  getSchedules,
  createSchedule,
  deleteSchedule
};
