const { poolPromise } = require('../config/db');
const { getIO } = require('../config/socket');

const getOffers = async (req, res) => {
  try {
    const pool = await poolPromise;
    const activeOnly = req.query.active === 'true';

    const where = activeOnly
      ? `WHERE CAST(GETDATE() AS DATE) BETWEEN o.StartAt AND o.EndAt`
      : '';

    const result = await pool.request().query(`
      SELECT
        o.OfferID,
        o.ServicesID,
        s.Name  AS ServiceName,
        s.Price AS ServicePrice,
        s.CategoryID,
        c.Name  AS CategoryName,
        o.DiscountPercent,
        CONVERT(VARCHAR(10), o.StartAt, 23) AS StartAt,
        CONVERT(VARCHAR(10), o.EndAt,   23) AS EndAt,
        o.Description,
        o.CreatedAt,
        o.UpdatedAt,
        CASE
          WHEN CAST(GETDATE() AS DATE) BETWEEN o.StartAt AND o.EndAt THEN 'Active'
          ELSE 'Expired'
        END AS Status
      FROM Offers o
      JOIN Services s  ON s.ServicesID  = o.ServicesID
      LEFT JOIN Category c ON c.CategoryID = s.CategoryID
      ${where}
      ORDER BY o.CreatedAt DESC
    `);

    return res.status(200).json(result.recordset);
  } catch (err) {
    console.error('Error fetching offers:', err);
    return res.status(500).json({ message: 'Error fetching offers' });
  }
};

const createOffer = async (req, res) => {
  const { ServicesID, DiscountPercent, StartAt, EndAt, Description } = req.body;

  if (!ServicesID || !DiscountPercent || !StartAt || !EndAt) {
    return res.status(400).json({ message: 'ServicesID, DiscountPercent, StartAt, and EndAt are required.' });
  }
  if (new Date(EndAt) < new Date(StartAt)) {
    return res.status(400).json({ message: 'EndAt must not be before StartAt.' });
  }

  try {
    const pool = await poolPromise;

    const overlap = await pool.request()
      .input('sid',     ServicesID)
      .input('startAt', StartAt)
      .input('endAt',   EndAt)
      .query(`
        SELECT COUNT(*) AS cnt FROM Offers
        WHERE ServicesID = @sid
          AND StartAt <= @endAt
          AND EndAt   >= @startAt
      `);

    if (overlap.recordset[0].cnt > 0) {
      return res.status(409).json({ message: 'An offer for this service already overlaps these dates.' });
    }

    const result = await pool.request()
      .input('sid',     ServicesID)
      .input('pct',     DiscountPercent)
      .input('startAt', StartAt)
      .input('endAt',   EndAt)
      .input('desc',    Description || null)
      .query(`
        INSERT INTO Offers (ServicesID, DiscountPercent, StartAt, EndAt, Description)
        OUTPUT INSERTED.OfferID
        VALUES (@sid, @pct, @startAt, @endAt, @desc)
      `);

    getIO()?.emit('offers:changed', {});
    return res.status(201).json({ OfferID: result.recordset[0].OfferID });
  } catch (err) {
    console.error('Error creating offer:', err);
    return res.status(500).json({ message: 'Error creating offer' });
  }
};

const updateOffer = async (req, res) => {
  const { id } = req.params;
  const { ServicesID, DiscountPercent, StartAt, EndAt, Description } = req.body;

  if (!ServicesID || !DiscountPercent || !StartAt || !EndAt) {
    return res.status(400).json({ message: 'ServicesID, DiscountPercent, StartAt, and EndAt are required.' });
  }
  if (new Date(EndAt) < new Date(StartAt)) {
    return res.status(400).json({ message: 'EndAt must not be before StartAt.' });
  }

  try {
    const pool = await poolPromise;

    const overlap = await pool.request()
      .input('sid',     ServicesID)
      .input('startAt', StartAt)
      .input('endAt',   EndAt)
      .input('id',      id)
      .query(`
        SELECT COUNT(*) AS cnt FROM Offers
        WHERE ServicesID = @sid
          AND OfferID   != @id
          AND StartAt   <= @endAt
          AND EndAt     >= @startAt
      `);

    if (overlap.recordset[0].cnt > 0) {
      return res.status(409).json({ message: 'An offer for this service already overlaps these dates.' });
    }

    await pool.request()
      .input('id',      id)
      .input('sid',     ServicesID)
      .input('pct',     DiscountPercent)
      .input('startAt', StartAt)
      .input('endAt',   EndAt)
      .input('desc',    Description || null)
      .query(`
        UPDATE Offers
        SET ServicesID      = @sid,
            DiscountPercent = @pct,
            StartAt         = @startAt,
            EndAt           = @endAt,
            Description     = @desc,
            UpdatedAt       = GETDATE()
        WHERE OfferID = @id
      `);

    getIO()?.emit('offers:changed', {});
    return res.status(200).json({ message: 'Offer updated' });
  } catch (err) {
    console.error('Error updating offer:', err);
    return res.status(500).json({ message: 'Error updating offer' });
  }
};

const deleteOffer = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', id)
      .query('DELETE FROM Offers WHERE OfferID = @id');
    getIO()?.emit('offers:changed', {});
    return res.status(200).json({ message: 'Offer deleted' });
  } catch (err) {
    console.error('Error deleting offer:', err);
    return res.status(500).json({ message: 'Error deleting offer' });
  }
};

module.exports = { getOffers, createOffer, updateOffer, deleteOffer };