const { poolPromise } = require('../config/db');
const fs = require('fs');
const { getIO } = require('../config/socket');
const path = require('path');

// Get all dental records for a patient (diagnoses, completed work, photos)
const getPatientDentalRecords = async (req, res) => {
  const { patientId } = req.params;
  if (!patientId) {
    return res.status(400).json({ message: 'PatientID parameter is required' });
  }

  try {
    const pool = await poolPromise;

    // 1. Fetch diagnoses
    const diagnosesRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT
          d.DiagnosisID,
          d.CreatedAt,
          d.PatientID,
          d.ToothID,
          t.Number AS ToothNumber,
          d.SideID,
          s.Number AS SideNumber,
          d.Status_Of_DiagnosisID,
          sod.Name AS DiagnosisName,
          sod.Description AS DiagnosisDescription,
          sod.IconPath AS DiagnosisIconPath,
          d.ServicesID,
          srv.Name AS ServiceName,
          srv.Price AS ServicePrice,
          d.Note
        FROM Diagnosis d
        LEFT JOIN Tooth t ON d.ToothID = t.ToothID
        LEFT JOIN Side s ON d.SideID = s.SideID
        LEFT JOIN Status_Of_Diagnosis sod ON d.Status_Of_DiagnosisID = sod.Status_Of_DiagnosisID
        LEFT JOIN Services srv ON d.ServicesID = srv.ServicesID
        WHERE d.PatientID = @patientId
        ORDER BY d.CreatedAt DESC, d.DiagnosisID DESC
      `);

    // 2. Fetch completed real work / treatments
    const treatmentsRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT
          rw.Real_WorkID,
          rw.CreatedAt,
          rw.EndAt,
          rw.Note,
          rw.PatientID,
          rw.ToothID,
          t.Number AS ToothNumber,
          rw.SideID,
          s.Number AS SideNumber,
          rw.ServicesID,
          srv.Name AS ServiceName,
          srv.Code AS ServiceCode,
          srv.Price AS ServicePrice,
          rw.StatusID,
          rw.DiagnosesPatientID
        FROM Real_Work rw
        LEFT JOIN Tooth t ON rw.ToothID = t.ToothID
        LEFT JOIN Side s ON rw.SideID = s.SideID
        LEFT JOIN Services srv ON rw.ServicesID = srv.ServicesID
        WHERE rw.PatientID = @patientId
        ORDER BY rw.CreatedAt DESC, rw.Real_WorkID DESC
      `);

    // 3. Fetch photos associated with patient's diagnoses or treatments
    const photosRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT p.PhotoID, p.Path, p.Name, p.DiagnosisID, p.Real_WorkID
        FROM Photo p
        WHERE p.DiagnosisID IN (SELECT DiagnosisID FROM Diagnosis WHERE PatientID = @patientId)
           OR p.Real_WorkID IN (SELECT Real_WorkID FROM Real_Work WHERE PatientID = @patientId)
      `);

    // 4. Fetch sessions linked to this patient's treatments (isolated — won't crash endpoint)
    let sessionRows = [];
    try {
      const sessionsRes = await pool.request()
        .input('patientId', patientId)
        .query(`
          SELECT
            sfrt.Real_WorkID,
            ts.TretSessionsId,
            ts.Date AS SessionDate,
            ts.[Number of Sessions] AS SessionNumber,
            ts.Price AS SessionPrice,
            ts.DiagnosesPatientID
          FROM TretSessions ts
          JOIN SessionsForRealTret sfrt ON sfrt.TretSessionsId = ts.TretSessionsId
          JOIN Real_Work rw ON rw.Real_WorkID = sfrt.Real_WorkID
          WHERE rw.PatientID = @patientId
          ORDER BY ts.Date ASC, ts.TretSessionsId ASC
        `);
      sessionRows = sessionsRes.recordset;
    } catch (e) {
      console.warn('sessions query failed (non-fatal):', e.message);
    }

    // 5. Fetch lab works linked to this patient's treatments (isolated — won't crash endpoint)
    let labWorkRows = [];
    try {
      const labWorksRes = await pool.request()
        .input('patientId', patientId)
        .query(`
          SELECT
            stl.Sending_To_LabID,
            rw.Real_WorkID,
            stl.SendAt,
            stl.ReceivedAt,
            stl.Status AS LabStatus,
            stl.Note AS LabNote,
            stl.LabID,
            l.Name AS LabName,
            l.Location AS LabLocation,
            m.Type_Of_MaterialID,
            m.Name AS MaterialName,
            m.Code AS MaterialCode
          FROM Real_Work rw
          JOIN Sending_To_Lab stl ON stl.Real_WorkID = rw.Real_WorkID
          LEFT JOIN Lab l ON l.LabID = stl.LabID
          LEFT JOIN Type_Of_Material m ON m.Type_Of_MaterialID = stl.Type_Of_MaterialID
          WHERE rw.PatientID = @patientId
        `);
      labWorkRows = labWorksRes.recordset;
    } catch (e) {
      console.warn('labWorks query failed (non-fatal):', e.message);
    }

    const photos = (photosRes.recordset || []).map(p => {
      let type = 'General';
      if (p.DiagnosisID) {
        type = 'Before';
      } else if (p.Real_WorkID) {
        type = 'After';
      }
      return {
        ...p,
        Type: type,
        PatientID: Number(patientId)
      };
    });

    return res.status(200).json({
      diagnoses: diagnosesRes.recordset,
      treatments: treatmentsRes.recordset,
      photos: photos,
      sessions: sessionRows,
      labWorks: labWorkRows
    });

  } catch (error) {
    console.error('Error fetching patient dental records:', error);
    return res.status(500).json({ message: 'Error fetching patient dental records', error: error.message });
  }
};

// Add a new diagnosis record
const addDiagnosis = async (req, res) => {
  const { patientId } = req.params;
  const { ToothNumber, SideNumber, Status_Of_DiagnosisID, ServicesID, Note, photoIds } = req.body;

  if (!patientId || !ToothNumber || !Status_Of_DiagnosisID) {
    return res.status(400).json({ message: 'PatientID, ToothNumber, and Status_Of_DiagnosisID are required' });
  }

  try {
    const pool = await poolPromise;

    // 1. Resolve ToothID
    const toothRes = await pool.request()
      .input('num', ToothNumber)
      .query('SELECT ToothID FROM Tooth WHERE Number = CAST(@num AS nvarchar(50))');
    
    if (toothRes.recordset.length === 0) {
      return res.status(404).json({ message: `Tooth number ${ToothNumber} is not seeded in the database` });
    }
    const toothId = toothRes.recordset[0].ToothID;

    // 2. Resolve SideID (if provided)
    let sideId = null;
    if (SideNumber !== undefined && SideNumber !== null) {
      const sideRes = await pool.request()
        .input('num', SideNumber)
        .query('SELECT SideID FROM Side WHERE Number = CAST(@num AS nvarchar(50))');
      
      if (sideRes.recordset.length === 0) {
        return res.status(404).json({ message: `Side number ${SideNumber} is not seeded in the database` });
      }
      sideId = sideRes.recordset[0].SideID;
    }

    // 3. Insert Diagnosis
    const srvId = ServicesID ? Number(ServicesID) : null;

    const insertRes = await pool.request()
      .input('patientId', patientId)
      .input('toothId', toothId)
      .input('sideId', sideId)
      .input('sodId', Status_Of_DiagnosisID)
      .input('servicesId', srvId)
      .input('note', Note || '')
      .query(`
        INSERT INTO Diagnosis (PatientID, ToothID, SideID, Status_Of_DiagnosisID, ServicesID, Note)
        OUTPUT INSERTED.DiagnosisID
        VALUES (@patientId, @toothId, @sideId, @sodId, @servicesId, @note)
      `);

    const diagnosisId = insertRes.recordset[0].DiagnosisID;

    if (photoIds && Array.isArray(photoIds) && photoIds.length > 0) {
      for (const pId of photoIds) {
        await pool.request()
          .input('diagnosisId', diagnosisId)
          .input('photoId', pId)
          .query('UPDATE Photo SET DiagnosisID = @diagnosisId WHERE PhotoID = @photoId');
      }
    }

    getIO()?.emit('dental:changed', { PatientID: Number(patientId), area: 'diagnosis' });
    return res.status(201).json({
      message: 'Diagnosis recorded successfully',
      DiagnosisID: diagnosisId
    });

  } catch (error) {
    console.error('Error adding diagnosis:', error);
    return res.status(500).json({ message: 'Error adding diagnosis', error: error.message });
  }
};

// Add a new treatment (Real_Work) record and automatically create a corresponding Invoice
const addRealWork = async (req, res) => {
  const { patientId } = req.params;
  const { ToothNumber, SideNumber, ServicesID, StatusID, Note, CreatedAt, EndAt, photoIds, DiagnosesPatientID, Discount } = req.body;

  if (!patientId || !ToothNumber || !ServicesID) {
    return res.status(400).json({ message: 'PatientID, ToothNumber, and ServicesID are required' });
  }

  try {
    const pool = await poolPromise;

    // 1. Resolve ToothID
    const toothRes = await pool.request()
      .input('num', ToothNumber)
      .query('SELECT ToothID FROM Tooth WHERE Number = CAST(@num AS nvarchar(50))');

    if (toothRes.recordset.length === 0) {
      return res.status(404).json({ message: `Tooth number ${ToothNumber} is not seeded in the database` });
    }
    const toothId = toothRes.recordset[0].ToothID;

    // 2. Resolve SideID (if provided)
    let sideId = null;
    if (SideNumber !== undefined && SideNumber !== null) {
      const sideRes = await pool.request()
        .input('num', SideNumber)
        .query('SELECT SideID FROM Side WHERE Number = CAST(@num AS nvarchar(50))');

      if (sideRes.recordset.length === 0) {
        return res.status(404).json({ message: `Side number ${SideNumber} is not seeded in the database` });
      }
      sideId = sideRes.recordset[0].SideID;
    }

    // 3. Status ID (default to Completed = 3 if not specified)
    const statusVal = StatusID ? Number(StatusID) : 3;
    const dpId = DiagnosesPatientID != null ? Number(DiagnosesPatientID) : null;

    // 4. If this is a Pending/In-Progress save and a DiagnosesPatientID is provided,
    //    check whether a Pending row already exists for the same (DP, Tooth, Side, Service).
    //    If one exists, return it instead of creating a duplicate.
    if (dpId && (statusVal === 1 || statusVal === 2)) {
      const dupReq = pool.request()
        .input('dpId', dpId)
        .input('toothId', toothId)
        .input('servicesId', ServicesID);
      const dupQuery = sideId != null
        ? dupReq.input('sideId', sideId).query(`
            SELECT TOP 1 Real_WorkID FROM Real_Work
            WHERE DiagnosesPatientID = @dpId
              AND ToothID = @toothId
              AND SideID = @sideId
              AND ServicesID = @servicesId
              AND StatusID IN (1, 2)
          `)
        : dupReq.query(`
            SELECT TOP 1 Real_WorkID FROM Real_Work
            WHERE DiagnosesPatientID = @dpId
              AND ToothID = @toothId
              AND SideID IS NULL
              AND ServicesID = @servicesId
              AND StatusID IN (1, 2)
          `);
      const dupRes = await dupQuery;
      if (dupRes.recordset.length > 0) {
        return res.status(200).json({
          message: 'Reusing existing pending treatment',
          Real_WorkID: dupRes.recordset[0].Real_WorkID,
          reused: true
        });
      }
    }

    // 5. Timestamps
    const timeCreated = CreatedAt || new Date().toISOString();
    const timeEnd = EndAt || new Date().toISOString();

    // 6. Fetch service price before transaction (read-only lookup)
    const serviceRes = await pool.request()
      .input('id', ServicesID)
      .query('SELECT Price FROM Services WHERE ServicesID = @id');

    const servicePrice = (serviceRes.recordset.length > 0 && serviceRes.recordset[0].Price)
      ? Number(serviceRes.recordset[0].Price)
      : 0.00;

    const discountVal = Number(Discount) >= 0 ? Number(Discount) : 0.00;
    const totalVal = servicePrice - discountVal;
    const workStatus = statusVal === 3 ? 'Completed' : statusVal === 4 ? 'Missing' : 'Pending';

    // 7. Transaction: Real_Work INSERT + photo links + Invoice INSERT are atomic.
    //    If Invoice INSERT fails, Real_Work is rolled back — no orphaned rows.
    const transaction = pool.transaction();
    await transaction.begin();

    try {
      // Insert Real_Work
      const insertReq = transaction.request()
        .input('patientId', patientId)
        .input('toothId', toothId)
        .input('sideId', sideId)
        .input('servicesId', ServicesID)
        .input('statusId', statusVal)
        .input('note', Note || '')
        .input('createdAt', timeCreated)
        .input('endAt', timeEnd);

      let insertRes;
      if (dpId) {
        insertReq.input('dpId', dpId);
        insertRes = await insertReq.query(`
          INSERT INTO Real_Work (PatientID, ToothID, SideID, ServicesID, StatusID, Note, CreatedAt, EndAt, DiagnosesPatientID)
          OUTPUT INSERTED.Real_WorkID
          VALUES (@patientId, @toothId, @sideId, @servicesId, @statusId, @note, @createdAt, @endAt, @dpId)
        `);
      } else {
        insertRes = await insertReq.query(`
          INSERT INTO Real_Work (PatientID, ToothID, SideID, ServicesID, StatusID, Note, CreatedAt, EndAt)
          OUTPUT INSERTED.Real_WorkID
          VALUES (@patientId, @toothId, @sideId, @servicesId, @statusId, @note, @createdAt, @endAt)
        `);
      }

      const realWorkId = insertRes.recordset[0].Real_WorkID;

      // Link photos inside transaction so a photo-link failure rolls back the whole record
      if (photoIds && Array.isArray(photoIds) && photoIds.length > 0) {
        for (const pId of photoIds) {
          await transaction.request()
            .input('realWorkId', realWorkId)
            .input('photoId', pId)
            .query('UPDATE Photo SET Real_WorkID = @realWorkId WHERE PhotoID = @photoId');
        }
      }

      // Guard: skip Invoice INSERT if one already exists for this Real_WorkID
      const existCheck = await transaction.request()
        .input('rwId', realWorkId)
        .query('SELECT InvoiceID FROM Invoice WHERE Real_WorkID = @rwId');

        // Group: skip Invoice INSERT if a sibling RealWork (same patient/DP/service/tooth/date, different side) already has one
        let hasSiblingInvoice = false;
        if (dpId != null && sideId != null) {
          const sibRes = await transaction.request()
            .input('patientId', patientId)
            .input('toothId', toothId)
            .input('servicesId', ServicesID)
            .input('sideId', sideId)
            .input('rwId', realWorkId)
            .input('dpId', dpId)
            .query(`
              SELECT TOP 1 inv.InvoiceID
              FROM Real_Work rw
              JOIN Invoice inv ON inv.Real_WorkID = rw.Real_WorkID
              WHERE rw.PatientID = @patientId
                AND rw.ToothID = @toothId
                AND rw.ServicesID = @servicesId
                AND rw.DiagnosesPatientID = @dpId
                AND rw.SideID <> @sideId
                AND rw.Real_WorkID <> @rwId
            `);
          hasSiblingInvoice = sibRes.recordset.length > 0;
        }

      if (existCheck.recordset.length === 0 && !hasSiblingInvoice) {
        await transaction.request()
          .input('nbr', 'INV-' + realWorkId)
          .input('amount', servicePrice)
          .input('discount', discountVal)
          .input('total', totalVal)
          .input('rwId', realWorkId)
          .input('dpId', dpId)
          .input('workStatus', workStatus)
          .query(`
            INSERT INTO Invoice
              (NbrOfInvoice, Amount, Discount, Total, Real_WorkID, DiagnosesPatientID,
               Type, SourceTable, SourceID, WorkStatus, DueDate, Statuss)
            VALUES
              (@nbr, @amount, @discount, @total, @rwId, @dpId,
               'RealWork', 'Real_Work', @rwId, @workStatus, NULL, 0)
          `);
      }

      await transaction.commit();
      getIO()?.emit('dental:changed', { PatientID: Number(patientId), area: 'treatment' });
      return res.status(201).json({
        message: 'Treatment and Invoice recorded successfully',
        Real_WorkID: realWorkId
      });

    } catch (err) {
      await transaction.rollback();
      throw err;
    }

  } catch (error) {
    console.error('Error adding treatment & invoice:', error);
    return res.status(500).json({ message: 'Error adding treatment & invoice', error: error.message });
  }
};

// Delete a diagnosis
const patchDiagnosisService = async (req, res) => {
  const { id } = req.params;
  const { ServicesID } = req.body;
  if (!id) return res.status(400).json({ message: 'DiagnosisID required' });
  try {
    const pool = await poolPromise;
    const srvId = ServicesID != null ? Number(ServicesID) : null;
    await pool.request()
      .input('id', id)
      .input('servicesId', srvId)
      .query('UPDATE Diagnosis SET ServicesID = @servicesId WHERE DiagnosisID = @id');
    getIO()?.emit('dental:changed', { PatientID: null, area: 'diagnosis' });
    return res.status(200).json({ message: 'Diagnosis service updated' });
  } catch (error) {
    console.error('Error updating diagnosis service:', error);
    return res.status(500).json({ message: 'Error updating diagnosis service', error: error.message });
  }
};

const updateDiagnosis = async (req, res) => {
  const { id } = req.params;
  const { Status_Of_DiagnosisID, ServicesID, Note, photoIds } = req.body;
  if (!id) return res.status(400).json({ message: 'DiagnosisID required' });
  try {
    const pool = await poolPromise;
    const sodId = Status_Of_DiagnosisID ? Number(Status_Of_DiagnosisID) : null;
    const srvId = ServicesID != null && ServicesID !== '' ? Number(ServicesID) : null;
    await pool.request()
      .input('id', id)
      .input('sodId', sodId)
      .input('servicesId', srvId)
      .input('note', Note || '')
      .query('UPDATE Diagnosis SET Status_Of_DiagnosisID = @sodId, ServicesID = @servicesId, Note = @note WHERE DiagnosisID = @id');
    if (photoIds && Array.isArray(photoIds) && photoIds.length > 0) {
      for (const pId of photoIds) {
        await pool.request()
          .input('diagnosisId', id)
          .input('photoId', pId)
          .query('UPDATE Photo SET DiagnosisID = @diagnosisId WHERE PhotoID = @photoId');
      }
    }
    getIO()?.emit('dental:changed', { PatientID: null, area: 'diagnosis' });
    return res.status(200).json({ message: 'Diagnosis updated successfully' });
  } catch (error) {
    console.error('Error updating diagnosis:', error);
    return res.status(500).json({ message: 'Error updating diagnosis', error: error.message });
  }
};

const deleteDiagnosis = async (req, res) => {
  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ message: 'DiagnosisID is required' });
  }

  try {
    const pool = await poolPromise;

    await pool.request()
      .input('id', id)
      .query('DELETE FROM Photo WHERE DiagnosisID = @id');

    await pool.request()
      .input('id', id)
      .query('DELETE FROM DiagnosesPatientDiagnosis WHERE DiagnosisID = @id');

    await pool.request()
      .input('id', id)
      .query('DELETE FROM Diagnosis WHERE DiagnosisID = @id');

    getIO()?.emit('dental:changed', { PatientID: null, area: 'diagnosis' });
    return res.status(200).json({ message: 'Diagnosis deleted successfully' });
  } catch (error) {
    console.error('Error deleting diagnosis:', error);
    return res.status(500).json({ message: 'Error deleting diagnosis', error: error.message });
  }
};

// Delete a treatment
const deleteRealWork = async (req, res) => {
  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ message: 'Real_WorkID is required' });
  }

  try {
    const pool = await poolPromise;

    // First delete associated photos if any
    await pool.request()
      .input('id', id)
      .query('DELETE FROM Photo WHERE Real_WorkID = @id');

    // Delete session links if any
    await pool.request()
      .input('id', id)
      .query('DELETE FROM SessionsForRealTret WHERE Real_WorkID = @id');

    // Delete invoice links if any
    await pool.request()
      .input('id', id)
      .query('DELETE FROM Invoice WHERE Real_WorkID = @id');

    await pool.request()
      .input('id', id)
      .query('DELETE FROM Real_Work WHERE Real_WorkID = @id');

    getIO()?.emit('dental:changed', { PatientID: null, area: 'treatment' });
    return res.status(200).json({ message: 'Treatment deleted successfully' });
  } catch (error) {
    console.error('Error deleting treatment:', error);
    return res.status(500).json({ message: 'Error deleting treatment', error: error.message });
  }
};

// Fetch patient billing: { cases, sessionInvoices, standaloneRealWorkInvoices }
const getPatientInvoices = async (req, res) => {
  const { patientId } = req.params;
  if (!patientId) {
    return res.status(400).json({ message: 'PatientID parameter is required' });
  }

  try {
    const pool = await poolPromise;

    // Q1: Cases + their Diagnosis invoice (LEFT JOIN — cases with no invoice still appear)
    const casesRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT
          dp.DiagnosesPatientID, dp.Date AS CaseDate, dp.EndDate,
          dp.Status AS CaseStatus, dp.Note AS CaseNote,
          i.InvoiceID, i.NbrOfInvoice, i.Amount, i.Discount,
          i.Total, i.DueDate, i.Statuss
        FROM DiagnosesPatient dp
        LEFT JOIN Invoice i ON i.DiagnosesPatientID = dp.DiagnosesPatientID
                            AND i.Type = 'Diagnosis'
        WHERE dp.PatientID = @patientId
        ORDER BY dp.Date DESC, dp.DiagnosesPatientID DESC
      `);

    // Q2: All RealWork rows for this patient + their Invoice
    const realWorksRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT
          rw.Real_WorkID, rw.DiagnosesPatientID,
          srv.Name AS ServiceName,
          t.Number AS ToothNumber, s.Number AS SideNumber,
          i.InvoiceID, i.NbrOfInvoice, i.Amount,
          i.Discount, i.Total, i.DueDate, i.Statuss
        FROM Real_Work rw
        LEFT JOIN Invoice  i   ON i.Real_WorkID  = rw.Real_WorkID
        LEFT JOIN Services srv ON srv.ServicesID = rw.ServicesID
        LEFT JOIN Tooth    t   ON t.ToothID      = rw.ToothID
        LEFT JOIN Side     s   ON s.SideID       = rw.SideID
        WHERE rw.PatientID = @patientId
        ORDER BY rw.DiagnosesPatientID, rw.Real_WorkID
      `);

    // Q3: Session invoices only (INNER JOIN — sessions without a Session invoice excluded)
    const sessionsRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT
          ts.TretSessionsId, ts.Date AS SessionDate,
          ts.Price AS SessionPrice, ts.Status AS SessionStatus,
          i.InvoiceID, i.NbrOfInvoice, i.Amount,
          i.Discount, i.Total, i.DueDate, i.Statuss
        FROM TretSessions ts
        JOIN Invoice i ON i.TretSessionsId = ts.TretSessionsId
        WHERE ts.PatientID = @patientId
        ORDER BY ts.Date DESC, ts.TretSessionsId DESC
      `);

    // Q4: All payments for this patient's invoices (all 3 types)
    const paymentsRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT pr.Payment_ReceiptID, pr.Date AS PaymentDate,
               pr.Value AS AmountPaid, pr.TypeOfPayment, pr.InvoiceID,
               pr.InstallmentID
        FROM Payment_Receipt pr
        JOIN Invoice i ON i.InvoiceID = pr.InvoiceID
        WHERE
          (i.Type = 'RealWork'   AND i.Real_WorkID        IN (SELECT Real_WorkID        FROM Real_Work        WHERE PatientID = @patientId))
          OR (i.Type = 'Diagnosis' AND i.DiagnosesPatientID IN (SELECT DiagnosesPatientID FROM DiagnosesPatient WHERE PatientID = @patientId))
          OR (i.Type = 'Session'   AND i.TretSessionsId     IN (SELECT TretSessionsId    FROM TretSessions    WHERE PatientID = @patientId))
        ORDER BY pr.Date DESC
      `);

    // Q5: All installments for this patient's invoices
    const installmentsRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT inst.InstallmentID, inst.InvoiceID, inst.NbrOfPayment,
               inst.CreateOfPayment, inst.Price, inst.Note, inst.Status
        FROM Installment inst
        JOIN Invoice i ON i.InvoiceID = inst.InvoiceID
        WHERE
          (i.Type = 'RealWork'   AND i.Real_WorkID        IN (SELECT Real_WorkID        FROM Real_Work        WHERE PatientID = @patientId))
          OR (i.Type = 'Diagnosis' AND i.DiagnosesPatientID IN (SELECT DiagnosesPatientID FROM DiagnosesPatient WHERE PatientID = @patientId))
          OR (i.Type = 'Session'   AND i.TretSessionsId     IN (SELECT TretSessionsId    FROM TretSessions    WHERE PatientID = @patientId))
        ORDER BY inst.InvoiceID, inst.NbrOfPayment ASC
      `);

    // ── Build installments lookup: invoiceId → installments[] ──
    const installmentsMap = new Map();
    for (const inst of installmentsRes.recordset) {
      const invId = Number(inst.InvoiceID);
      if (!installmentsMap.has(invId)) installmentsMap.set(invId, []);
      installmentsMap.get(invId).push({
        installmentId:   Number(inst.InstallmentID),
        nbrOfPayment:    inst.NbrOfPayment,
        createOfPayment: inst.CreateOfPayment,
        price:           inst.Price,
        note:            inst.Note,
        status:          inst.Status
      });
    }

    // ── Build payments lookup: invoiceId → payments[] ──
    const paymentsMap = new Map();
    for (const pr of paymentsRes.recordset) {
      const invId = Number(pr.InvoiceID);
      if (!paymentsMap.has(invId)) paymentsMap.set(invId, []);
      paymentsMap.get(invId).push({
        paymentReceiptId: Number(pr.Payment_ReceiptID),
        paymentDate:      pr.PaymentDate,
        amountPaid:       pr.AmountPaid,
        typeOfPayment:    pr.TypeOfPayment,
        installmentId:    pr.InstallmentID != null ? Number(pr.InstallmentID) : null
      });
    }

    // ── Build case map from Q1 ──
    const caseMap = new Map();
    for (const row of casesRes.recordset) {
      const dpId = Number(row.DiagnosesPatientID);
      if (!caseMap.has(dpId)) {
        const invId = row.InvoiceID != null ? Number(row.InvoiceID) : null;
        caseMap.set(dpId, {
          diagnosesPatientId: dpId,
          caseDate:           row.CaseDate,
          endDate:            row.EndDate,
          caseStatus:         row.CaseStatus,
          caseNote:           row.CaseNote,
          diagnosisInvoice:   invId != null ? {
            invoiceId:    invId,
            nbrOfInvoice: row.NbrOfInvoice,
            amount:       row.Amount,
            discount:     row.Discount,
            total:        row.Total,
            dueDate:      row.DueDate,
            statuss:      row.Statuss,
            payments:     paymentsMap.get(invId) || [],
            installments: installmentsMap.get(invId) || []
          } : null,
          realWorkInvoices: []
        });
      }
    }

    // ── Distribute RealWork rows from Q2 into cases or standalone ──
    const standaloneRealWorkInvoices = [];
    for (const row of realWorksRes.recordset) {
      const invId = row.InvoiceID != null ? Number(row.InvoiceID) : null;
      const entry = {
        realWorkId:   Number(row.Real_WorkID),
        serviceName:  row.ServiceName,
        toothNumber:  row.ToothNumber,
        sideNumber:   row.SideNumber,
        invoiceId:    invId,
        nbrOfInvoice: row.NbrOfInvoice,
        amount:       row.Amount,
        discount:     row.Discount,
        total:        row.Total,
        dueDate:      row.DueDate,
        statuss:      row.Statuss,
        payments:     invId != null ? (paymentsMap.get(invId) || []) : [],
        installments: invId != null ? (installmentsMap.get(invId) || []) : []
      };
      const dpId = row.DiagnosesPatientID != null ? Number(row.DiagnosesPatientID) : null;
      if (dpId != null && caseMap.has(dpId)) {
        caseMap.get(dpId).realWorkInvoices.push(entry);
      } else {
        standaloneRealWorkInvoices.push(entry);
      }
    }

    // ── Build session invoices from Q3 ──
    const sessionInvoices = sessionsRes.recordset.map(row => {
      const invId = Number(row.InvoiceID);
      return {
        tretSessionsId: Number(row.TretSessionsId),
        sessionDate:    row.SessionDate,
        sessionPrice:   row.SessionPrice,
        sessionStatus:  row.SessionStatus,
        invoiceId:      invId,
        nbrOfInvoice:   row.NbrOfInvoice,
        amount:         row.Amount,
        discount:       row.Discount,
        total:          row.Total,
        dueDate:        row.DueDate,
        statuss:        row.Statuss,
        payments:       paymentsMap.get(invId) || [],
        installments:   installmentsMap.get(invId) || []
      };
    });

    return res.status(200).json({
      cases:                     Array.from(caseMap.values()),
      sessionInvoices,
      standaloneRealWorkInvoices
    });

  } catch (error) {
    console.error('Error fetching patient invoices:', error);
    return res.status(500).json({ message: 'Error fetching patient invoices', error: error.message });
  }
};

