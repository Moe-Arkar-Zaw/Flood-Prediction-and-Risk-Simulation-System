# Backend Database & Ingestion Setup

## Overview

This document describes the database schema, SQLAlchemy models, and data ingestion pipeline for the Flood Prediction and Risk Simulation System.

## Database Schema

The system uses **MySQL** with the following tables (see `database/schema.sql`):

### 1. **stations** (Master Table)
- **Purpose**: Static metadata for monitoring stations
- **Key Columns**:
  - `station_id` (VARCHAR 32): Unique station identifier
  - `station_name` (VARCHAR 255): Human-readable station name
  - `district`, `main_basin`, `sub_river_basin`: Geographic metadata
  - `state_code` (CHAR 3): State abbreviation (KDH, PRK, SEL, JHR, PHG, etc.)
  - `threshold_normal`, `threshold_alert`, `threshold_warning`, `threshold_danger` (DECIMAL 6,2): Water level severity thresholds (meters)
- **Unique Constraint**: `(station_id, state_code)`
- **Indexes**: `state_code`, `main_basin`

### 2. **water_level_history** (Time-Series Table)
- **Purpose**: Append-only historical water level readings
- **Key Columns**:
  - `station_id` (VARCHAR 32): Foreign key to stations
  - `water_level` (DECIMAL 7,2): Water level in meters
  - `last_updated` (DATETIME): When the reading was recorded
  - `scraped_at` (DATETIME): When the data was scraped
  - `state_code` (CHAR 3): State code for query optimization
  - `rate_of_rise` (DECIMAL 6,2): Optional derived feature (m/hour)
  - `distance_to_threshold` (DECIMAL 6,2): Optional derived feature
  - `created_at` (TIMESTAMP): Database insertion timestamp
- **Indexes**: `(station_id, last_updated)`, `scraped_at`, `(state_code, last_updated)`
- **Deduplication**: Avoids duplicate rows by checking `(station_id, last_updated)` uniqueness

### 3. **water_level_latest** (Snapshot Table)
- **Purpose**: Fast access to latest readings (overwrites per station)
- **Key Columns**: Same as water_level_history, minus historical tracking
- **Unique Constraint**: `station_id`
- **Usage**: Dashboard queries that need current status without aggregation

### 4. **flood_alerts** (Alert Log)
- **Purpose**: Stores AI-generated or manually created flood alerts
- **Key Columns**:
  - `station_id` (VARCHAR 32)
  - `alert_level` (ENUM: NORMAL, ALERT, WARNING, DANGER)
  - `water_level` (DECIMAL 7,2)
  - `triggered_at` (DATETIME)
  - `model_version` (VARCHAR 50): Optional AI model version
  - `is_ai_generated` (BOOLEAN): Flag for AI vs manual alerts
- **Index**: `(station_id, triggered_at)`

## SQLAlchemy Models

All ORM models are defined in `backend/app/models/models.py`:

```python
from sqlalchemy import Column, Integer, BigInteger, String, DECIMAL, DateTime, TIMESTAMP, Enum
from ..database import Base

class Station(Base):
    __tablename__ = "stations"
    # Fields: station_id, station_name, district, main_basin, sub_river_basin, state_code
    # Thresholds: threshold_normal, threshold_alert, threshold_warning, threshold_danger

class WaterLevelHistory(Base):
    __tablename__ = "water_level_history"
    # Append-only time-series data

class WaterLevelLatest(Base):
    __tablename__ = "water_level_latest"
    # Current snapshot per station

class FloodAlert(Base):
    __tablename__ = "flood_alerts"
    # Alert records
```

## Data Ingestion Pipeline

### CSV Data Sources

Data is sourced from two CSV files in `backend/app/data/`:

1. **`latest/water_level_latest.csv`**: Latest snapshot of all stations
2. **`history/water_level_history.csv`**: Historical hourly readings (if available)

### CSV Column Mapping

The ingestion service (`backend/app/services/ingest.py`) maps CSV columns to database fields:

| CSV Column | Database Field | Notes |
|---|---|---|
| `station_id_station_id` | `stations.station_id` | Empty values skipped |
| `station_name_station_name` | `stations.station_name` | Required |
| `district_district` | `stations.district` | Optional |
| `main_basin_main_basin` | `stations.main_basin` | Optional |
| `sub_river_basin_sub_river_basin` | `stations.sub_river_basin` | Optional |
| `state_code` | `stations.state_code` | Required |
| `threshold_normal`, `threshold_alert`, `threshold_warning`, `threshold_danger` | Threshold fields | DECIMAL 6,2 |
| `water_level_(m)_(graph)_water_level_(m)_(graph)` | `water_level_history.water_level` | DECIMAL 7,2 |
| `last_updated_last_updated` | `water_level_history.last_updated` | Parsed as DATETIME |
| `scraped_at` | `water_level_history.scraped_at` | Timestamp when data was obtained |

