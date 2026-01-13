from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from datetime import datetime, timedelta
from ..database import get_db
from ..models.schemas import (
    AlertResponse, StationStatus, BasinRisk, CriticalStation
)
from ..models.models import Station, WaterLevelLatest

router = APIRouter(prefix="/public", tags=["Public Dashboard"])

# ============ PUBLIC PAGE 1: Live Flood Intelligence Dashboard ============

@router.get("/alerts/active", response_model=List[AlertResponse])
async def get_active_alerts(db: Session = Depends(get_db)):
    """Get all published flood alerts"""
    # TODO: Fetch from database where is_published=True
    return [
        {
            "id": 1,
            "station_id": "3533401",
            "severity": "WARNING",
            "message": "Water level at Sg. Klang rising rapidly. Monitor closely.",
            "is_published": True,
            "published_at": datetime.now() - timedelta(minutes=30),
            "created_at": datetime.now() - timedelta(hours=1)
        },
        {
            "id": 2,
            "station_id": "3630450",
            "severity": "ALERT",
            "message": "Sg. Selangor approaching alert level. Stay informed.",
            "is_published": True,
            "published_at": datetime.now() - timedelta(hours=2),
            "created_at": datetime.now() - timedelta(hours=3)
        }
    ]

@router.get("/stations/status", response_model=List[StationStatus])
async def get_all_stations_status(db: Session = Depends(get_db)):
    """Get current status of all stations"""
    # Query latest readings from database
    latest_readings = db.query(WaterLevelLatest).all()
    
    if not latest_readings:
        # Fallback to mock data if no data in database
        return [
            {
                "station_id": "3533401",
                "station_name": "Sg. Klang at Sulaiman Bridge",
                "current_level": 3.2,
                "severity": "WARNING",
                "trend": "rising",
                "last_updated": datetime.now(),
                "trust_score": 88.5
            },
            {
                "station_id": "3630450",
                "station_name": "Sg. Selangor at Bestari Jaya",
                "current_level": 2.3,
                "severity": "ALERT",
                "trend": "stable",
                "last_updated": datetime.now(),
                "trust_score": 92.0
            },
            {
                "station_id": "3732441",
                "station_name": "Sg. Langat at Kajang",
                "current_level": 1.5,
                "severity": "NORMAL",
                "trend": "falling",
                "last_updated": datetime.now(),
                "trust_score": 95.0
            }
        ]

    result = []
    for reading in latest_readings:
        # Get station metadata
        station = db.query(Station).filter(Station.station_id == reading.station_id).first()
        if not station:
            continue
        
        # Determine severity based on water level and thresholds
        severity = "NORMAL"
        if reading.water_level >= station.threshold_danger:
            severity = "DANGER"
        elif reading.water_level >= station.threshold_warning:
            severity = "WARNING"
        elif reading.water_level >= station.threshold_alert:
            severity = "ALERT"

        result.append({
            "station_id": reading.station_id,
            "station_name": station.station_name,
            "current_level": float(reading.water_level) if reading.water_level else 0,
            "severity": severity,
            "trend": "stable",  # TODO: calculate from historical data
            "last_updated": reading.last_updated,
            "trust_score": 85.0  # TODO: calculate based on data quality
        })

    return result

@router.get("/dashboard/summary")
async def get_dashboard_summary(db: Session = Depends(get_db)):
    """Get overall flood situation summary"""
    # Query all stations and their latest readings
    all_stations = db.query(Station).all()
    
    if not all_stations:
        # Fallback mock data
        return {
            "total_stations": 150,
            "stations_normal": 120,
            "stations_alert": 20,
            "stations_warning": 8,
            "stations_danger": 2,
            "active_alerts": 10,
            "last_updated": datetime.now()
        }
    
    stations_normal = 0
    stations_alert = 0
    stations_warning = 0
    stations_danger = 0

    for station in all_stations:
        latest = db.query(WaterLevelLatest).filter(WaterLevelLatest.station_id == station.station_id).first()
        if not latest or latest.water_level is None:
            stations_normal += 1
            continue

        if latest.water_level >= station.threshold_danger:
            stations_danger += 1
        elif latest.water_level >= station.threshold_warning:
            stations_warning += 1
        elif latest.water_level >= station.threshold_alert:
            stations_alert += 1
        else:
            stations_normal += 1

    return {
        "total_stations": len(all_stations),
        "stations_normal": stations_normal,
        "stations_alert": stations_alert,
        "stations_warning": stations_warning,
        "stations_danger": stations_danger,
        "active_alerts": stations_danger + stations_warning,  # TODO: count from FloodAlert table
        "last_updated": datetime.now()
    }