// Add payment receipt for an invoice
const addInvoicePayment = async (req, res) => {
  const { invoiceId } = req.params;
  const { Value, TypeOfPayment, Date: inputDate } = req.body;

  if (!invoiceId || !Value) {
    return res.status(400).json({ message: 'InvoiceID and Value are required' });
  }

  try {
    const pool = await poolPromise;
    const paymentDate = inputDate || new Date().toISOString().split('T')[0];
    const typeOfPayment = TypeOfPayment || 'Cash';

    const insertRes = await pool.request()
      .input('invoiceId', invoiceId)
      .input('value', Value)
      .input('type', typeOfPayment)
      .input('date', paymentDate)
      .query(`
        INSERT INTO Payment_Receipt (Date, Value, TypeOfPayment, InvoiceID)
        OUTPUT INSERTED.Payment_ReceiptID
        VALUES (@date, @value, @type, @invoiceId)
      `);

    getIO()?.emit('dental:changed', { PatientID: null, area: 'payment' });
    return res.status(201).json({
      message: 'Payment receipt recorded successfully',
      Payment_ReceiptID: insertRes.recordset[0].Payment_ReceiptID
    });

  } catch (error) {
    console.error('Error adding invoice payment:', error);
    return res.status(500).json({ message: 'Error adding invoice payment', error: error.message });
  }
};

