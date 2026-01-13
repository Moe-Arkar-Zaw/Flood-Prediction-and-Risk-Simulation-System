# Complete Setup & Deployment Guide

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     FLOOD PREDICTION SYSTEM                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐         ┌──────────────────────────────┐  │
│  │   FRONTEND       │         │      BACKEND API             │  │
│  │  (React + Vite)  │◄────────┤  (FastAPI + SQLAlchemy)      │  │
│  │                  │         │                              │  │
│  │ • Dashboard      │         │ • Authentication             │  │
│  │ • Predictions    │         │ • Data Ingestion             │  │
│  │ • Alerts         │         │ • Predictions & Explainer    │  │
│  │ • Emergency Info │         │ • Alert Management           │  │
│  └──────────────────┘         └────────────┬─────────────────┘  │
│                                            │                     │
│                                   ┌────────▼────────┐            │
│                                   │  MySQL Database │            │
│                                   │                 │            │
│                                   │ • Stations      │            │
│                                   │ • Water Levels  │            │
│                                   │ • Predictions   │            │
│                                   │ • Alerts        │            │
│                                   └────────▲────────┘            │
│                                            │                     │
│                            ┌───────────────┴────────────────┐   │
│                            │   Data Pipeline                │   │
│                            │                                │   │
│                            │ 1. Web Scraper (hourly)        │   │
│                            │ 2. CSV Data Export             │   │
│                            │ 3. DB Ingestion Service        │   │
│                            │ 4. Feature Engineering         │   │
│                            └────────────────────────────────┘   │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## Prerequisites

- **Python 3.8+**
- **Node.js 16+** (for frontend)
- **MySQL 5.7+** (or MariaDB)
- **Git**

## Part 1: Backend Setup

### Step 1.1: Install Python Dependencies

```bash
cd "flood prediction and risk simulation system/backend"

# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### Step 1.2: Configure Environment

Create `backend/.env` (or copy from `.env.example`):

(please refer to .env.example)
```

**Important**: Replace `flood_password`, `your-super-secret-key`, and API keys with actual values.

### Step 1.3: Set Up MySQL Database

```bash
 MySQL Workbench
1. Open MySQL Workbench
2. File → Open SQL Script → select database/schema.sql
3. Execute (Ctrl+Shift+Enter)


**Verify Database Created:**
```bash
mysql -u root -p
mysql> SHOW DATABASES;
mysql> USE flood_prediction;
mysql> SHOW TABLES;
```

### Step 1.4: Test Database Connection

```bash
cd backend
python -c "
from app.database import engine
from sqlalchemy import text
with engine.connect() as conn:
    result = conn.execute(text('SELECT 1'))
    print('✅ Database connection successful!')
"
```

### Step 1.5: Start Backend Server

```bash
# With auto-reload (development)
uvicorn app.main:app --reload --port 8000

# Without reload (production)
uvicorn app.main:app --host 0.0.0.0 --port 8000

# From project root:
python -m uvicorn backend.app.main:app --reload --port 8000
```

**Expected Output:**
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

### Step 1.6: Access API Documentation

Open your browser:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/health

---

## Part 2: Frontend Setup

### Step 2.1: Install Node Dependencies

```bash
cd "flood prediction and risk simulation system/frontend"

# Install packages
npm install

# Verify installation
npm list vite react
```

### Step 2.2: Configure Frontend Environment

Create `frontend/.env` (or copy from `.env.example`):

```env
VITE_API_URL=http://localhost:8000
VITE_APP_NAME=Flood Prediction System
VITE_VERSION=1.0.0
```

### Step 2.3: Start Frontend Development Server

```bash
npm run dev
```

**Expected Output:**
```
  VITE v4.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

### Step 2.4: Access Frontend

Open browser: http://localhost:5173

---

## Part 3: Data Ingestion

### Step 3.1: Verify CSV Data Files

Check that these files exist:
- `backend/app/data/latest/water_level_latest.csv` (✅ Present in workspace)
- `backend/app/data/history/water_level_history.csv` (Optional)

### Step 3.2: Trigger Data Ingestion