# ============ PUBLIC PAGE 2: Flood Risk Timeline Simulator ============

@router.get("/stations/{station_id}/timeline")
async def get_flood_timeline(station_id: str, db: Session = Depends(get_db)):
    """Get AI-powered flood risk timeline for next several hours"""
    
    # TODO: Fetch predictions from database
    # Mock timeline data
    base_time = datetime.now()
    
    return {
        "station_id": station_id,
        "station_name": "Sg. Klang at Sulaiman Bridge",
        "current_level": 3.2,
        "timeline": [
            {
                "hours_ahead": 1,
                "predicted_level": 3.35,
                "severity": "WARNING",
                "probability": 85,
                "timestamp": base_time + timedelta(hours=1)
            },
            {
                "hours_ahead": 3,
                "predicted_level": 3.65,
                "severity": "WARNING",
                "probability": 78,
                "timestamp": base_time + timedelta(hours=3)
            },
            {
                "hours_ahead": 6,
                "predicted_level": 4.1,
                "severity": "DANGER",
                "probability": 65,
                "timestamp": base_time + timedelta(hours=6)
            },
            {
                "hours_ahead": 12,
                "predicted_level": 4.8,
                "severity": "DANGER",
                "probability": 52,
                "timestamp": base_time + timedelta(hours=12)
            }
        ],
        "thresholds": {
            "normal": 1.0,
            "alert": 2.5,
            "warning": 3.5,
            "danger": 4.5
        }
    }

# ============ PUBLIC PAGE 3: Basin Intelligence Comparison ============

@router.get("/basins/risk", response_model=List[BasinRisk])
async def get_basin_risk_comparison(db: Session = Depends(get_db)):
    """Compare flood risk across river basins"""
    # TODO: Calculate from database by grouping stations
    return [
        {
            "basin_name": "Klang Basin",
            "risk_index": 75.5,
            "station_count": 25,
            "critical_stations": 5,
            "trend": "increasing"
        },
        {
            "basin_name": "Selangor Basin",
            "risk_index": 62.3,
            "station_count": 30,
            "critical_stations": 3,
            "trend": "stable"
        },
        {
            "basin_name": "Langat Basin",
            "risk_index": 45.8,
            "station_count": 20,
            "critical_stations": 1,
            "trend": "decreasing"
        },
        {
            "basin_name": "Pahang Basin",
            "risk_index": 38.2,
            "station_count": 35,
            "critical_stations": 2,
            "trend": "stable"
        }
    ]

@router.get("/basins/{basin_name}/stations")
async def get_basin_stations(basin_name: str, db: Session = Depends(get_db)):
    """Get all stations in a specific basin"""
    # TODO: Fetch from database where main_basin = basin_name
    return {
        "basin_name": basin_name,
        "stations": [
            {
                "station_id": "3533401",
                "station_name": "Sg. Klang at Sulaiman Bridge",
                "current_level": 3.2,
                "severity": "WARNING"
            },
            {
                "station_id": "3533402",
                "station_name": "Sg. Klang at Jambatan Kota",
                "current_level": 2.8,
                "severity": "ALERT"
            }
        ]
    }

# ============ PUBLIC PAGE 4: Top 3 Critical Stations ============