// Upload a patient medical/clinical photo
const uploadPatientPhoto = async (req, res) => {
  const { patientId } = req.params;
  const { type, name, diagnosisId, realWorkId } = req.body;

  if (!req.file) {
    return res.status(400).json({ message: 'No image file uploaded' });
  }

  try {
    const pool = await poolPromise;
    const photoPath = '/uploads/patients/' + req.file.filename;
    const photoName = name || req.file.originalname;
    const photoType = type || 'General';

    const diagId = diagnosisId ? Number(diagnosisId) : null;
    const rwId = realWorkId ? Number(realWorkId) : null;

    const insertRes = await pool.request()
      .input('path', photoPath)
      .input('name', photoName)
      .input('diagnosisId', diagId)
      .input('realWorkId', rwId)
      .query(`
        INSERT INTO Photo (Path, Name, DiagnosisID, Real_WorkID)
        OUTPUT INSERTED.PhotoID
        VALUES (@path, @name, @diagnosisId, @realWorkId)
      `);

    getIO()?.emit('dental:changed', { PatientID: Number(patientId), area: 'photo' });
    return res.status(201).json({
      message: 'Patient photo uploaded successfully',
      PhotoID: insertRes.recordset[0].PhotoID,
      Path: photoPath
    });

  } catch (error) {
    console.error('Error uploading patient photo:', error);
    return res.status(500).json({ message: 'Error uploading patient photo', error: error.message });
  }
};

// Delete patient photo
const deletePatientPhoto = async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: 'PhotoID is required' });
  }

  try {
    const pool = await poolPromise;

    // 1. Get file path to delete from disk
    const photoRes = await pool.request()
      .input('id', id)
      .query('SELECT Path FROM Photo WHERE PhotoID = @id');

    if (photoRes.recordset.length === 0) {
      return res.status(404).json({ message: 'Photo not found in database' });
    }

    const photoPath = photoRes.recordset[0].Path;
    const absolutePath = path.join(__dirname, '../..', photoPath);

    // 2. Delete file if it exists on disk
    if (fs.existsSync(absolutePath)) {
      try {
        fs.unlinkSync(absolutePath);
      } catch (err) {
        console.warn('Failed to delete physical photo file:', absolutePath, err.message);
      }
    }

    // 3. Delete from DB
    await pool.request()
      .input('id', id)
      .query('DELETE FROM Photo WHERE PhotoID = @id');

    getIO()?.emit('dental:changed', { PatientID: null, area: 'photo' });
    return res.status(200).json({ message: 'Patient photo deleted successfully' });

  } catch (error) {
    console.error('Error deleting patient photo:', error);
    return res.status(500).json({ message: 'Error deleting patient photo', error: error.message });
  }
};

// ──────────────────────────────────────────────────────────
// Medications lookup controllers
// ──────────────────────────────────────────────────────────

const getMedications = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT MedicationsID, Name FROM Medications ORDER BY Name ASC');
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching medications', error: error.message });
  }
};

const createMedication = async (req, res) => {
  const { Name } = req.body;
  if (!Name || !Name.trim()) return res.status(400).json({ message: 'Name is required' });
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('name', Name.trim())
      .query(`
        IF NOT EXISTS (SELECT 1 FROM Medications WHERE Name = @name)
          INSERT INTO Medications (Name) OUTPUT INSERTED.MedicationsID, INSERTED.Name VALUES (@name)
        ELSE
          SELECT MedicationsID, Name FROM Medications WHERE Name = @name
      `);
    res.status(201).json(result.recordset[0]);
  } catch (error) {
    res.status(500).json({ message: 'Error creating medication', error: error.message });
  }
};

