const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        db.serialize(() => {
            // Users/Roles
            db.run(`CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE,
                role TEXT
            )`);
            
            // Datasets
            db.run(`CREATE TABLE IF NOT EXISTS datasets (
                id TEXT PRIMARY KEY,
                filename TEXT,
                uploadDate TEXT,
                rowCount INTEGER,
                columnCount INTEGER
            )`);
            
            // Dashboards
            db.run(`CREATE TABLE IF NOT EXISTS dashboards (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                datasetId TEXT,
                config TEXT
            )`);
            
            // Alerts
            db.run(`CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                datasetId TEXT,
                metric TEXT,
                condition TEXT,
                threshold REAL,
                active INTEGER
            )`);
            
            // Seed base users
            const stmt = db.prepare("INSERT OR IGNORE INTO users (username, role) VALUES (?, ?)");
            stmt.run("admin", "Admin");
            stmt.run("manager", "Manager");
            stmt.run("analyst", "Analyst");
            stmt.run("viewer", "Viewer");
            stmt.finalize();
        });
    }
});

module.exports = db;
