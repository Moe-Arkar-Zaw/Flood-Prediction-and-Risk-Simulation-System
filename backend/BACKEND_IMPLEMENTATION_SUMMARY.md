# Backend Database Implementation - Summary

## Completed Implementation

I have successfully implemented the database backend logic and FastAPI endpoints for the Flood Prediction System. Here's what was created/modified:

### 1. **SQLAlchemy Models** (`backend/app/models/models.py`)

Created ORM models that map to `database/schema.sql`:

- **Station**: Master table for monitoring station metadata
  - Fields: station_id, station_name, district, main_basin, sub_river_basin, state_code
  - Thresholds: normal, alert, warning, danger (DECIMAL 6,2)
  - Unique constraint: (station_id, state_code)
  - Indexes: state_code, main_basin

- **WaterLevelHistory**: Time-series append-only table
  - Fields: station_id, water_level, last_updated, scraped_at, state_code
  - Optional: rate_of_rise, distance_to_threshold
  - Indexes: (station_id, last_updated), scraped_at, (state_code, last_updated)

- **WaterLevelLatest**: Fast-access snapshot table
  - Same structure as history but with UNIQUE constraint on station_id
  - Used for dashboard queries

- **FloodAlert**: Alert log table
  - Fields: station_id, alert_level (ENUM), water_level, triggered_at
  - Optional: model_version, is_ai_generated
  - Index: (station_id, triggered_at)

### 2. **Data Ingestion Service** (`backend/app/services/ingest.py`)

Implemented three ingestion functions with robust preprocessing:

#### **ingest_latest(db, csv_path)**
- Reads `backend/app/data/latest/water_level_latest.csv`
- **Upserts stations**: Creates new station records or updates thresholds/metadata
- **Upserts latest snapshot**: Overwrites current water level per station
- **Appends to history**: Adds reading to time-series table (idempotent by timestamp)
- Returns: {success, stations_count, latest_rows, history_rows}

#### **ingest_history(db, csv_path)**
- Reads `backend/app/data/history/water_level_history.csv`
- **Appends only**: No upserts, strictly inserts new history records
- Deduplicates by (station_id, last_updated)
- Returns: {success, history_rows}

#### **ingest_all(db)**
- Convenience wrapper that calls both ingest_latest() then ingest_history()
- Returns combined results from both calls

#### **Preprocessing Logic**
- ✅ Column name normalization (strips whitespace, handles multi-level headers)
- ✅ Type conversion: floats, DECIMALs, datetime parsing with multiple formats
- ✅ Sentinel value handling: -9999.0, "No Data", empty strings → NULL
- ✅ Deduplication: Checks (station_id, last_updated) uniqueness
- ✅ Null/empty station_id rows skipped entirely
- ✅ Transaction support: Commits on success, rolls back on error

### 3. **Admin Ingestion Endpoint** (`backend/app/routers/ingest.py`)

Created new POST endpoint: **`POST /admin/ingest`**
- Requires admin authentication (uses `get_admin_user` dependency)
- Calls `ingest_all(db)` with current database session
- Returns: {message, result: {latest: {...}, history: {...}}}
- Registered in `backend/app/main.py`

### 4. **Database-Backed Public Endpoints** (Updated `backend/app/routers/public.py`)

Modified three public endpoints to query database instead of returning mock data:

#### **GET /public/stations/status** → List[StationStatus]
```python
# Queries water_level_latest joined with stations
# For each latest reading:
#   - Lookup station thresholds
#   - Calculate severity: NORMAL | ALERT | WARNING | DANGER
#   - Return: station_id, name, current_level, severity, trend (TODO), trust_score (TODO)
```

#### **GET /public/dashboard/summary** → Dashboard Summary
```python
# Count all stations by severity level
# Query: stations table + water_level_latest
# Return: {
#   total_stations,
#   stations_normal, stations_alert, stations_warning, stations_danger,
#   active_alerts (warning + danger count),
#   last_updated
# }
```

#### **GET /public/stations/critical** (limit=3) → List[CriticalStation]
```python
# Query latest readings, calculate risk scores:
#   risk_score = (current_level - normal_threshold) / 
#                (danger_threshold - normal_threshold) * 100
# Sort by risk_score DESC, return top N
# Fields: station_id, name, current_level, danger_level, risk_score, rate_of_rise (TODO), severity
```

### 5. **Documentation** (`backend/DATABASE_INGESTION.md`)

Created comprehensive guide including:
- Database schema overview (all 4 tables)
- SQLAlchemy model definitions
- CSV column mapping reference
- Data preprocessing logic
- Ingestion method signatures and examples
- Usage examples (curl, Python)
- Performance considerations
- Troubleshooting guide