// ──────────────────────────────────────────────────────────
// Pace_Of_Photo (lab/imaging places) controllers
// ──────────────────────────────────────────────────────────

const getPaceOfPhotoPlaces = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM Pace_Of_Photo ORDER BY Name ASC');
    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching Pace_Of_Photo places:', error);
    res.status(500).json({ message: 'Error fetching places', error: error.message });
  }
};

// Create a new Pace_Of_Photo place
const createPaceOfPhotoPlace = async (req, res) => {
  const { Name, Location, PhoneNumber } = req.body;
  if (!Name || !Name.trim()) {
    return res.status(400).json({ message: 'Place Name is required' });
  }
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('name', Name.trim())
      .input('location', Location || '')
      .input('phone', PhoneNumber || '')
      .query(`
        INSERT INTO Pace_Of_Photo (Name, Location, PhoneNumber)
        OUTPUT INSERTED.Pace_Of_PhotoID, INSERTED.Name, INSERTED.Location, INSERTED.PhoneNumber
        VALUES (@name, @location, @phone)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (error) {
    console.error('Error creating place:', error);
    res.status(500).json({ message: 'Error creating place', error: error.message });
  }
};

// ──────────────────────────────────────────────────────────
// Lab Request Prescription (Type = 'LabRequest') controllers
// ──────────────────────────────────────────────────────────

// Create a new lab/image request prescription
const createLabRequest = async (req, res) => {
  const { patientId } = req.params;
  const { requests, note } = req.body; // requests is an array of { photoOfPresecreptionId, paceOfPhotoId }
  if (!patientId) {
    return res.status(400).json({ message: 'PatientID is required' });
  }
  try {
    const pool = await poolPromise;
    const transaction = pool.transaction();
    await transaction.begin();
    try {
      const createdAt = new Date().toISOString();

      // Insert Prescription with Type = 'LabRequest'
      // Note is a normal text note (representing global instructions)
      const presRes = await transaction.request()
        .input('note', note || '')
        .input('createdAt', createdAt)
        .input('type', 'LabRequest')
        .input('patientId', patientId)
        .query(`
          INSERT INTO Prescription (Note, CreatedAt, Type, PatientID)
          OUTPUT INSERTED.PrescriptionID
          VALUES (@note, @createdAt, @type, @patientId)
        `);
      const prescriptionId = presRes.recordset[0].PrescriptionID;

      // Link requests via Prescription_Photo_Place
      if (Array.isArray(requests) && requests.length > 0) {
        for (const reqItem of requests) {
          // reqItem must have photoOfPresecreptionId and paceOfPhotoId
          await transaction.request()
            .input('presId', prescriptionId)
            .input('photoTypeId', reqItem.photoOfPresecreptionId)
            .input('paceId', reqItem.paceOfPhotoId)
            .query(`
              INSERT INTO Prescription_Photo_Place (PrescriptionID, PhotoOfPresecreptionID, Pace_Of_PhotoID)
              VALUES (@presId, @photoTypeId, @paceId)
            `);
        }
      }

      await transaction.commit();
      getIO()?.emit('dental:changed', { PatientID: Number(patientId), area: 'lab' });
      res.status(201).json({ message: 'Lab request created successfully', PrescriptionID: prescriptionId });
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  } catch (error) {
    console.error('Error creating lab request:', error);
    res.status(500).json({ message: 'Error creating lab request', error: error.message });
  }
};

// PhotoOfPresecreption (lab/imaging request types) controllers
// ──────────────────────────────────────────────────────────

const getPhotoTypes = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .query('SELECT id AS PhotoOfPresecreptionID, [type] AS Name FROM PhotoOfPresecreption ORDER BY [type] ASC');
    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching photo types:', error);
    res.status(500).json({ message: 'Error fetching photo types', error: error.message });
  }
};

const createPhotoType = async (req, res) => {
  const { type } = req.body;
  if (!type || !type.trim()) {
    return res.status(400).json({ message: 'Photo type is required' });
  }
  try {
    const pool = await poolPromise;
    const val = type.trim();

    const existRes = await pool.request()
      .input('val', val)
      .query('SELECT id AS PhotoOfPresecreptionID, [type] AS Name FROM PhotoOfPresecreption WHERE [type] = @val');

    if (existRes.recordset.length > 0) {
      return res.status(201).json(existRes.recordset[0]);
    }

    const nextIdRes = await pool.request()
      .query('SELECT ISNULL(MAX(id), 0) + 1 AS nextId FROM PhotoOfPresecreption');
    const nextId = nextIdRes.recordset[0].nextId;

    const insRes = await pool.request()
      .input('nextId', nextId)
      .input('val', val)
      .query('INSERT INTO PhotoOfPresecreption (id, [type]) OUTPUT INSERTED.id AS PhotoOfPresecreptionID, INSERTED.[type] AS Name VALUES (@nextId, @val)');

    res.status(201).json(insRes.recordset[0]);
  } catch (error) {
    console.error('Error creating photo type:', error);
    res.status(500).json({ message: 'Error creating photo type', error: error.message });
  }
};

const deleteMedication = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request().input('id', id).query('DELETE FROM Medications WHERE MedicationsID = @id');
    res.json({ message: 'Medication deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting medication', error: error.message });
  }
};

const deletePhotoType = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request().input('id', id).query('DELETE FROM PhotoOfPresecreption WHERE id = @id');
    res.json({ message: 'Photo type deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting photo type', error: error.message });
  }
};

const deletePaceOfPhoto = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request().input('id', id).query('DELETE FROM Pace_Of_Photo WHERE Pace_Of_PhotoID = @id');
    res.json({ message: 'Place deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting place', error: error.message });
  }
};

const deletePrescription = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request().input('id', id).query('DELETE FROM Prescription_Photo_Place WHERE PrescriptionID = @id');
    await pool.request().input('id', id).query('DELETE FROM Prescription_Medication_Detail WHERE PrescriptionID = @id');
    await pool.request().input('id', id).query('DELETE FROM Prescription WHERE PrescriptionID = @id');
    getIO()?.emit('dental:changed', { PatientID: null, area: 'prescription' });
    res.json({ message: 'Prescription deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting prescription', error: error.message });
  }
};

// Invoice Installments - Fetch
const getInvoiceInstallments = async (req, res) => {
  const { invoiceId } = req.params;
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('invoiceId', invoiceId)
      .query('SELECT * FROM Installment WHERE InvoiceID = @invoiceId ORDER BY NbrOfPayment ASC');
    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching invoice installments:', error);
    res.status(500).json({ message: 'Error fetching invoice installments', error: error.message });
  }
};

// Invoice Installments - Create/Split
const createInvoiceInstallments = async (req, res) => {
  const { invoiceId } = req.params;
  const { installments } = req.body; // Array of { NbrOfPayment, CreateOfPayment, Price, Note }
  if (!invoiceId || !Array.isArray(installments)) {
    return res.status(400).json({ message: 'InvoiceID and installments array are required' });
  }
  try {
    const pool = await poolPromise;
    const transaction = pool.transaction();
    await transaction.begin();
    try {
      // Delete existing unpaid installments
      await transaction.request()
        .input('invoiceId', invoiceId)
        .query("DELETE FROM Installment WHERE InvoiceID = @invoiceId AND (Status IS NULL OR Status != 'Paid')");

      for (const inst of installments) {
        await transaction.request()
          .input('nbr', inst.NbrOfPayment)
          .input('dueDate', inst.CreateOfPayment)
          .input('price', inst.Price)
          .input('note', inst.Note || '')
          .input('invoiceId', invoiceId)
          .query(`
            INSERT INTO Installment (NbrOfPayment, CreateOfPayment, Price, Note, Status, TypeOfPayment, InvoiceID)
            VALUES (@nbr, @dueDate, @price, @note, 'Unpaid', NULL, @invoiceId)
          `);
      }

      await transaction.commit();
      getIO()?.emit('dental:changed', { PatientID: null, area: 'invoice' });
      res.status(201).json({ message: 'Installments created successfully' });
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  } catch (error) {
    console.error('Error creating invoice installments:', error);
    res.status(500).json({ message: 'Error creating invoice installments', error: error.message });
  }
};

// Invoice Installments - Pay
const payInstallment = async (req, res) => {
  const { installmentId } = req.params;
  const { TypeOfPayment, Date: inputDate } = req.body;
  const paymentDate = inputDate || new Date().toISOString().split('T')[0];
  const typeOfPayment = TypeOfPayment || 'Cash';

  try {
    const pool = await poolPromise;
    
    // Get installment details
    const instRes = await pool.request()
      .input('id', installmentId)
      .query('SELECT * FROM Installment WHERE InstallmentID = @id');
    if (instRes.recordset.length === 0) {
      return res.status(404).json({ message: 'Installment not found' });
    }
    const installment = instRes.recordset[0];

    if (installment.Status === 'Paid') {
      return res.status(400).json({ message: 'Installment has already been paid' });
    }

    const transaction = pool.transaction();
    await transaction.begin();
    try {
      // 1. Update installment status
      await transaction.request()
        .input('id', installmentId)
        .input('type', typeOfPayment)
        .query("UPDATE Installment SET Status = 'Paid', TypeOfPayment = @type WHERE InstallmentID = @id");

      // 2. Insert receipt
      await transaction.request()
        .input('date', paymentDate)
        .input('value', installment.Price)
        .input('type', typeOfPayment)
        .input('invoiceId', installment.InvoiceID)
        .input('installmentId', installmentId)
        .query(`
          INSERT INTO Payment_Receipt (Date, Value, TypeOfPayment, InvoiceID, InstallmentID)
          VALUES (@date, @value, @type, @invoiceId, @installmentId)
        `);

      await transaction.commit();
      getIO()?.emit('dental:changed', { PatientID: null, area: 'payment' });
      res.json({ message: 'Installment paid successfully' });
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  } catch (error) {
    console.error('Error paying installment:', error);
    res.status(500).json({ message: 'Error paying installment', error: error.message });
  }
};

// Visits - Update status of treatment (Planned -> Completed), optionally update Note
const updateTreatmentStatus = async (req, res) => {
  const { realWorkId } = req.params;
  const { StatusID, Note, ServicesID, Discount } = req.body;
  if (!realWorkId || !StatusID) {
    return res.status(400).json({ message: 'Real_WorkID and StatusID are required' });
  }
  try {
    const pool = await poolPromise;
    const endAt = StatusID == 3 ? new Date().toISOString() : null;
    const request = pool.request()
      .input('id', realWorkId)
      .input('statusId', StatusID)
      .input('endAt', endAt);
    let query = 'UPDATE Real_Work SET StatusID = @statusId, EndAt = @endAt';
    if (Note !== undefined) {
      request.input('note', Note);
      query += ', Note = @note';
    }
    if (ServicesID !== undefined) {
      request.input('servicesId', ServicesID);
      query += ', ServicesID = @servicesId';
    }
    query += ' WHERE Real_WorkID = @id';
    await request.query(query);
    const newWorkStatus = Number(StatusID) === 3 ? 'Completed'
                        : Number(StatusID) === 4 ? 'Missing'
                        : 'Pending';
    await pool.request()
      .input('id', realWorkId)
      .input('workStatus', newWorkStatus)
      .query("UPDATE Invoice SET WorkStatus = @workStatus WHERE Real_WorkID = @id AND Type = 'RealWork'");
    if (Number(StatusID) === 3) {
      const labRow = await pool.request()
        .input('id', realWorkId)
        .query('SELECT SendAt, ReceivedAt FROM Sending_To_Lab WHERE Real_WorkID = @id');
      if (labRow.recordset.length > 0) {
        const row = labRow.recordset[0];
        if (!row.SendAt || !row.ReceivedAt) {
          return res.status(400).json({
            message: 'Send date and received date are required before marking a lab request as completed.',
            messageFr: 'La date d\'envoi et la date de réception sont obligatoires avant de marquer une demande de laboratoire comme terminée.'
          });
        }
        await pool.request()
          .input('id', realWorkId)
          .query("UPDATE Sending_To_Lab SET Status = 'Completed' WHERE Real_WorkID = @id");
      }
    }
    if (Discount !== undefined) {
      const discountVal = Number(Discount) >= 0 ? Number(Discount) : 0;
      await pool.request()
        .input('id', realWorkId)
        .input('discount', discountVal)
        .query('UPDATE Invoice SET Discount = @discount, Total = Amount - @discount WHERE Real_WorkID = @id');
    }
    getIO()?.emit('dental:changed', { PatientID: null, area: 'treatment' });
    res.json({ message: 'Treatment status updated successfully' });
  } catch (error) {
    console.error('Error updating treatment status:', error);
    res.status(500).json({ message: 'Error updating treatment status', error: error.message });
  }
};

// Prescription Helpers
const getOrCreateMedication = async (transaction, name) => {
  const res = await transaction.request()
    .input('name', name.trim())
    .query(`
      IF NOT EXISTS (SELECT 1 FROM Medications WHERE Name = @name)
      BEGIN
        INSERT INTO Medications (Name) OUTPUT INSERTED.MedicationsID AS ID VALUES (@name)
      END
      ELSE
      BEGIN
        SELECT MedicationsID AS ID FROM Medications WHERE Name = @name
      END
    `);
  return res.recordset[0].ID;
};

const getOrCreateUsage = async (transaction, name, nbrOfCapsules) => {
  const res = await transaction.request()
    .input('name', name.trim())
    .input('capsules', nbrOfCapsules || 0)
    .query(`
      IF NOT EXISTS (SELECT 1 FROM Usage WHERE Name = @name)
      BEGIN
        INSERT INTO Usage (Name, NbrOfCapsules) OUTPUT INSERTED.UsageID AS ID VALUES (@name, @capsules)
      END
      ELSE
      BEGIN
        SELECT UsageID AS ID FROM Usage WHERE Name = @name
      END
    `);
  return res.recordset[0].ID;
};

const getOrCreateDelay = async (transaction, days) => {
  const res = await transaction.request()
    .input('days', days || 1)
    .query(`
      IF NOT EXISTS (SELECT 1 FROM Delay WHERE NbrOfDays = @days)
      BEGIN
        INSERT INTO Delay (NbrOfDays) OUTPUT INSERTED.DelayID AS ID VALUES (@days)
      END
      ELSE
      BEGIN
        SELECT DelayID AS ID FROM Delay WHERE NbrOfDays = @days
      END
    `);
  return res.recordset[0].ID;
};

const ensurePaceOfPhoto = async (transaction) => {
  const res = await transaction.request().query('SELECT TOP 1 Pace_Of_PhotoID FROM Pace_Of_Photo');
  if (res.recordset.length > 0) {
    return res.recordset[0].Pace_Of_PhotoID;
  }
  const insertRes = await transaction.request().query(`
    INSERT INTO Pace_Of_Photo (Name, Location, PhoneNumber)
    OUTPUT INSERTED.Pace_Of_PhotoID
    VALUES ('Default Clinic Pace', 'Main Branch', '555-0199')
  `);
  return insertRes.recordset[0].Pace_Of_PhotoID;
};

// Prescription - Get list for patient
const getPatientPrescriptions = async (req, res) => {
  const { patientId } = req.params;
  try {
    const pool = await poolPromise;

    const mainRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT
          pr.PrescriptionID,
          ISNULL(pr.Note, '') AS PrescriptionNote,
          pr.CreatedAt,
          ISNULL(pr.Type, 'Standard') AS PrescriptionType,
          pmd.Prescription_Medication_DetailID,
          ISNULL(pmd.Note, '') AS MedicationNote,
          m.MedicationsID,
          m.Name AS MedicationName,
          ISNULL(pmd.NumberOfCapsuleInDay, 1) AS NumberOfCapsuleInDay,
          ISNULL(pmd.NumberOfDay, 1) AS NumberOfDay
        FROM Prescription pr
        LEFT JOIN Prescription_Medication_Detail pmd ON pr.PrescriptionID = pmd.PrescriptionID
        LEFT JOIN Medications m ON pmd.MedicationsID = m.MedicationsID
        WHERE pr.PatientID = @patientId
        ORDER BY pr.CreatedAt DESC, pr.PrescriptionID DESC
      `);

    const labRequestsRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT
          ppp.PrescriptionID,
          ppp.PhotoOfPresecreptionID,
          ppp.PhotoUploaded,
          ppp.WhenUploadedPhoto,
          pop.Pace_Of_PhotoID,
          pop.Name AS PlaceName,
          pop.Location AS PlaceLocation,
          pop.PhoneNumber AS PlacePhone,
          pt.[type] AS RequestTypeName
        FROM Prescription_Photo_Place ppp
        LEFT JOIN PhotoOfPresecreption pt ON ppp.PhotoOfPresecreptionID = pt.id
        LEFT JOIN Pace_Of_Photo pop ON ppp.Pace_Of_PhotoID = pop.Pace_Of_PhotoID
        WHERE ppp.PrescriptionID IN (SELECT PrescriptionID FROM Prescription WHERE PatientID = @patientId)
      `);

    // Group details by PrescriptionID
    const prescriptionsMap = {};
    mainRes.recordset.forEach(row => {
      if (!prescriptionsMap[row.PrescriptionID]) {
        prescriptionsMap[row.PrescriptionID] = {
          PrescriptionID: row.PrescriptionID,
          Note: row.PrescriptionNote,
          CreatedAt: row.CreatedAt,
          Type: row.PrescriptionType,
          medications: [],
          labRequests: []
        };
      }
      if (row.Prescription_Medication_DetailID) {
        prescriptionsMap[row.PrescriptionID].medications.push({
          DetailID: row.Prescription_Medication_DetailID,
          MedicationID: row.MedicationsID,
          Name: row.MedicationName,
          NumberOfCapsuleInDay: row.NumberOfCapsuleInDay,
          NumberOfDay: row.NumberOfDay,
          NbrOfCapsules: row.NumberOfCapsuleInDay,
          NbrOfDays: row.NumberOfDay,
          UsageName: `${row.NumberOfCapsuleInDay} capsule(s) per day`,
          Note: row.MedicationNote
        });
      }
    });

    labRequestsRes.recordset.forEach(row => {
      if (prescriptionsMap[row.PrescriptionID]) {
        prescriptionsMap[row.PrescriptionID].labRequests.push({
          PhotoOfPresecreptionID: row.PhotoOfPresecreptionID,
          RequestTypeName: row.RequestTypeName,
          Pace_Of_PhotoID: row.Pace_Of_PhotoID,
          PlaceName: row.PlaceName,
          PlaceLocation: row.PlaceLocation,
          PlacePhone: row.PlacePhone,
          PhotoUploaded: row.PhotoUploaded || null,
          WhenUploadedPhoto: row.WhenUploadedPhoto || null
        });

        // Also attach a root fallback 'place' if not already populated, for legacy client compatibility
        if (!prescriptionsMap[row.PrescriptionID].place && row.PlaceName) {
          prescriptionsMap[row.PrescriptionID].place = {
            Name: row.PlaceName,
            Location: row.PlaceLocation,
            PhoneNumber: row.PlacePhone
          };
        }
      }
    });

    res.json(Object.values(prescriptionsMap));
  } catch (error) {
    console.error('Error fetching prescriptions:', error);
    res.status(500).json({ message: 'Error fetching prescriptions', error: error.message });
  }
};


// Prescription - Create
const createPrescription = async (req, res) => {
  const { patientId } = req.params;
  const { Note, Type, medications } = req.body;
  if (!patientId) {
    return res.status(400).json({ message: 'PatientID is required' });
  }
  try {
    const pool = await poolPromise;
    const transaction = pool.transaction();
    await transaction.begin();
    try {
      // 1. Insert into Prescription
      const createdAt = new Date().toISOString();
      const presRes = await transaction.request()
        .input('note', Note || '')
        .input('createdAt', createdAt)
        .input('type', Type || 'Standard')
        .input('patientId', patientId)
        .query(`
          INSERT INTO Prescription (Note, CreatedAt, Type, PatientID)
          OUTPUT INSERTED.PrescriptionID
          VALUES (@note, @createdAt, @type, @patientId)
        `);
      const prescriptionId = presRes.recordset[0].PrescriptionID;

      // 2. Loop & Insert medications details
      if (Array.isArray(medications)) {
        for (const m of medications) {
          const medicationsId = await getOrCreateMedication(transaction, m.Name);

          await transaction.request()
            .input('presId', prescriptionId)
            .input('medId', medicationsId)
            .input('numberOfCapsuleInDay', m.NumberOfCapsuleInDay !== undefined ? m.NumberOfCapsuleInDay : (m.NbrOfCapsules !== undefined ? m.NbrOfCapsules : 0))
            .input('numberOfDay', m.NumberOfDay !== undefined ? m.NumberOfDay : (m.NbrOfDays !== undefined ? m.NbrOfDays : 1))
            .input('note', m.Note || '')
            .query(`
              INSERT INTO Prescription_Medication_Detail (PrescriptionID, MedicationsID, NumberOfCapsuleInDay, NumberOfDay, Note)
              VALUES (@presId, @medId, @numberOfCapsuleInDay, @numberOfDay, @note)
            `);
        }
      }

      await transaction.commit();
      getIO()?.emit('dental:changed', { PatientID: Number(patientId), area: 'prescription' });
      res.status(201).json({ message: 'Prescription created successfully', PrescriptionID: prescriptionId });
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  } catch (error) {
    console.error('Error creating prescription:', error);
    res.status(500).json({ message: 'Error creating prescription', error: error.message });
  }
};

const uploadLabPhoto = async (req, res) => {
  const { prescriptionId, photoOfPresecreptionId } = req.params;
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const pool = await poolPromise;
    const today = new Date().toISOString().split('T')[0];
    await pool.request()
      .input('fileName', req.file.filename)
      .input('today', today)
      .input('presId', prescriptionId)
      .input('photoTypeId', photoOfPresecreptionId)
      .query(`
        UPDATE Prescription_Photo_Place
        SET PhotoUploaded = @fileName, WhenUploadedPhoto = @today
        WHERE PrescriptionID = @presId AND PhotoOfPresecreptionID = @photoTypeId
      `);
    getIO()?.emit('dental:changed', { PatientID: null, area: 'lab' });
    res.json({ PhotoUploaded: req.file.filename, WhenUploadedPhoto: today });
  } catch (error) {
    res.status(500).json({ message: 'Error uploading lab photo', error: error.message });
  }
};

// ──────────────────────────────────────────────────────────────────────────────
// Treatment Sessions (TretSessions) controllers
// ──────────────────────────────────────────────────────────────────────────────

/**
 * GET /dental/:patientId/tret-sessions
 * Returns all TretSessions for a patient (via SessionsForRealTret → Real_Work).
 * Each session includes the list of linked Real_Work treatments.
 */
const getPatientTretSessions = async (req, res) => {
  const { patientId } = req.params;
  if (!patientId) return res.status(400).json({ message: 'PatientID is required' });

  try {
    const pool = await poolPromise;

    // Get all sessions belonging to this patient (direct lookup via PatientID)
    const sessionsRes = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT
          ts.TretSessionsId,
          ts.Date,
          ts.[Number of Sessions] AS SessionNumber,
          ts.Price,
          ts.Status,
          ts.PatientID
        FROM TretSessions ts
        WHERE ts.PatientID = @patientId
        ORDER BY ts.Date DESC, ts.TretSessionsId DESC
      `);

    // For each session, get linked treatments
    const sessions = sessionsRes.recordset;

    for (const session of sessions) {
      const treatsRes = await pool.request()
        .input('sessionId', session.TretSessionsId)
        .query(`
          SELECT
            rw.Real_WorkID,
            rw.PatientID,
            rw.DiagnosesPatientID,
            COALESCE(sfrt.SnapshotStatusID, rw.StatusID) AS StatusID,
            rw.ServicesID,
            st.Name AS StatusName,
            t.Number AS ToothNumber,
            s.Number AS SideNumber,
            srv.Name AS ServiceName,
            srv.Code AS ServiceCode,
            srv.Price AS ServicePrice,
            rw.Note,
            rw.CreatedAt,
            rw.EndAt,
            i.InvoiceID,
            i.NbrOfInvoice,
            i.Amount   AS InvoiceAmount,
            i.Discount AS InvoiceDiscount,
            i.Total    AS InvoiceTotal
          FROM SessionsForRealTret sfrt
          JOIN Real_Work rw ON rw.Real_WorkID = sfrt.Real_WorkID
          LEFT JOIN Status st ON st.StatusID = COALESCE(sfrt.SnapshotStatusID, rw.StatusID)
          LEFT JOIN Tooth t ON t.ToothID = rw.ToothID
          LEFT JOIN Side s ON s.SideID = rw.SideID
          LEFT JOIN Services srv ON srv.ServicesID = rw.ServicesID
          LEFT JOIN Invoice i ON i.Real_WorkID = rw.Real_WorkID
          WHERE sfrt.TretSessionsId = @sessionId
        `);
      session.treatments = treatsRes.recordset;

      // Fetch diagnoses for this session by date-correlation (one session per patient per day)
      const diagsRes = await pool.request()
        .input('patientId', patientId)
        .input('sessionDate', session.Date)
        .query(`
          SELECT
            d.DiagnosisID,
            d.Note,
            d.CreatedAt,
            t.Number  AS ToothNumber,
            s.Number  AS SideNumber,
            sod.Name  AS DiagnosisName,
            sod.Description AS DiagnosisDescription,
            sod.IconPath    AS DiagnosisIconPath,
            srv.Name  AS ServiceName,
            srv.Price AS ServicePrice
          FROM Diagnosis d
          LEFT JOIN Tooth t ON t.ToothID = d.ToothID
          LEFT JOIN Side  s ON s.SideID  = d.SideID
          LEFT JOIN Status_Of_Diagnosis sod ON sod.Status_Of_DiagnosisID = d.Status_Of_DiagnosisID
          LEFT JOIN Services srv ON srv.ServicesID = d.ServicesID
          WHERE d.PatientID = @patientId
            AND CAST(d.CreatedAt AS DATE) = CAST(@sessionDate AS DATE)
          ORDER BY d.DiagnosisID ASC
        `);
      session.diagnoses = diagsRes.recordset;
    }

    return res.status(200).json(sessions);
  } catch (error) {
    console.error('Error fetching treatment sessions:', error);
    return res.status(500).json({ message: 'Error fetching treatment sessions', error: error.message });
  }
};