#### Option A: Via API (Requires Authentication)

First, get an admin token:
```bash
# Login (example credentials - set in your system)
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin_password"}'

# Response includes access_token
# {
#   "access_token": "eyJhbGc...",
#   "token_type": "bearer"
# }

# Then trigger ingestion
curl -X POST http://localhost:8000/admin/ingest \
  -H "Authorization: Bearer eyJhbGc..."
```

#### Option B: Programmatic (No Auth Required)

```bash
cd backend
python -c "
from app.services.ingest import ingest_all
result = ingest_all()
print(result)
"
```

#### Option C: FastAPI Swagger UI

1. Go to http://localhost:8000/docs
2. Click **Authorize** (lock icon)
3. Login with admin credentials
4. Find **POST /admin/ingest** endpoint
5. Click **Try it out** → **Execute**

### Step 3.3: Monitor Ingestion

Response should look like:
```json
{
  "message": "Ingestion completed",
  "result": {
    "latest": {
      "success": true,
      "stations": 150,
      "latest_rows": 150,
      "history_rows": 150
    },
    "history": {
      "success": true,
      "history_rows": 5000
    }
  }
}
```

### Step 3.4: Verify Data in Frontend

1. Open http://localhost:5173
2. Navigate to **Live Dashboard**
3. Should see stations with current water levels and severity
4. Check **Critical Stations** widget for highest risk locations

---

## Part 4: Verification Checklist

### Backend API Tests

```bash
# 1. Health check
curl http://localhost:8000/health

# 2. Get dashboard summary
curl http://localhost:8000/public/dashboard/summary

# 3. Get all stations status
curl http://localhost:8000/public/stations/status

# 4. Get critical stations (top 3)
curl http://localhost:8000/public/stations/critical

# 5. Get timeline prediction (example station)
curl http://localhost:8000/public/stations/3533401/timeline
```

### Database Verification

```bash
mysql -u flood_user -pflood_password flood_prediction

# Check table sizes
SELECT TABLE_NAME, TABLE_ROWS 
FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_SCHEMA = 'flood_prediction';

# Sample stations
SELECT station_id, station_name, state_code 
FROM stations LIMIT 5;

# Sample latest readings
SELECT station_id, water_level, last_updated 
FROM water_level_latest LIMIT 5;
```

### Frontend Verification

1. Dashboard loads without errors
2. Station list displays with current levels
3. Severity badges show correct colors (green=NORMAL, yellow=ALERT, orange=WARNING, red=DANGER)
4. Critical stations widget shows top stations
5. Timeline simulator loads prediction data

---

## Troubleshooting

### Backend Issues

| Error | Solution |
|-------|----------|
| `ModuleNotFoundError: No module named 'app'` | Run from backend directory: `cd backend` then `python ...` |
| `Connection refused (MySQL)` | Verify MySQL running: `mysql -u root -p` |
| `Access denied for user 'flood_user'` | Update `.env` DATABASE_URL with correct credentials |
| `Table doesn't exist` | Run `database/schema.sql` in MySQL |
| `CSV file not found` | Check path: `backend/app/data/latest/water_level_latest.csv` |

### Frontend Issues

| Error | Solution |
|-------|----------|
| `VITE_API_URL not set` | Create `frontend/.env` with `VITE_API_URL=http://localhost:8000` |
| `CORS error` | Backend .env ALLOWED_ORIGINS must include `http://localhost:5173` |
| `Cannot GET /public/dashboard/summary` | Backend server not running or port 8000 blocked |

### Database Issues

| Error | Solution |
|-------|----------|
| `Duplicate entry for key 'uq_station'` | Different state_code for same station_id is valid; check data |
| `NULL water_level` | Sentinel values (-9999.0, "No Data") correctly converted to NULL |
| `Query is slow` | Add index: `CREATE INDEX idx_station_time ON water_level_history(station_id, last_updated);` |

---

## Development Workflow

### 1. Making Backend Changes

```bash
# Backend auto-reloads with --reload flag
# Just edit files and save; server will restart

# Test specific endpoint:
curl http://localhost:8000/public/dashboard/summary
```

