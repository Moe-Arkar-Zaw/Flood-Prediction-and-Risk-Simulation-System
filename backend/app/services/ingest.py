import pandas as pd
import os
from datetime import datetime
from decimal import Decimal
from sqlalchemy.orm import Session
from ..database import SessionLocal
from ..models import models

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
DATA_DIR = os.path.join(BASE_DIR, 'data')
LATEST_CSV = os.path.join(DATA_DIR, 'latest', 'water_level_latest.csv')
HISTORY_CSV = os.path.join(DATA_DIR, 'history', 'water_level_history.csv')


def _to_float(v):
    try:
        if v is None:
            return None
        # handle strings like 'No Data' and sentinel values
        if isinstance(v, str):
            v = v.strip()
            if v == '' or v.lower() in ['no data', 'na', 'n/a']:
                return None
        f = float(v)
        if f == -9999.0:
            return None
        return round(f, 2)
    except Exception:
        return None


def _parse_datetime(v):
    if pd.isna(v):
        return None
    # Try multiple formats
    for fmt in ('%d/%m/%Y %H:%M', '%Y-%m-%d %H:%M:%S', '%d/%m/%Y %H:%M:%S'):
        try:
            return datetime.strptime(str(v), fmt)
        except Exception:
            continue
    try:
        return pd.to_datetime(v, dayfirst=True, errors='coerce')
    except Exception:
        return None


def _upsert_station(db: Session, row: dict):
    station_id = row.get('station_id')
    if not station_id or str(station_id).strip() in ['', 'No Data']:
        return None

    station = db.query(models.Station).filter(models.Station.station_id == station_id, models.Station.state_code == row.get('state_code')).first()
    if not station:
        station = models.Station(
            station_id=station_id,
            station_name=row.get('station_name') or '',
            district=row.get('district'),
            main_basin=row.get('main_basin'),
            sub_river_basin=row.get('sub_river_basin'),
            state_code=row.get('state_code') or '',
            threshold_normal=row.get('threshold_normal'),
            threshold_alert=row.get('threshold_alert'),
            threshold_warning=row.get('threshold_warning'),
            threshold_danger=row.get('threshold_danger')
        )
        db.add(station)
    else:
        # update thresholds/metadata
        station.station_name = row.get('station_name') or station.station_name
        station.district = row.get('district') or station.district
        station.main_basin = row.get('main_basin') or station.main_basin
        station.sub_river_basin = row.get('sub_river_basin') or station.sub_river_basin
        station.threshold_normal = row.get('threshold_normal') or station.threshold_normal
        station.threshold_alert = row.get('threshold_alert') or station.threshold_alert
        station.threshold_warning = row.get('threshold_warning') or station.threshold_warning
        station.threshold_danger = row.get('threshold_danger') or station.threshold_danger
    db.flush()
    return station


def _upsert_latest(db: Session, row: dict):
    station_id = row.get('station_id')
    if not station_id:
        return None
    latest = db.query(models.WaterLevelLatest).filter(models.WaterLevelLatest.station_id == station_id).first()
    if not latest:
        latest = models.WaterLevelLatest(
            station_id=station_id,
            water_level=row.get('water_level'),
            last_updated=row.get('last_updated'),
            scraped_at=row.get('scraped_at'),
            state_code=row.get('state_code') or ''
        )
        db.add(latest)
    else:
        latest.water_level = row.get('water_level') or latest.water_level
        latest.last_updated = row.get('last_updated') or latest.last_updated
        latest.scraped_at = row.get('scraped_at') or latest.scraped_at
        latest.state_code = row.get('state_code') or latest.state_code
    db.flush()
    return latest


def _insert_history(db: Session, row: dict):
    station_id = row.get('station_id')
    last_updated = row.get('last_updated')
    if not station_id or not last_updated or row.get('water_level') is None:
        return None
    # avoid duplicate history rows (by station_id + last_updated)
    exists = db.query(models.WaterLevelHistory).filter(models.WaterLevelHistory.station_id == station_id, models.WaterLevelHistory.last_updated == last_updated).first()
    if exists:
        return exists
    history = models.WaterLevelHistory(
        station_id=station_id,
        water_level=row.get('water_level'),
        last_updated=last_updated,
        scraped_at=row.get('scraped_at') or last_updated,
        state_code=row.get('state_code') or '',
        rate_of_rise=row.get('rate_of_rise'),
        distance_to_threshold=row.get('distance_to_threshold'),
        created_at=datetime.utcnow()
    )
    db.add(history)
    db.flush()
    return history