/**
 * POST /dental/:patientId/tret-sessions
 * Find-or-create a TretSession for a (DiagnosesPatientID, date) pair.
 * Body: { Date, Price, realWorkIds: [id1, id2, ...], DiagnosesPatientID? }
 * Returns: { TretSessionsId, SessionNumber, isNew: true|false }
 */
const createTretSession = async (req, res) => {
  const { patientId } = req.params;
  const { Date: sessionDate, Price, realWorkIds } = req.body;

  if (!patientId || !sessionDate) {
    return res.status(400).json({ message: 'PatientID and Date are required' });
  }

  try {
    const pool = await poolPromise;
    const priceVal = Price !== undefined && Price !== null ? Number(Price) : 0;

    // ── Find-or-create: one session per patient per day ──
    const existingRes = await pool.request()
      .input('patientId', patientId)
      .input('date', sessionDate)
      .query(`
        SELECT TOP 1 TretSessionsId, [Number of Sessions] AS SessionNumber
        FROM TretSessions
        WHERE PatientID = @patientId
          AND CAST(Date AS DATE) = CAST(@date AS DATE)
      `);

    if (existingRes.recordset.length > 0) {
      const existing = existingRes.recordset[0];
      if (Array.isArray(realWorkIds) && realWorkIds.length > 0) {
        for (const rwId of realWorkIds) {
          await pool.request()
            .input('sessionId', existing.TretSessionsId)
            .input('rwId', rwId)
            .query(`
              IF NOT EXISTS (SELECT 1 FROM SessionsForRealTret WHERE TretSessionsId = @sessionId AND Real_WorkID = @rwId)
                INSERT INTO SessionsForRealTret (TretSessionsId, Real_WorkID, SnapshotStatusID)
                  SELECT @sessionId, @rwId, StatusID FROM Real_Work WHERE Real_WorkID = @rwId
            `);
        }
      }
      getIO()?.emit('dental:changed', { PatientID: Number(patientId), area: 'session' });
      return res.status(200).json({
        message: 'Linked to existing session',
        TretSessionsId: existing.TretSessionsId,
        SessionNumber: existing.SessionNumber,
        isNew: false
      });
    }

    // ── Create new session ──
    const maxIdRes = await pool.request().query(`
      SELECT ISNULL(MAX(TretSessionsId), 0) + 1 AS NextId FROM TretSessions
    `);
    const nextId = maxIdRes.recordset[0].NextId;

    // Session number is per-patient across all their visits
    const sessionNumRes = await pool.request()
      .input('patientId', patientId)
      .query(`SELECT COUNT(*) + 1 AS SessionNumber FROM TretSessions WHERE PatientID = @patientId`);
    const sessionNumber = sessionNumRes.recordset[0].SessionNumber;

    await pool.request()
      .input('id', nextId)
      .input('date', sessionDate)
      .input('sessionNumber', sessionNumber)
      .input('price', priceVal)
      .input('patientId', patientId)
      .query(`
        INSERT INTO TretSessions (TretSessionsId, Date, [Number of Sessions], Price, PatientID)
        VALUES (@id, @date, @sessionNumber, @price, @patientId)
      `);

    // Link treatments
    if (Array.isArray(realWorkIds) && realWorkIds.length > 0) {
      for (const rwId of realWorkIds) {
        await pool.request()
          .input('sessionId', nextId)
          .input('rwId', rwId)
          .query(`
            IF NOT EXISTS (SELECT 1 FROM SessionsForRealTret WHERE TretSessionsId = @sessionId AND Real_WorkID = @rwId)
              INSERT INTO SessionsForRealTret (TretSessionsId, Real_WorkID, SnapshotStatusID)
                SELECT @sessionId, @rwId, StatusID FROM Real_Work WHERE Real_WorkID = @rwId
          `);
      }
    }

    // Upsert Invoice for this session if Price > 0
    if (priceVal > 0) {
      await pool.request()
        .input('sessionId', nextId)
        .input('price', priceVal)
        .query(`
          IF EXISTS (SELECT 1 FROM Invoice WHERE TretSessionsId = @sessionId)
            UPDATE Invoice
              SET Amount = @price, Total = @price - ISNULL(Discount, 0), Type = 'Session', Statuss = 0
              WHERE TretSessionsId = @sessionId
          ELSE
            INSERT INTO Invoice (NbrOfInvoice, Amount, Discount, Total, TretSessionsId, Type, DueDate, Statuss)
            VALUES ('SESS-' + CAST(@sessionId AS NVARCHAR(20)), @price, 0, @price, @sessionId, 'Session', CAST(GETDATE() AS DATE), 0)
        `);
    }

    getIO()?.emit('dental:changed', { PatientID: Number(patientId), area: 'session' });
    return res.status(201).json({
      message: 'Treatment session created successfully',
      TretSessionsId: nextId,
      SessionNumber: sessionNumber,
      isNew: true
    });
  } catch (error) {
    console.error('Error creating treatment session:', error);
    return res.status(500).json({ message: 'Error creating treatment session', error: error.message });
  }
};