### 2. Making Frontend Changes

```bash
# Frontend hot-reloads automatically
# Just edit .jsx files and save; browser updates

# If stuck, clear cache:
rm -rf node_modules/.vite
npm run dev
```

### 3. Database Schema Changes

```bash
# Edit database/schema.sql
# Drop and recreate table:
mysql -u root -p < database/schema.sql

# Or manually:
mysql -u flood_user -pflood_password flood_prediction
mysql> DROP TABLE water_level_history;
mysql> CREATE TABLE water_level_history (...);
```

### 4. Adding New API Endpoints

1. Create/edit file in `backend/app/routers/`
2. Define route handler with `@router.get()`, `@router.post()`, etc.
3. Register router in `backend/app/main.py`: `app.include_router(your_router)`
4. Restart backend with `--reload`
5. Test in Swagger UI: http://localhost:8000/docs

### 5. Adding New Database Tables

1. Add SQLAlchemy model in `backend/app/models/models.py`
2. Update `database/schema.sql` with corresponding CREATE TABLE
3. Create migration or manually recreate database
4. Test with: `db.query(YourModel).all()`

---

## Production Deployment

### 1. Backend (e.g., AWS EC2, DigitalOcean, Railway)

```bash
# Build: Create .env with production values
ENVIRONMENT=production
DATABASE_URL=mysql+pymysql://user:pass@prod-db.com:3306/flood_pred
SECRET_KEY=<strong-random-key>
ALLOWED_ORIGINS=https://yourdomain.com

# Run with Gunicorn (not Uvicorn directly)
pip install gunicorn
gunicorn app.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### 2. Frontend (e.g., Vercel, Netlify, AWS S3+CloudFront)

```bash
# Build optimized bundle
npm run build

# Output: frontend/dist/
# Deploy dist/ folder to CDN or static hosting
```

### 3. Database (AWS RDS, Google Cloud SQL, Digital Ocean Managed DB)

- Create managed MySQL instance
- Run `database/schema.sql`
- Update backend `.env` DATABASE_URL to point to managed instance
- Enable automated backups

### 4. SSL/TLS Certificate

- Use Let's Encrypt or cloud provider's certificate service
- Redirect HTTP to HTTPS
- Update ALLOWED_ORIGINS to use `https://` URLs

---

## Monitoring & Logging

### Backend Logs

```bash
# Running backend logs to file
uvicorn app.main:app --reload > backend.log 2>&1

# View live logs
tail -f backend.log
```

### Database Monitoring

```bash
# Monitor slow queries (add to MySQL config):
[mysqld]
slow_query_log = 1
long_query_time = 2
slow_query_log_file = /var/log/mysql/slow-query.log

# View slow queries
tail -f /var/log/mysql/slow-query.log
```

### Frontend Errors

- Check browser console: F12 → Console tab
- Check network requests: F12 → Network tab
- Monitor API responses for errors

---

## Support & Resources

- **API Documentation**: http://localhost:8000/docs (when running)
- **Database Schema**: `database/schema.sql`
- **Backend Setup Guide**: `backend/README.md`
- **Database Guide**: `backend/DATABASE_INGESTION.md`
- **Frontend Guide**: `frontend/README.md`
- **Main Project Guide**: `Project Structure & Setup Guide`

---

## Quick Start (TL;DR)

```bash
# 1. Backend
cd backend
python -m venv venv && source venv/bin/activate  # or venv\Scripts\activate
pip install -r requirements.txt
# Create backend/.env with DB credentials
# Create MySQL database
mysql -u root -p < database/schema.sql
uvicorn app.main:app --reload

# 2. Frontend (new terminal)
cd frontend
npm install
# Create frontend/.env
npm run dev

# 3. Ingest Data (new terminal)
cd backend && source venv/bin/activate
python -c "from app.services.ingest import ingest_all; ingest_all()"

# 4. Access
# Backend API: http://localhost:8000
# Frontend: http://localhost:5173
# API Docs: http://localhost:8000/docs
```

---

**Status**: ✅ All components configured and ready to deploy!

