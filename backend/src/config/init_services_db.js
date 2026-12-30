const { poolPromise } = require('./db');
const { setupDefaultIcons } = require('./init_icons');

async function init() {
  try {
    const pool = await poolPromise;
    console.log('Connected to SQL Server. Initializing services/diagnoses tables...');

    // Setup local assets folders and default icons first
    setupDefaultIcons();

    // 1. Check if 'Price' column exists in 'Services' table
    const checkPriceCol = await pool.request().query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Services' AND COLUMN_NAME = 'Price'
    `);

    if (checkPriceCol.recordset.length === 0) {
      console.log("Adding 'Price' column to 'Services' table...");
      await pool.request().query(`
        ALTER TABLE Services ADD Price DECIMAL(10, 2) NULL;
      `);
      console.log("'Price' column added successfully.");
    } else {
      console.log("'Price' column already exists in 'Services'.");
    }

    // 1b. Check if 'IconPath' column exists in 'Services' table
    const checkSrvIconPath = await pool.request().query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Services' AND COLUMN_NAME = 'IconPath'
    `);

    if (checkSrvIconPath.recordset.length === 0) {
      console.log("Adding 'IconPath' column to 'Services' table...");
      await pool.request().query(`
        ALTER TABLE Services ADD IconPath NVARCHAR(500) NULL;
      `);
      console.log("'IconPath' column added successfully.");
    }

    // 1c. Check if 'IconPath' column exists in 'Category' table
    const checkCatIconPath = await pool.request().query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Category' AND COLUMN_NAME = 'IconPath'
    `);

    if (checkCatIconPath.recordset.length === 0) {
      console.log("Adding 'IconPath' column to 'Category' table...");
      await pool.request().query(`
        ALTER TABLE Category ADD IconPath NVARCHAR(500) NULL;
      `);
      console.log("'IconPath' column added successfully.");
    }

    // 2. Check and modify Status_Of_Diagnosis table columns
    console.log("Checking columns in 'Status_Of_Diagnosis' table...");
    const checkDiagIconPath = await pool.request().query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Status_Of_Diagnosis' AND COLUMN_NAME = 'IconPath'
    `);

    if (checkDiagIconPath.recordset.length === 0) {
      console.log("Adding 'IconPath' column to 'Status_Of_Diagnosis' table...");
      await pool.request().query(`
        ALTER TABLE Status_Of_Diagnosis ADD IconPath NVARCHAR(500) NULL;
      `);
      console.log("'IconPath' column added successfully.");
    }

    // Drop obsoleted Diagnoses_Catalog table if present
    const checkCatalogTable = await pool.request().query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_NAME = 'Diagnoses_Catalog'
    `);
    if (checkCatalogTable.recordset.length > 0) {
      console.log("Migrating unique data from 'Diagnoses_Catalog' to 'Status_Of_Diagnosis'...");
      try {
        await pool.request().query(`
          INSERT INTO Status_Of_Diagnosis (Code, Name, Description, Icon, IconPath)
          SELECT Code, Name, Description, Icon, IconPath
          FROM Diagnoses_Catalog dc
          WHERE NOT EXISTS (
            SELECT 1 FROM Status_Of_Diagnosis sod WHERE sod.Name = dc.Name
          )
        `);
        console.log("Data migrated successfully.");
      } catch (err) {
        console.log("Skipping data migration: ", err.message);
      }
      console.log("Dropping obsolete 'Diagnoses_Catalog' table...");
      await pool.request().query(`DROP TABLE Diagnoses_Catalog`);
      console.log("'Diagnoses_Catalog' table dropped successfully.");
    }

    // 2b. Check if 'Custom_Icons' table exists
    const checkCustomIconsTable = await pool.request().query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_NAME = 'Custom_Icons'
    `);

    if (checkCustomIconsTable.recordset.length === 0) {
      console.log("Creating 'Custom_Icons' table...");
      await pool.request().query(`
        CREATE TABLE Custom_Icons (
          IconID INT IDENTITY(1,1) PRIMARY KEY,
          Name NVARCHAR(150) NOT NULL,
          IconPath NVARCHAR(500) NOT NULL,
          IconType NVARCHAR(50) NOT NULL
        );
      `);
      console.log("'Custom_Icons' table created successfully.");
    }

    // Seeding predefined default SVG icons to library if empty
    const iconsCount = await pool.request().query(`SELECT COUNT(*) as count FROM Custom_Icons`);
    if (iconsCount.recordset[0].count === 0) {
      console.log('Seeding default clinical SVG icons into library...');
      await pool.request().query(`
        INSERT INTO Custom_Icons (Name, IconPath, IconType) VALUES
        (N'Consultation Stethoscope', N'/uploads/icons/services/consultation.svg', N'Service'),
        (N'Hygiene & Cleaning', N'/uploads/icons/services/cleaning.svg', N'Service'),
        (N'Composite Restoration', N'/uploads/icons/services/restoration.svg', N'Service'),
        (N'Dental Caries', N'/uploads/icons/diagnoses/caries.svg', N'Diagnosis'),
        (N'Gingivitis Inflammation', N'/uploads/icons/diagnoses/gingivitis.svg', N'Diagnosis'),
        (N'Pulpitis Warning', N'/uploads/icons/diagnoses/pulpitis.svg', N'Diagnosis'),
        (N'Consultation Category', N'/uploads/icons/services/consultation.svg', N'Category'),
        (N'Cleaning Category', N'/uploads/icons/services/cleaning.svg', N'Category'),
        (N'Restoration Category', N'/uploads/icons/services/restoration.svg', N'Category')
      `);
      console.log('Default clinical SVG icons seeded successfully.');
    }

    // 3. Seed some default Categories, Services, and Diagnoses if empty
    const catCheck = await pool.request().query(`SELECT COUNT(*) as count FROM Category`);
    if (catCheck.recordset[0].count === 0) {
      console.log('Seeding default Service Categories...');
      await pool.request().query(`
        INSERT INTO Category (Name) VALUES 
        (N'Consultations'),
        (N'Hygiene'),
        (N'Restorative'),
        (N'Endodontics'),
        (N'Orthodontics');
      `);
    }

    const srvCheck = await pool.request().query(`SELECT COUNT(*) as count FROM Services`);
    if (srvCheck.recordset[0].count === 0) {
      console.log('Seeding default Services...');
      // Get category IDs
      const cats = await pool.request().query(`SELECT CategoryID, Name FROM Category`);
      const getCatId = (name) => {
        const c = cats.recordset.find(x => x.Name === name);
        return c ? c.CategoryID : 1;
      };

      await pool.request()
        .input('cat1', getCatId('Consultations'))
        .input('cat2', getCatId('Hygiene'))
        .input('cat3', getCatId('Restorative'))
        .input('cat4', getCatId('Endodontics'))
        .query(`
          INSERT INTO Services (Code, Name, Description, Icon, CategoryID, Price) VALUES 
          (N'SRV-001', N'Dental Consultation', N'Routine dental checkup and patient evaluation', N'Stethoscope', @cat1, 50.00),
          (N'SRV-002', N'Teeth Cleaning & Scaling', N'Removal of tartar and plaque scaling', N'Sparkles', @cat2, 80.00),
          (N'SRV-003', N'Composite Filling', N'Tooth-colored composite restoration', N'Hammer', @cat3, 120.00),
          (N'SRV-004', N'Root Canal Treatment', N'Endodontic therapy to rescue infected teeth', N'Activity', @cat4, 350.00);
        `);
    }

    const diagCheck = await pool.request().query(`SELECT COUNT(*) as count FROM Status_Of_Diagnosis`);
    if (diagCheck.recordset[0].count === 0) {
      console.log('Seeding default Diagnoses into Status_Of_Diagnosis...');
      await pool.request().query(`
        INSERT INTO Status_Of_Diagnosis (Code, Name, Description, Icon) VALUES 
        (N'DX-K02', N'Dental Caries', N'Tooth decay or cavity formation due to bacterial activity.', N'Skull'),
        (N'DX-K05', N'Gingivitis', N'Inflammation of the gums, early stage gum disease.', N'HeartPulse'),
        (N'DX-K05.3', N'Periodontitis', N'Advanced gum disease leading to tooth loss.', N'AlertTriangle'),
        (N'DX-K04', N'Pulpitis', N'Inflammation of the dental pulp, highly painful.', N'Flame');
      `);
    }

    // --- Book table migration ---
    console.log("Checking columns in 'Book' table...");
    const checkWorkplaceCol = await pool.request().query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Book' AND COLUMN_NAME = 'WorkplaceID'
    `);
    if (checkWorkplaceCol.recordset.length === 0) {
      console.log("Adding 'WorkplaceID' column to 'Book' table...");
      await pool.request().query(`
        ALTER TABLE Book ADD WorkplaceID INT NULL;
        ALTER TABLE Book ADD CONSTRAINT FK_Book_Workplace FOREIGN KEY (WorkplaceID) REFERENCES Workplace(WorkplaceID);
      `);
      console.log("'WorkplaceID' column and constraint added successfully.");
    }

    const checkCreatedAtCol = await pool.request().query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Book' AND COLUMN_NAME = 'CreatedAt'
    `);
    if (checkCreatedAtCol.recordset.length === 0) {
      console.log("Adding 'CreatedAt' column to 'Book' table...");
      await pool.request().query(`
        ALTER TABLE Book ADD CreatedAt DATETIME NULL CONSTRAINT DF_Book_CreatedAt DEFAULT GETDATE();
      `);
      console.log("'CreatedAt' column added successfully.");
    }

    // --- Workplace unique constraint ---
    const wpConstraint = await pool.request().query(`
      SELECT COUNT(*) AS cnt FROM sys.indexes
      WHERE name = 'UQ_Workplace_Name_Location' AND object_id = OBJECT_ID('Workplace')
    `);
    if (wpConstraint.recordset[0].cnt === 0) {
      try {
        await pool.request().query(`
          ALTER TABLE Workplace ADD CONSTRAINT UQ_Workplace_Name_Location UNIQUE (Name, Location, DoctorID)
        `);
        console.log("Unique constraint UQ_Workplace_Name_Location added to Workplace.");
      } catch (e) {
        console.warn("Could not add UQ_Workplace_Name_Location (existing duplicates?). Skipping:", e.message);
      }
    }

    // --- Services unique name constraint ---
    const srvConstraint = await pool.request().query(`
      SELECT COUNT(*) AS cnt FROM sys.indexes
      WHERE name = 'UQ_Services_Name' AND object_id = OBJECT_ID('Services')
    `);
    if (srvConstraint.recordset[0].cnt === 0) {
      try {
        await pool.request().query(`
          ALTER TABLE Services ADD CONSTRAINT UQ_Services_Name UNIQUE (Name)
        `);
        console.log("Unique constraint UQ_Services_Name added to Services.");
      } catch (e) {
        console.warn("Could not add UQ_Services_Name (existing duplicates?). Skipping:", e.message);
      }
    }

    // --- Diagnosis unique name constraint ---
    const dxConstraint = await pool.request().query(`
      SELECT COUNT(*) AS cnt FROM sys.indexes
      WHERE name = 'UQ_Diagnosis_Name' AND object_id = OBJECT_ID('Status_Of_Diagnosis')
    `);
    if (dxConstraint.recordset[0].cnt === 0) {
      try {
        await pool.request().query(`
          ALTER TABLE Status_Of_Diagnosis ADD CONSTRAINT UQ_Diagnosis_Name UNIQUE (Name)
        `);
        console.log("Unique constraint UQ_Diagnosis_Name added to Status_Of_Diagnosis.");
      } catch (e) {
        console.warn("Could not add UQ_Diagnosis_Name (existing duplicates?). Skipping:", e.message);
      }
    }

    // --- Category unique name constraint ---
    const catConstraint = await pool.request().query(`
      SELECT COUNT(*) AS cnt FROM sys.indexes
      WHERE name = 'UQ_Category_Name' AND object_id = OBJECT_ID('Category')
    `);
    if (catConstraint.recordset[0].cnt === 0) {
      try {
        await pool.request().query(`
          ALTER TABLE Category ADD CONSTRAINT UQ_Category_Name UNIQUE (Name)
        `);
        console.log("Unique constraint UQ_Category_Name added to Category.");
      } catch (e) {
        console.warn("Could not add UQ_Category_Name (existing duplicates?). Skipping:", e.message);
      }
    }

    // --- Secretary unique email constraint ---
    const secEmailConstraint = await pool.request().query(`
      SELECT COUNT(*) AS cnt FROM sys.indexes
      WHERE name = 'UQ_Secretary_Email' AND object_id = OBJECT_ID('Secretary')
    `);
    if (secEmailConstraint.recordset[0].cnt === 0) {
      try {
        await pool.request().query(`
          ALTER TABLE Secretary ADD CONSTRAINT UQ_Secretary_Email UNIQUE (Email)
        `);
        console.log("Unique constraint UQ_Secretary_Email added to Secretary.");
      } catch (e) {
        console.warn("Could not add UQ_Secretary_Email (existing duplicates?). Skipping:", e.message);
      }
    }

    // --- Expenses unique (ItemTitle, Date) constraint ---
    const expConstraint = await pool.request().query(`
      SELECT COUNT(*) AS cnt FROM sys.indexes
      WHERE name = 'UQ_Expenses_Title_Date' AND object_id = OBJECT_ID('Expenses')
    `);
    if (expConstraint.recordset[0].cnt === 0) {
      try {
        await pool.request().query(`
          ALTER TABLE Expenses ADD CONSTRAINT UQ_Expenses_Title_Date UNIQUE (ItemTitle, Date)
        `);
        console.log("Unique constraint UQ_Expenses_Title_Date added to Expenses.");
      } catch (e) {
        console.warn("Could not add UQ_Expenses_Title_Date (existing duplicates?). Skipping:", e.message);
      }
    }

    // --- Cause table seeding ---
    const causeCount = await pool.request().query(`SELECT COUNT(*) as count FROM Cause`);
    if (causeCount.recordset[0].count === 0) {
      console.log('Seeding default booking causes...');
      await pool.request().query(`
        INSERT INTO Cause (Note) VALUES 
        (N'Dental Checkup / فحص أسنان'),
        (N'Teeth Cleaning & Scaling / تنظيف وتجريف الأسنان'),
        (N'Tooth Extraction / قلع السن'),
        (N'Root Canal / علاج عصب'),
        (N'Filling / حشوة السن'),
        (N'Consultation / استشارة');
      `);
      console.log('Default causes seeded.');
    }

    // --- Dental chart table seeding: Tooth, Side, Status ---
    const toothCount = await pool.request().query(`SELECT COUNT(*) as count FROM Tooth`);
    if (toothCount.recordset[0].count === 0) {
      console.log('Seeding FDI teeth into Tooth table...');
      const fdiTeeth = [
        18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28, // Upper
        48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38  // Lower
      ];
      for (const tNum of fdiTeeth) {
        await pool.request().input('num', tNum).query(`INSERT INTO Tooth (Number) VALUES (@num)`);
      }
      console.log('Seeding FDI teeth completed.');
    }

    const sideCount = await pool.request().query(`SELECT COUNT(*) as count FROM Side`);
    if (sideCount.recordset[0].count === 0) {
      console.log('Seeding standard surfaces into Side table...');
      const sides = [1, 2, 3, 4, 5]; // 1: Buccal, 2: Lingual, 3: Mesial, 4: Distal, 5: Occlusal
      for (const sNum of sides) {
        await pool.request().input('num', sNum).query(`INSERT INTO Side (Number) VALUES (@num)`);
      }
      console.log('Seeding surfaces completed.');
    }

    const checkStatusTable = await pool.request().query(`
      SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Status'
    `);
    if (checkStatusTable.recordset.length === 0) {
      console.log("Creating 'Status' table...");
      await pool.request().query(`
        CREATE TABLE Status (
          StatusID INT IDENTITY(1,1) PRIMARY KEY,
          Name NVARCHAR(100) NOT NULL
        )
      `);
      console.log("'Status' table created.");
    }
    const statusCount = await pool.request().query(`SELECT COUNT(*) as count FROM Status`);
    if (statusCount.recordset[0].count === 0) {
      console.log('Seeding treatment statuses into Status table...');
      const statuses = ['Planned', 'In Progress', 'Completed', 'Cancelled'];
      for (const sName of statuses) {
        await pool.request().input('name', sName).query(`INSERT INTO Status (Name) VALUES (@name)`);
      }
      console.log('Seeding statuses completed.');
    }

    // Seed special jaw teeth: 51=Upper, 52=Lower, 53=All
    try {
      const jawCheck = await pool.request().query(
        `SELECT Number FROM Tooth WHERE Number IN (51, 52, 53)`
      );
      const existing = jawCheck.recordset.map(r => r.Number);
      for (const num of [51, 52, 53]) {
        if (!existing.includes(num)) {
          await pool.request().input('num', num).query(`INSERT INTO Tooth (Number) VALUES (@num)`);
        }
      }
    } catch(e) { console.warn('Special tooth seed failed:', e.message); }

    // --- SessionsForRealTret: add SnapshotStatusID for session immutability ---
    const checkSnapshotCol = await pool.request().query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'SessionsForRealTret' AND COLUMN_NAME = 'SnapshotStatusID'
    `);
    if (checkSnapshotCol.recordset.length === 0) {
      console.log("Adding 'SnapshotStatusID' column to 'SessionsForRealTret'...");
      await pool.request().query(`
        ALTER TABLE SessionsForRealTret ADD SnapshotStatusID INT NULL;
      `);
      console.log("Backfilling SnapshotStatusID from Real_Work.StatusID for existing rows...");
      await pool.request().query(`
        UPDATE sfrt
        SET    sfrt.SnapshotStatusID = rw.StatusID
        FROM   SessionsForRealTret sfrt
        JOIN   Real_Work rw ON rw.Real_WorkID = sfrt.Real_WorkID;
      `);
      console.log("'SnapshotStatusID' column added and backfilled successfully.");
    }

    // --- ChatMessage table ---
    const chatTableCheck = await pool.request().query(`
      SELECT COUNT(*) AS cnt
      FROM   INFORMATION_SCHEMA.TABLES
      WHERE  TABLE_NAME = 'ChatMessage'
    `);
    if (chatTableCheck.recordset[0].cnt === 0) {
      console.log("Creating 'ChatMessage' table...");
      await pool.request().query(`
        CREATE TABLE ChatMessage (
          MessageID   INT           IDENTITY(1,1) NOT NULL,
          SenderRole  NVARCHAR(20)  NOT NULL,
          SenderName  NVARCHAR(100) NOT NULL,
          MessageText NVARCHAR(MAX) NOT NULL,
          SentAt      DATETIME      NOT NULL CONSTRAINT DF_ChatMessage_SentAt DEFAULT GETDATE(),
          ReadAt      DATETIME      NULL,
          CONSTRAINT  PK_ChatMessage PRIMARY KEY (MessageID)
        )
      `);
      console.log("'ChatMessage' table created successfully.");
    }

    console.log('Database initialization completed successfully!');
  } catch (err) {
    console.error('Failed to initialize database tables:', err);
  }
}

module.exports = { init };