/**
 * PUT /dental/tret-sessions/:sessionId
 * Updates a TretSession's date, price, and linked treatments + their statuses.
 * Body: { Date, Price, realWorkIds: [id1, id2, ...], statusUpdates: [{Real_WorkID, StatusID}, ...] }
 */
const updateTretSession = async (req, res) => {
  const { sessionId } = req.params;
  const { Date: sessionDate, Price, realWorkIds, statusUpdates } = req.body;

  try {
    const pool = await poolPromise;

    // Update session fields
    const updates = [];
    const req2 = pool.request().input('sessionId', sessionId);
    if (sessionDate !== undefined) { updates.push('Date = @date'); req2.input('date', sessionDate); }
    if (Price !== undefined) { updates.push('Price = @price'); req2.input('price', Number(Price)); }

    if (updates.length > 0) {
      await req2.query(`UPDATE TretSessions SET ${updates.join(', ')} WHERE TretSessionsId = @sessionId`);
    }

    // Sync Invoice when Price changes
    if (Price !== undefined) {
      const newPrice = Number(Price);
      if (newPrice > 0) {
        await pool.request()
          .input('sessionId', sessionId)
          .input('price', newPrice)
          .query(`
            IF EXISTS (SELECT 1 FROM Invoice WHERE TretSessionsId = @sessionId)
              UPDATE Invoice
                SET Amount = @price, Total = @price - ISNULL(Discount, 0), Type = 'Session', Statuss = 0
                WHERE TretSessionsId = @sessionId
            ELSE
              INSERT INTO Invoice (NbrOfInvoice, Amount, Discount, Total, TretSessionsId, Type, DueDate, Statuss)
              VALUES ('SESS-' + CAST(@sessionId AS NVARCHAR(20)), @price, 0, @price, @sessionId, 'Session', CAST(GETDATE() AS DATE), 0)
          `);
      } else {
        const paidCheck = await pool.request()
          .input('sessionId', sessionId)
          .query(`
            SELECT COUNT(*) AS PaymentCount
            FROM Payment_Receipt pr
            JOIN Invoice i ON i.InvoiceID = pr.InvoiceID
            WHERE i.TretSessionsId = @sessionId
          `);
        if (paidCheck.recordset[0].PaymentCount > 0) {
          return res.status(400).json({ message: 'Session invoice already has payments and cannot be removed' });
        }
        await pool.request()
          .input('sessionId', sessionId)
          .query(`DELETE FROM Invoice WHERE TretSessionsId = @sessionId`);
      }
    }

    // Replace linked treatments
    if (Array.isArray(realWorkIds)) {
      await pool.request()
        .input('sessionId', sessionId)
        .query('DELETE FROM SessionsForRealTret WHERE TretSessionsId = @sessionId');

      for (const rwId of realWorkIds) {
        await pool.request()
          .input('sessionId', sessionId)
          .input('rwId', rwId)
          .query('INSERT INTO SessionsForRealTret (TretSessionsId, Real_WorkID, SnapshotStatusID) SELECT @sessionId, @rwId, StatusID FROM Real_Work WHERE Real_WorkID = @rwId');
      }
    }

    // Apply status updates to individual treatments
    if (Array.isArray(statusUpdates)) {
      for (const upd of statusUpdates) {
        if (upd.Real_WorkID && upd.StatusID) {
          await pool.request()
            .input('statusId', upd.StatusID)
            .input('rwId', upd.Real_WorkID)
            .query('UPDATE Real_Work SET StatusID = @statusId WHERE Real_WorkID = @rwId');
          await pool.request()
            .input('statusId', upd.StatusID)
            .input('sessionId', sessionId)
            .input('rwId', upd.Real_WorkID)
            .query('UPDATE SessionsForRealTret SET SnapshotStatusID = @statusId WHERE TretSessionsId = @sessionId AND Real_WorkID = @rwId');
        }
      }
    }

    getIO()?.emit('dental:changed', { PatientID: null, area: 'session' });
    return res.status(200).json({ message: 'Treatment session updated successfully' });
  } catch (error) {
    console.error('Error updating treatment session:', error);
    return res.status(500).json({ message: 'Error updating treatment session', error: error.message });
  }
};

