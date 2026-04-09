const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('./database');
const { processDataset } = require('./utils/analysisEngine');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });

// API: Upload
app.post('/api/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
        
        const datasetId = `ds_${Date.now()}`;
        
        console.log(`Processing file: ${req.file.path}`);
        const analysis = await processDataset(req.file.path);
        
        // Save dataset
        db.run(`INSERT INTO datasets (id, filename, uploadDate, rowCount, columnCount) VALUES (?, ?, ?, ?, ?)`,
            [datasetId, req.file.originalname, new Date().toISOString(), analysis.rowCount, analysis.columnCount]
        );
        
        // Create dashboard
        const dashboardConfig = {
            kpis: analysis.kpis,
            charts: analysis.charts,
            sampleData: analysis.sampleData
        };
        
        db.run(`INSERT INTO dashboards (datasetId, config) VALUES (?, ?)`, [datasetId, JSON.stringify(dashboardConfig)]);
        
        res.json({ message: 'Success', datasetId, config: dashboardConfig });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Processing failed' });
    }
});

// API: Get Dashboard
app.get('/api/dashboard/:datasetId', (req, res) => {
    db.get(`SELECT config FROM dashboards WHERE datasetId = ?`, [req.params.datasetId], (err, row) => {
        if (err || !row) return res.status(404).json({ error: 'Not found' });
        res.json(JSON.parse(row.config));
    });
});

// API: Check Alerts (mock basic)
app.get('/api/alerts/:datasetId', (req, res) => {
    // Return mock alerts based on conditions for hackathon demo
    res.json({ 
        alerts: [
            { id: 1, type: 'warning', message: 'Metric value dropped below expected threshold (5% deviation)' }
        ] 
    });
});

// API: Roles
app.get('/api/roles', (req, res) => {
    db.all(`SELECT username, role FROM users`, (err, rows) => {
        res.json(rows || []);
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
