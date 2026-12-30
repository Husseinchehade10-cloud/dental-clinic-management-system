const { sql, poolPromise } = require('../config/db');

const MEDICAL_CATEGORIES = {
  allergies: { dictTable: 'Allergy', junctionTable: 'Patient_Allergy', idCol: 'AllergyID' },
  chronic: { dictTable: 'Chronic_Conditions', junctionTable: 'Patient_Chronic_Conditions', idCol: 'Chronic_ConditionsID' },
  medications: { dictTable: 'Medications', junctionTable: 'Patient_Medications', idCol: 'MedicationsID' },
  infectious: { dictTable: 'Infectious_Disease', junctionTable: 'Patient_Infectious_Disease', idCol: 'Infectious_DiseaseID' },
  surgical: { dictTable: 'Surgery', junctionTable: 'Patient_Surgery', idCol: 'SurgeryID' },
  lifestyle: { dictTable: 'Lifestyle_Factor', junctionTable: 'Patient_Lifestyle_Factor', idCol: 'Lifestyle_FactorID' }
};

const getDictionary = async (req, res) => {
  const { category } = req.params;
  const config = MEDICAL_CATEGORIES[category];
  if (!config) return res.status(400).json({ error: 'Invalid category' });

  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`SELECT ${config.idCol} AS ID, Name FROM ${config.dictTable} WHERE Name IS NOT NULL ORDER BY Name ASC`);
    res.json(result.recordset);
  } catch (err) {
    console.error(`Error fetching dictionary for ${category}:`, err);
    res.status(500).json({ error: 'Server error' });
  }
};

const getPatientMedical = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    const data = {};
    for (const [key, config] of Object.entries(MEDICAL_CATEGORIES)) {
      const result = await pool.request()
        .input('pid', id)
        .query(`SELECT d.${config.idCol} AS ID, d.Name FROM ${config.dictTable} d INNER JOIN ${config.junctionTable} j ON d.${config.idCol} = j.${config.idCol} WHERE j.PatientID = @pid`);
      data[key] = result.recordset;
    }
    res.json(data);
  } catch (err) {
    console.error('Error fetching patient medical data:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

const updatePatientMedicalCategory = async (req, res) => {
  const { id, category } = req.params;
  const { items, unselectedNewItems } = req.body; // items: selected; unselectedNewItems: typed but not selected
  const config = MEDICAL_CATEGORIES[category];
  if (!config) return res.status(400).json({ error: 'Invalid category' });

  try {
    const pool = await poolPromise;
    const transaction = pool.transaction();
    await transaction.begin();

    try {
      const request = transaction.request();
      request.input('pid', id);

      // Clear existing records for this category
      await request.query(`DELETE FROM ${config.junctionTable} WHERE PatientID = @pid`);

      // Add new records
      if (items && items.length > 0) {
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          let itemId = item.ID;

          // If it's a new item (no ID), insert it into the dictionary table first
          if (!itemId && item.Name) {
            const insertReq = transaction.request();
            insertReq.input('name', item.Name.trim());
            const insertResult = await insertReq.query(`
              IF NOT EXISTS (SELECT 1 FROM ${config.dictTable} WHERE Name = @name)
              BEGIN
                INSERT INTO ${config.dictTable} (Name) OUTPUT INSERTED.${config.idCol} AS ID VALUES (@name)
              END
              ELSE
              BEGIN
                SELECT ${config.idCol} AS ID FROM ${config.dictTable} WHERE Name = @name
              END
            `);
            itemId = insertResult.recordset[0].ID;
          }

          if (itemId) {
            const linkReq = transaction.request();
            linkReq.input('pid', id);
            linkReq.input('iid', itemId);
            // Avoid duplicates
            await linkReq.query(`
              IF NOT EXISTS (SELECT 1 FROM ${config.junctionTable} WHERE PatientID = @pid AND ${config.idCol} = @iid)
              BEGIN
                INSERT INTO ${config.junctionTable} (PatientID, ${config.idCol}) VALUES (@pid, @iid)
              END
            `);
          }
        }
      }

      // Add unselected new items to dictionary table only
      if (unselectedNewItems && unselectedNewItems.length > 0) {
        for (let i = 0; i < unselectedNewItems.length; i++) {
          const item = unselectedNewItems[i];
          if (item.Name) {
            const insertReq = transaction.request();
            insertReq.input('name', item.Name.trim());
            await insertReq.query(`
              IF NOT EXISTS (SELECT 1 FROM ${config.dictTable} WHERE Name = @name)
              BEGIN
                INSERT INTO ${config.dictTable} (Name) VALUES (@name)
              END
            `);
          }
        }
      }

      await transaction.commit();
      res.json({ message: 'Updated successfully' });
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  } catch (err) {
    console.error(`Error updating patient ${category}:`, err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = {
  getDictionary,
  getPatientMedical,
  updatePatientMedicalCategory
};