/**
 * PATCH /dental/tret-sessions/:sessionId/status
 * Updates a TretSession's Status (1 = Active, 0 = Archived).
 * Body: { status: 0 | 1 }
 */
const patchTretSessionStatus = async (req, res) => {
  const { sessionId } = req.params;
  const { status } = req.body;
  if (status === undefined || (status !== 0 && status !== 1)) {
    return res.status(400).json({ message: 'status must be 0 or 1' });
  }
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('status', status)
      .input('sessionId', sessionId)
      .query('UPDATE TretSessions SET Status = @status WHERE TretSessionsId = @sessionId');
    getIO()?.emit('dental:changed', { PatientID: null, area: 'session' });
    return res.status(200).json({ message: 'Session status updated', TretSessionsId: Number(sessionId), Status: status });
  } catch (error) {
    console.error('Error updating session status:', error);
    return res.status(500).json({ message: 'Error updating session status', error: error.message });
  }
};

/**
 * DELETE /dental/tret-sessions/:sessionId
 * Deletes a TretSession and its SessionsForRealTret links.
 */
const deleteTretSession = async (req, res) => {
  const { sessionId } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request().input('sessionId', sessionId)
      .query('DELETE FROM SessionsForRealTret WHERE TretSessionsId = @sessionId');
    await pool.request().input('sessionId', sessionId)
      .query('DELETE FROM TretSessions WHERE TretSessionsId = @sessionId');
    getIO()?.emit('dental:changed', { PatientID: null, area: 'session' });
    return res.status(200).json({ message: 'Session deleted successfully' });
  } catch (error) {
    console.error('Error deleting treatment session:', error);
    return res.status(500).json({ message: 'Error deleting treatment session', error: error.message });
  }
};

// ──────────────────────────────────────────────────────────────────────────────
// Lab (Sending_To_Lab) controllers
// ──────────────────────────────────────────────────────────────────────────────

/** GET /dental/labs - returns all labs */
const getLabs = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM Lab ORDER BY Name ASC');
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching labs', error: error.message });
  }
};

/** POST /dental/labs - create a lab */
const createLab = async (req, res) => {
  const { Name, Location, PhoneNumber } = req.body;
  if (!Name || !Name.trim()) return res.status(400).json({ message: 'Lab Name is required' });
  try {
    const pool = await poolPromise;
    const insertRes = await pool.request()
      .input('name', Name.trim())
      .input('location', Location || '')
      .input('phone', PhoneNumber || '')
      .query('INSERT INTO Lab (Name, Location, PhoneNumber) OUTPUT INSERTED.LabID AS NewId VALUES (@name, @location, @phone)');
    const newId = insertRes.recordset[0].NewId;
    res.status(201).json({ LabID: newId, Name: Name.trim(), Location: Location || '', PhoneNumber: PhoneNumber || '' });
  } catch (error) {
    res.status(500).json({ message: 'Error creating lab', error: error.message });
  }
};

/** GET /dental/materials - returns all material types */
const getMaterials = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM Type_Of_Material ORDER BY Name ASC');
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching materials', error: error.message });
  }
};

/** POST /dental/materials - create a material type */
const createMaterial = async (req, res) => {
  const { Name, Code, Description, Price } = req.body;
  if (!Name || !Name.trim()) return res.status(400).json({ message: 'Material Name is required' });
  try {
    const pool = await poolPromise;
    const insertRes = await pool.request()
      .input('name', Name.trim())
      .input('code', Code || '')
      .input('desc', Description || '')
      .input('price', Price ? Number(Price) : null)
      .query('INSERT INTO Type_Of_Material (Code, Name, Description, Price) OUTPUT INSERTED.Type_Of_MaterialID AS NewId VALUES (@code, @name, @desc, @price)');
    const newId = insertRes.recordset[0].NewId;
    res.status(201).json({ Type_Of_MaterialID: newId, Name: Name.trim() });
  } catch (error) {
    res.status(500).json({ message: 'Error creating material', error: error.message });
  }
};

/**
 * GET /dental/treatments/:realWorkId/lab
 * Returns lab info for a given treatment (Real_Work).
 */
const getTreatmentLab = async (req, res) => {
  const { realWorkId } = req.params;
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('rwId', realWorkId)
      .query(`
        SELECT 
          stl.Sending_To_LabID,
          stl.Real_WorkID,
          stl.SendAt,
          stl.ReceivedAt,
          stl.Status,
          stl.Note,
          l.LabID,
          l.Name AS LabName,
          l.Location AS LabLocation,
          l.PhoneNumber AS LabPhone,
          m.Type_Of_MaterialID,
          m.Name AS MaterialName,
          m.Code AS MaterialCode,
          m.Description AS MaterialDescription,
          m.Price AS MaterialPrice
        FROM Sending_To_Lab stl
        LEFT JOIN Lab l ON l.LabID = stl.LabID
        LEFT JOIN Type_Of_Material m ON m.Type_Of_MaterialID = stl.Type_Of_MaterialID
        WHERE stl.Real_WorkID = @rwId
      `);
    res.json(result.recordset[0] || null);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching lab info', error: error.message });
  }
};

/**
 * POST /dental/treatments/:realWorkId/lab
 * Create or update lab info for a treatment.
 * Body: { LabID, Type_Of_MaterialID, SendAt, ReceivedAt, Status, Note }
 */
const upsertTreatmentLab = async (req, res) => {
  const { realWorkId } = req.params;
  const { LabID, Type_Of_MaterialID, SendAt, ReceivedAt, Status, Note } = req.body;

  if (!LabID || !Type_Of_MaterialID) {
    return res.status(400).json({ message: 'LabID and Type_Of_MaterialID are required' });
  }

  if (Status === 'Completed' && (!SendAt || !ReceivedAt)) {
    return res.status(400).json({
      message: 'Send date and received date are required before marking a lab request as completed.',
      messageFr: 'La date d\'envoi et la date de réception sont obligatoires avant de marquer une demande de laboratoire comme terminée.'
    });
  }

  try {
    const pool = await poolPromise;

    // Check if already exists
    const existing = await pool.request()
      .input('rwId', realWorkId)
      .query('SELECT Sending_To_LabID FROM Sending_To_Lab WHERE Real_WorkID = @rwId');

    if (existing.recordset.length > 0) {
      // Update
      await pool.request()
        .input('rwId', realWorkId)
        .input('labId', LabID)
        .input('materialId', Type_Of_MaterialID)
        .input('sendAt', SendAt || null)
        .input('receivedAt', ReceivedAt || null)
        .input('status', Status || 'Pending')
        .input('note', Note || '')
        .query(`
          UPDATE Sending_To_Lab
          SET LabID = @labId, Type_Of_MaterialID = @materialId,
              SendAt = @sendAt, ReceivedAt = @receivedAt,
              Status = @status, Note = @note
          WHERE Real_WorkID = @rwId
        `);
    } else {
      await pool.request()
        .input('rwId', realWorkId)
        .input('labId', LabID)
        .input('materialId', Type_Of_MaterialID)
        .input('sendAt', SendAt || null)
        .input('receivedAt', ReceivedAt || null)
        .input('status', Status || 'Pending')
        .input('note', Note || '')
        .query(`
          INSERT INTO Sending_To_Lab (Real_WorkID, LabID, Type_Of_MaterialID, SendAt, ReceivedAt, Status, Note)
          OUTPUT INSERTED.Sending_To_LabID
          VALUES (@rwId, @labId, @materialId, @sendAt, @receivedAt, @status, @note)
        `);
    }

    getIO()?.emit('dental:changed', { PatientID: null, area: 'lab' });
    return res.status(200).json({ message: 'Lab info saved successfully' });
  } catch (error) {
    console.error('Error saving lab info:', error);
    return res.status(500).json({ message: 'Error saving lab info', error: error.message });
  }
};

/**
 * DELETE /dental/treatments/:realWorkId/lab
 * Removes lab assignment from a treatment.
 */
const deleteTreatmentLab = async (req, res) => {
  const { realWorkId } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request().input('rwId', realWorkId)
      .query('DELETE FROM Sending_To_Lab WHERE Real_WorkID = @rwId');
    getIO()?.emit('dental:changed', { PatientID: null, area: 'lab' });
    res.json({ message: 'Lab info removed' });
  } catch (error) {
    res.status(500).json({ message: 'Error removing lab info', error: error.message });
  }
};