@router.get("/stations/critical", response_model=List[CriticalStation])
async def get_critical_stations(limit: int = 3, db: Session = Depends(get_db)):
    """Get top N stations with highest immediate flood risk"""
    # Query latest readings sorted by risk
    latest_readings = db.query(WaterLevelLatest).all()
    
    if not latest_readings:
        # Fallback mock data
        return [
            {
                "station_id": "3533401",
                "station_name": "Sg. Klang at Sulaiman Bridge",
                "current_level": 4.2,
                "danger_level": 4.5,
                "risk_score": 95.5,
                "rate_of_rise": 0.18,
                "severity": "DANGER"
            },
            {
                "station_id": "3630450",
                "station_name": "Sg. Selangor at Bestari Jaya",
                "current_level": 3.7,
                "danger_level": 4.0,
                "risk_score": 88.2,
                "rate_of_rise": 0.12,
                "severity": "WARNING"
            },
            {
                "station_id": "3732441",
                "station_name": "Sg. Langat at Kajang",
                "current_level": 3.4,
                "danger_level": 4.0,
                "risk_score": 82.7,
                "rate_of_rise": 0.08,
                "severity": "WARNING"
            }
        ]

    result = []
    for reading in latest_readings:
        station = db.query(Station).filter(Station.station_id == reading.station_id).first()
        if not station or reading.water_level is None:
            continue
        
        # Calculate risk score: (current_level - normal_level) / (danger_level - normal_level) * 100
        if station.threshold_danger and station.threshold_normal:
            risk_score = ((float(reading.water_level) - float(station.threshold_normal)) / 
                          (float(station.threshold_danger) - float(station.threshold_normal))) * 100
            risk_score = max(0, min(100, risk_score))  # Clamp to 0-100
        else:
            risk_score = 50.0

        # Determine severity
        if reading.water_level >= station.threshold_danger:
            severity = "DANGER"
        elif reading.water_level >= station.threshold_warning:
            severity = "WARNING"
        elif reading.water_level >= station.threshold_alert:
            severity = "ALERT"
        else:
            severity = "NORMAL"

        result.append({
            "station_id": reading.station_id,
            "station_name": station.station_name,
            "current_level": float(reading.water_level),
            "danger_level": float(station.threshold_danger) if station.threshold_danger else 0,
            "risk_score": risk_score,
            "rate_of_rise": 0.0,  # TODO: calculate from history
            "severity": severity
        })

    # Sort by risk_score descending and return top N
    result.sort(key=lambda x: x['risk_score'], reverse=True)
    return result[:limit]

# ============ PUBLIC PAGE 5: Emergency & Awareness ============

@router.get("/emergency/shelters")
async def get_emergency_shelters(state: str = None, district: str = None):
    """Get list of emergency flood shelters"""
    # TODO: Fetch from database
    shelters = [
        {
            "id": 1,
            "name": "Dewan Komuniti Ampang",
            "address": "Jalan Ampang, 68000 Ampang, Selangor",
            "district": "Ampang",
            "state": "Selangor",
            "capacity": 500,
            "contact": "03-4251 1234",
            "facilities": ["Water", "Food", "Medical", "Electricity"],
            "latitude": 3.1478,
            "longitude": 101.7616
        },
        {
            "id": 2,
            "name": "Sekolah Kebangsaan Klang",
            "address": "Jalan Meru, 41050 Klang, Selangor",
            "district": "Klang",
            "state": "Selangor",
            "capacity": 800,
            "contact": "03-3371 2345",
            "facilities": ["Water", "Food", "Medical"],
            "latitude": 3.0738,
            "longitude": 101.5183
        }
    ]
    
    if state:
        shelters = [s for s in shelters if s['state'].lower() == state.lower()]
    if district:
        shelters = [s for s in shelters if s['district'].lower() == district.lower()]
    
    return {"shelters": shelters}

@router.get("/emergency/contacts")
async def get_emergency_contacts():
    """Get emergency contact information"""
    return {
        "contacts": [
            {
                "agency": "Malaysian Civil Defence Force (APM)",
                "phone": "999",
                "hotline": "03-8064 2222",
                "website": "https://www.apm.gov.my"
            },
            {
                "agency": "Department of Irrigation and Drainage (JPS)",
                "phone": "1-800-88-2255",
                "website": "https://www.water.gov.my"
            },
            {
                "agency": "National Disaster Management Agency (NADMA)",
                "phone": "03-8888 0000",
                "hotline": "03-8064 2222",
                "website": "https://www.nadma.gov.my"
            },
            {
                "agency": "Police Emergency",
                "phone": "999"
            },
            {
                "agency": "Fire & Rescue",
                "phone": "994"
            }
        ]
    }

@router.get("/emergency/safety-guidelines")
async def get_safety_guidelines():
    """Get flood safety guidelines and tips"""
    return {
        "before_flood": [
            "Monitor weather forecasts and flood warnings regularly",
            "Prepare emergency kit with essentials (water, food, medications, flashlight)",
            "Identify evacuation routes and nearby shelters",
            "Move valuable items to higher ground",
            "Ensure important documents are waterproofed",
            "Charge mobile phones and power banks"
        ],
        "during_flood": [
            "Follow evacuation orders immediately",
            "Never walk or drive through flood waters",
            "Stay away from power lines and electrical equipment",
            "Move to higher ground if trapped",
            "Call emergency services if in danger",
            "Stay informed through official channels"
        ],
        "after_flood": [
            "Wait for official all-clear before returning home",
            "Check for structural damage before entering buildings",
            "Avoid flood water - it may be contaminated",
            "Document damage for insurance claims",
            "Disinfect and clean affected areas thoroughly",
            "Seek medical attention if injured or unwell"
        ]
    }