---

## CSV Data Source

The system expects CSV files at:
- `backend/app/data/latest/water_level_latest.csv`
- `backend/app/data/history/water_level_history.csv`

The latest CSV is sampled in the workspace and contains 260 rows with station data from multiple Malaysian states (Kedah, Perak, Selangor, Johor, Pahang).

---

## Next Steps to Deploy

### 1. **Configure Environment**
```bash
# backend/.env
DATABASE_URL=mysql+pymysql://flood_user:flood_password@localhost:3306/flood_prediction
ENVIRONMENT=development
```

### 2. **Create Database Tables**
```bash
# Execute in MySQL
mysql -u root -p < database/schema.sql
```

### 3. **Test Database Connection**
```bash
cd backend
python -c "from app.database import engine; engine.execute('SELECT 1')"
```

### 4. **Trigger Initial Ingestion**
```bash
# Option A: Via API (requires running backend)
curl -X POST http://localhost:8000/admin/ingest \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

# Option B: Programmatic
python -c "from app.services.ingest import ingest_all; ingest_all()"
```

### 5. **Verify Data**
```bash
# Query dashboard summary
curl http://localhost:8000/public/dashboard/summary

# Query all station status
curl http://localhost:8000/public/stations/status

# Query critical stations
curl http://localhost:8000/public/stations/critical
```

---

## Implementation Details

### Error Handling
- CSV files: Graceful fallback to mock data if CSV not found
- Data parsing: NULL on invalid values, logging errors
- Database: Transaction rollback on error, detailed error messages in response

### Performance Optimizations
- **Indexes**: station_id, state_code, main_basin for fast lookups
- **Connection pooling**: pool_pre_ping=True, pool_recycle=3600
- **Deduplication**: In-memory check during ingestion (can optimize with INSERT IGNORE for bulk)

### Idempotency
- **Latest snapshot**: Always safe to re-run (upsert overwrites)
- **History table**: Safe to re-run (deduplicates by timestamp)
- **Admin endpoint**: Can be called multiple times without adverse effects

---

## Files Modified/Created

### Created:
- ✅ `backend/app/models/models.py` (SQLAlchemy ORM models)
- ✅ `backend/app/services/ingest.py` (Ingestion service with preprocessing)
- ✅ `backend/app/routers/ingest.py` (Admin ingestion endpoint)
- ✅ `backend/DATABASE_INGESTION.md` (Comprehensive documentation)

### Modified:
- ✅ `backend/app/routers/public.py` (Database-backed dashboard endpoints)
- ✅ `backend/app/main.py` (Import & register ingest router)
- ✅ `backend/app/models/__init__.py` (Export ORM models)

### Unchanged (Pre-existing):
- `backend/app/database.py` (SQLAlchemy session setup)
- `backend/app/config.py` (Settings from .env)
- `backend/app/routers/admin.py` (Other admin endpoints)
- `database/schema.sql` (Database schema)

---

## Architecture Overview

```
CSV Data (latest/history)
    ↓
ingest_all()
    ├→ ingest_latest() → Upsert Stations + Latest + History
    └→ ingest_history() → Append History
    ↓
MySQL Database
    ├→ stations (metadata)
    ├→ water_level_history (time-series)
    ├→ water_level_latest (snapshot)
    └→ flood_alerts (alerts)
    ↓
Public API Endpoints
    ├→ /public/stations/status (all stations + severity)
    ├→ /public/dashboard/summary (aggregate counts)
    └→ /public/stations/critical (top N by risk)
```

---

## Testing Checklist

- [ ] MySQL database created (`flood_prediction`)
- [ ] Tables created from `database/schema.sql`
- [ ] Backend .env configured with DB credentials
- [ ] Backend dependencies installed (`pip install -r requirements.txt`)
- [ ] Backend service started (`uvicorn app.main:app --reload`)
- [ ] Trigger ingestion: `POST /admin/ingest`
- [ ] Verify data: `GET /public/dashboard/summary` returns non-zero counts
- [ ] Check critical stations: `GET /public/stations/critical` returns top stations
- [ ] Verify station details: `GET /public/stations/status` shows all stations with severity

---

## Future Enhancements

1. **Rate of Rise Calculation**: Compute m/hour trend in ingest service
2. **Trust Score**: Implement based on data freshness, anomalies
3. **Trend Detection**: "rising", "falling", "stable" from history
4. **Alert Triggers**: Automatic alert creation when thresholds crossed
5. **Historical Analysis**: Queries for multi-hour/day/week aggregations
6. **Batch Optimization**: Use `INSERT IGNORE` for faster bulk ingestion
7. **Migration Tool**: Alembic integration for schema versioning