def ingest_latest(db: Session = None, csv_path: str = None):
    close_session = False
    if db is None:
        db = SessionLocal()
        close_session = True

    csv_path = csv_path or LATEST_CSV
    if not os.path.exists(csv_path):
        if close_session:
            db.close()
        return {"success": False, "reason": f"{csv_path} not found"}

    df = pd.read_csv(csv_path)

    # normalize columns expected in CSV
    df = df.rename(columns=lambda c: c.strip())

    count_stations = 0
    count_latest = 0
    count_history = 0

    try:
        for _, r in df.iterrows():
            station_id = r.get('station_id_station_id')
            station_name = r.get('station_name_station_name')
            district = r.get('district_district')
            main_basin = r.get('main_basin_main_basin')
            sub_river_basin = r.get('sub_river_basin_sub_river_basin')
            last_updated = _parse_datetime(r.get('last_updated_last_updated'))
            water_level = _to_float(r.get('water_level_(m)_(graph)_water_level_(m)_(graph)'))
            threshold_normal = _to_float(r.get('threshold_normal'))
            threshold_alert = _to_float(r.get('threshold_alert'))
            threshold_warning = _to_float(r.get('threshold_warning'))
            threshold_danger = _to_float(r.get('threshold_danger'))
            state_code = r.get('state_code')
            scraped_at = _parse_datetime(r.get('scraped_at'))

            row = {
                'station_id': station_id if pd.notna(station_id) else None,
                'station_name': station_name,
                'district': district,
                'main_basin': main_basin,
                'sub_river_basin': sub_river_basin,
                'last_updated': last_updated,
                'water_level': water_level,
                'threshold_normal': threshold_normal,
                'threshold_alert': threshold_alert,
                'threshold_warning': threshold_warning,
                'threshold_danger': threshold_danger,
                'state_code': state_code,
                'scraped_at': scraped_at
            }

            # upsert station metadata only when station_id present
            station = _upsert_station(db, row)
            if station:
                count_stations += 1

            # upsert latest snapshot
            latest = _upsert_latest(db, row)
            if latest:
                count_latest += 1

            # append to history (idempotent)
            hist = _insert_history(db, row)
            if hist:
                count_history += 1

        db.commit()
        return {"success": True, "stations": count_stations, "latest_rows": count_latest, "history_rows": count_history}
    except Exception as e:
        db.rollback()
        return {"success": False, "reason": str(e)}
    finally:
        if close_session:
            db.close()


def ingest_history(db: Session = None, csv_path: str = None):
    close_session = False
    if db is None:
        db = SessionLocal()
        close_session = True

    csv_path = csv_path or HISTORY_CSV
    if not os.path.exists(csv_path):
        if close_session:
            db.close()
        return {"success": False, "reason": f"{csv_path} not found"}

    df = pd.read_csv(csv_path)
    df = df.rename(columns=lambda c: c.strip())

    count_history = 0
    try:
        for _, r in df.iterrows():
            station_id = r.get('station_id_station_id')
            last_updated = _parse_datetime(r.get('last_updated_last_updated'))
            water_level = _to_float(r.get('water_level_(m)_(graph)_water_level_(m)_(graph)'))
            state_code = r.get('state_code')
            scraped_at = _parse_datetime(r.get('scraped_at'))

            row = {
                'station_id': station_id if pd.notna(station_id) else None,
                'last_updated': last_updated,
                'water_level': water_level,
                'state_code': state_code,
                'scraped_at': scraped_at
            }

            hist = _insert_history(db, row)
            if hist:
                count_history += 1

        db.commit()
        return {"success": True, "history_rows": count_history}
    except Exception as e:
        db.rollback()
        return {"success": False, "reason": str(e)}
    finally:
        if close_session:
            db.close()


def ingest_all(db: Session = None):
    """Convenience method to ingest latest first then history."""
    close_session = False
    if db is None:
        db = SessionLocal()
        close_session = True

    try:
        res_latest = ingest_latest(db=db)
        res_history = ingest_history(db=db)
        result = {
            'latest': res_latest,
            'history': res_history
        }
        return result
    finally:
        if close_session:
            db.close()