// Create or update (same-day merge) a DiagnosesPatient record and link diagnosis IDs
const createDiagnosesPatient = async (req, res) => {
  const { patientId } = req.params;
  const { Date: inputDate, Price, Note, diagnosisIds } = req.body;

  if (!patientId || !Array.isArray(diagnosisIds) || diagnosisIds.length === 0) {
    return res.status(400).json({ message: 'PatientID and at least one diagnosisId are required' });
  }

  try {
    const pool = await poolPromise;
    const date = inputDate || new Date().toISOString().split('T')[0];
    const price = Price != null ? Number(Price) : 0;

    // Check if a DiagnosesPatient record already exists for this patient on the same date
    const existingRes = await pool.request()
      .input('patientId', patientId)
      .input('date', date)
      .query(`
        SELECT TOP 1 DiagnosesPatientID
        FROM DiagnosesPatient
        WHERE PatientID = @patientId AND CAST(Date AS DATE) = CAST(@date AS DATE)
      `);

    let diagnosesPatientId;

    if (existingRes.recordset.length > 0) {
      // Same-day record exists — update price/note and merge new diagnoses
      diagnosesPatientId = existingRes.recordset[0].DiagnosesPatientID;
      await pool.request()
        .input('dpId', diagnosesPatientId)
        .input('price', price)
        .input('note', Note || '')
        .query(`
          UPDATE DiagnosesPatient
          SET Price = @price, Note = @note
          WHERE DiagnosesPatientID = @dpId
        `);
    } else {
      // No record for today — insert new one
      const insertRes = await pool.request()
        .input('patientId', patientId)
        .input('date', date)
        .input('price', price)
        .input('note', Note || '')
        .query(`
          INSERT INTO DiagnosesPatient (PatientID, Date, Price, Note, Status)
          OUTPUT INSERTED.DiagnosesPatientID
          VALUES (@patientId, @date, @price, @note, 1)
        `);
      diagnosesPatientId = insertRes.recordset[0].DiagnosesPatientID;
    }

    // Insert only diagnoses not already linked (prevent duplicates)
    for (const diagId of diagnosisIds) {
      await pool.request()
        .input('dpId', diagnosesPatientId)
        .input('diagId', diagId)
        .query(`
          IF NOT EXISTS (
            SELECT 1 FROM DiagnosesPatientDiagnosis
            WHERE DiagnosesPatientID = @dpId AND DiagnosisID = @diagId
          )
          INSERT INTO DiagnosesPatientDiagnosis (DiagnosesPatientID, DiagnosisID)
          VALUES (@dpId, @diagId)
        `);
    }

    // Upsert or remove Diagnosis invoice based on price
    if (price > 0) {
      await pool.request()
        .input('dpId', diagnosesPatientId)
        .input('price', price)
        .query(`
          IF NOT EXISTS (SELECT 1 FROM Invoice WHERE DiagnosesPatientID = @dpId AND Type = 'Diagnosis')
            INSERT INTO Invoice (NbrOfInvoice, Amount, Discount, Total, DiagnosesPatientID, Type, DueDate, Statuss)
            VALUES ('DIAG-' + CAST(@dpId AS NVARCHAR(20)), @price, 0, @price, @dpId, 'Diagnosis', CAST(GETDATE() AS DATE), 0)
        `);
    } else {
      const paidCheck = await pool.request()
        .input('dpId', diagnosesPatientId)
        .query(`
          SELECT COUNT(*) AS PaymentCount
          FROM Payment_Receipt pr
          JOIN Invoice i ON i.InvoiceID = pr.InvoiceID
          WHERE i.DiagnosesPatientID = @dpId AND i.Type = 'Diagnosis'
        `);
      if (paidCheck.recordset[0].PaymentCount > 0) {
        return res.status(400).json({ message: 'Diagnosis invoice already has payments and cannot be removed' });
      }
      await pool.request()
        .input('dpId', diagnosesPatientId)
        .query(`DELETE FROM Invoice WHERE DiagnosesPatientID = @dpId AND Type = 'Diagnosis'`);
    }

    getIO()?.emit('dental:changed', { PatientID: Number(patientId), area: 'diagnosis' });
    return res.status(201).json({
      message: 'DiagnosesPatient saved successfully',
      DiagnosesPatientID: diagnosesPatientId
    });
  } catch (error) {
    console.error('Error creating DiagnosesPatient:', error);
    return res.status(500).json({ message: 'Error creating DiagnosesPatient', error: error.message });
  }
};

// Get all DiagnosesPatient records for a patient with linked diagnoses + photos
const getPatientDiagnosesPatient = async (req, res) => {
  const { patientId } = req.params;
  try {
    const pool = await poolPromise;
    const rows = await pool.request()
      .input('patientId', patientId)
      .query(`
        SELECT
          dp.DiagnosesPatientID, dp.Date, dp.Price, dp.Note, dp.Status, dp.EndDate,
          (SELECT COUNT(DISTINCT ts.TretSessionsId)
           FROM TretSessions ts
           JOIN SessionsForRealTret sfrt ON sfrt.TretSessionsId = ts.TretSessionsId
           JOIN Real_Work rw ON rw.Real_WorkID = sfrt.Real_WorkID
           WHERE rw.DiagnosesPatientID = dp.DiagnosesPatientID) AS SessionCount,
          d.DiagnosisID,
          d.Note AS DiagNote, d.CreatedAt AS DiagCreatedAt,
          t.Number AS ToothNumber,
          s.Number AS SideNumber,
          sod.Name AS DiagnosisName,
          srv.Name AS ServiceName,
          srv.Price AS ServicePrice,
          p.PhotoID, p.Path AS PhotoPath, p.Name AS PhotoName
        FROM DiagnosesPatient dp
        LEFT JOIN DiagnosesPatientDiagnosis dpd ON dp.DiagnosesPatientID = dpd.DiagnosesPatientID
        LEFT JOIN Diagnosis d ON dpd.DiagnosisID = d.DiagnosisID
        LEFT JOIN Tooth t ON d.ToothID = t.ToothID
        LEFT JOIN Side s ON d.SideID = s.SideID
        LEFT JOIN Status_Of_Diagnosis sod ON d.Status_Of_DiagnosisID = sod.Status_Of_DiagnosisID
        LEFT JOIN Services srv ON d.ServicesID = srv.ServicesID
        LEFT JOIN Photo p ON p.DiagnosisID = d.DiagnosisID
        WHERE dp.PatientID = @patientId
        ORDER BY dp.DiagnosesPatientID DESC
      `);

    const map = {};
    for (const row of rows.recordset) {
      const id = row.DiagnosesPatientID;
      if (!map[id]) {
        map[id] = { DiagnosesPatientID: id, Date: row.Date, Price: row.Price, Note: row.Note, Status: row.Status, EndDate: row.EndDate, SessionCount: row.SessionCount, diagnoses: [] };
      }
      if (row.DiagnosisID) {
        let diag = map[id].diagnoses.find(d => d.DiagnosisID === row.DiagnosisID);
        if (!diag) {
          diag = {
            DiagnosisID: row.DiagnosisID,
            ServicePrice: row.ServicePrice,
            Note: row.DiagNote, CreatedAt: row.DiagCreatedAt,
            ToothNumber: row.ToothNumber, SideNumber: row.SideNumber,
            DiagnosisName: row.DiagnosisName, ServiceName: row.ServiceName, photos: []
          };
          map[id].diagnoses.push(diag);
        }
        if (row.PhotoID && !diag.photos.find(ph => ph.PhotoID === row.PhotoID)) {
          diag.photos.push({ PhotoID: row.PhotoID, Path: row.PhotoPath, Name: row.PhotoName });
        }
      }
    }
    return res.json(Object.values(map));
  } catch (error) {
    console.error('Error fetching DiagnosesPatient:', error);
    return res.status(500).json({ message: 'Error fetching DiagnosesPatient', error: error.message });
  }
};

// Update DiagnosesPatient status (1 = active, 0 = restored/archived)
const updateDiagnosesPatientStatus = async (req, res) => {
  const { id } = req.params;
  const { Status } = req.body;
  if (Status === undefined || Status === null) return res.status(400).json({ message: 'Status is required' });
  try {
    const pool = await poolPromise;

    // Guard: never restore a DiagnosesPatient while any linked Real_Work is still Pending (1) or In-Progress (2).
    if (Number(Status) === 0) {
      const pendingCheck = await pool.request()
        .input('id', id)
        .query(`
          SELECT COUNT(*) AS cnt
          FROM Real_Work
          WHERE DiagnosesPatientID = @id AND StatusID IN (1, 2)
        `);
      if (pendingCheck.recordset[0].cnt > 0) {
        return res.status(409).json({
          message: 'Cannot restore: this diagnosis session still has pending or unfinished work.',
          pendingCount: pendingCheck.recordset[0].cnt
        });
      }
    }

    await pool.request()
      .input('id', id)
      .input('status', Number(Status))
      .query(`
        UPDATE DiagnosesPatient
        SET Status = @status,
            EndDate = CASE WHEN @status = 0 THEN CAST(GETDATE() AS DATE) ELSE NULL END
        WHERE DiagnosesPatientID = @id
      `);

    if (Number(Status) === 0) {
      await pool.request()
        .input('id', id)
        .query(`
          UPDATE Invoice
          SET DueDate = CAST(GETDATE() AS DATE)
          WHERE DiagnosesPatientID = @id
            AND Type = 'RealWork'
        `);
    } else {
      await pool.request()
        .input('id', id)
        .query(`
          UPDATE Invoice
          SET DueDate = NULL
          WHERE DiagnosesPatientID = @id
            AND Type = 'RealWork'
        `);
    }

    getIO()?.emit('dental:changed', { PatientID: null, area: 'diagnosis' });
    return res.json({ message: 'Status updated' });
  } catch (error) {
    console.error('Error updating DiagnosesPatient status:', error);
    return res.status(500).json({ message: 'Error updating status', error: error.message });
  }
};

const getAllLabRequests = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT
        stl.Sending_To_LabID,
        stl.Real_WorkID,
        stl.SendAt,
        stl.ReceivedAt,
        stl.Status        AS LabStatus,
        stl.Note          AS LabNote,
        l.Name            AS LabName,
        l.Location        AS LabLocation,
        m.Name            AS MaterialName,
        m.Code            AS MaterialCode,
        rw.PatientID,
        p.FullName        AS PatientName,
        srv.Name          AS ServiceName,
        t.Number          AS ToothNumber,
        s.Number          AS SideNumber
      FROM Sending_To_Lab stl
      JOIN  Real_Work          rw  ON rw.Real_WorkID          = stl.Real_WorkID
      JOIN  Patient            p   ON p.PatientID             = rw.PatientID
      LEFT JOIN Lab            l   ON l.LabID                 = stl.LabID
      LEFT JOIN Type_Of_Material m ON m.Type_Of_MaterialID    = stl.Type_Of_MaterialID
      LEFT JOIN Services       srv ON srv.ServicesID          = rw.ServicesID
      LEFT JOIN Tooth          t   ON t.ToothID               = rw.ToothID
      LEFT JOIN Side           s   ON s.SideID                = rw.SideID
      WHERE stl.Status != 'Completed'
      ORDER BY stl.SendAt DESC, stl.Sending_To_LabID DESC
    `);
    return res.json(result.recordset);
  } catch (err) {
    console.error('getAllLabRequests error:', err);
    return res.status(500).json({ message: 'Failed to fetch lab requests', error: err.message });
  }
};

module.exports = {
  getPatientDentalRecords,
  addDiagnosis,
  updateDiagnosis,
  addRealWork,
  patchDiagnosisService,
  deleteDiagnosis,
  deleteRealWork,
  getPatientInvoices,
  addInvoicePayment,
  uploadPatientPhoto,
  deletePatientPhoto,
  getInvoiceInstallments,
  createInvoiceInstallments,
  payInstallment,
  updateTreatmentStatus,
  getPatientPrescriptions,
  createPrescription,
  getMedications,
  createMedication,
  getPaceOfPhotoPlaces,
  createPaceOfPhotoPlace,
  createLabRequest,
  getPhotoTypes,
  createPhotoType,
  deletePhotoType,
  deletePaceOfPhoto,
  deletePrescription,
  deleteMedication,
  uploadLabPhoto,
  // Sessions
  getPatientTretSessions,
  createTretSession,
  updateTretSession,
  patchTretSessionStatus,
  deleteTretSession,
  // Labs & Materials
  getLabs,
  createLab,
  getMaterials,
  createMaterial,
  getTreatmentLab,
  upsertTreatmentLab,
  deleteTreatmentLab,
  // DiagnosesPatient
  createDiagnosesPatient,
  getPatientDiagnosesPatient,
  updateDiagnosesPatientStatus,
  // Dashboard
  getAllLabRequests,
};