### Data Preprocessing Logic

The ingestion service includes robust preprocessing:

1. **Column Name Normalization**: Strips whitespace, handles multi-level headers
2. **Type Conversion**:
   - Water levels parsed as floats; sentinel values (e.g., `-9999.0`, `"No Data"`) treated as `NULL`
   - Thresholds converted to DECIMAL(6,2)
   - Timestamps parsed using multiple formats: `'DD/MM/YYYY HH:MM'`, `'YYYY-MM-DD HH:MM:SS'`
3. **Null Handling**: Missing/empty station_id values skipped entirely
4. **Deduplication**: History rows checked by `(station_id, last_updated)` to avoid duplicates

### Ingestion Methods

#### 1. **ingest_latest(db: Session, csv_path: str)**
- Reads `water_level_latest.csv`
- **Upserts stations** table: Inserts new station metadata or updates thresholds if exists
- **Upserts latest snapshot**: Overwrites current row per station_id
- **Appends to history**: Adds reading to time-series table (idempotent by timestamp)
- Returns: `{"success": bool, "stations": int, "latest_rows": int, "history_rows": int}`

#### 2. **ingest_history(db: Session, csv_path: str)**
- Reads `water_level_history.csv`
- **Appends only**: No updates, only inserts new history rows
- Checks `(station_id, last_updated)` uniqueness before inserting
- Returns: `{"success": bool, "history_rows": int}`

#### 3. **ingest_all(db: Session)**
- Convenience wrapper: Calls `ingest_latest()` then `ingest_history()`
- Returns combined results from both calls

### Usage Examples

#### Trigger Ingestion via API (Admin Endpoint)

```bash
curl -X POST http://localhost:8000/admin/ingest \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

Response:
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

#### Programmatic Usage

```python
from backend.app.services.ingest import ingest_all
from backend.app.database import SessionLocal

# Create session
db = SessionLocal()

# Run ingestion
result = ingest_all(db=db)

# Inspect results
print(result)

db.close()
```

## Public Dashboard Endpoints (Database-Backed)

The public API endpoints in `backend/app/routers/public.py` now query the database:

### 1. **GET /public/stations/status** → `List[StationStatus]`
- Queries `water_level_latest` joined with `stations`
- Returns current level, severity (based on thresholds), trend (TODO), trust score (TODO)
- **Used by**: Live Status Dashboard, Station List

### 2. **GET /public/dashboard/summary** → Dashboard Summary
- Counts stations by severity level across all records
- Aggregates `stations_normal`, `stations_alert`, `stations_warning`, `stations_danger`
- **Used by**: Dashboard Overview Panel

### 3. **GET /public/stations/critical** → `List[CriticalStation]`
- Queries latest readings, calculates risk scores
- Risk Score = `(current_level - normal_threshold) / (danger_threshold - normal_threshold) * 100`
- Returns top N stations sorted by risk (default limit=3)
- **Used by**: Critical Stations Widget

## Environment Configuration

Set the following in `backend/.env`:

```env
# Database
DATABASE_URL=mysql+pymysql://flood_user:flood_password@localhost:3306/flood_prediction

# Optional: Development logging
ENVIRONMENT=development  # Set to "production" for no SQL echo
```

## Next Steps

1. **Test Database Connection**:
   - Ensure MySQL is running and `flood_prediction` database created
   - Run: `python backend/app/database.py` to verify connection

2. **Create Tables** (if not using migration tool):
   - Execute `database/schema.sql` in your MySQL client

3. **Trigger Initial Ingestion**:
   - Call `POST /admin/ingest` endpoint (requires admin auth)
   - Or run `python -c "from backend.app.services.ingest import ingest_all; ingest_all()"`

4. **Monitor Dashboard**:
   - Query `/public/stations/status` to see ingested data
   - Query `/public/dashboard/summary` for aggregate counts

## Performance Considerations

- **History Table**: Uses indexes on `(station_id, last_updated)` and `scraped_at` for fast time-series queries
- **Latest Table**: Unique constraint on `station_id` ensures single row per station
- **Deduplication**: In-memory check during ingestion prevents duplicate reads; could be optimized with `INSERT IGNORE` or `ON DUPLICATE KEY UPDATE` for large batches
- **Connection Pooling**: SQLAlchemy configured with `pool_pre_ping=True` and `pool_recycle=3600` for stable MySQL connections

## Troubleshooting

| Issue | Solution |
|---|---|
| "Table doesn't exist" | Run `database/schema.sql` in MySQL |
| Duplicate history rows | Check `(station_id, last_updated)` in queries; ingestion deduplicates automatically |
| CSV not found | Verify path: `backend/app/data/latest/water_level_latest.csv` exists |
| NULL water levels | Sentinel values like `-9999.0` or `"No Data"` are converted to NULL by design |
| Slow dashboard queries | Add indexes on `stations.state_code` and `water_level_latest.state_code` if querying by state |

