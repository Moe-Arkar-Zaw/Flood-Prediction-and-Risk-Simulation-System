from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timedelta
from ..database import get_db
from ..models.schemas import (
    StationResponse, WaterLevelResponse, PredictionResponse,
    ExplanationResponse, AlertCreate, AlertUpdate, AlertResponse,
    PredictionRequest, StationStatus
)
from ..services.scraper import run_hourly_scraper
from ..services.validator import DataValidator
from ..services.predictor import FloodPredictor
from ..services.explainer import AIExplainer
from ..utils.auth import get_admin_user
from ..config import settings

router = APIRouter(prefix="/admin", tags=["Admin Panel"], dependencies=[Depends(get_admin_user)])

# ============ ADMIN PAGE 1: Station Data Monitoring ============

@router.get("/stations", response_model=List[StationResponse])
async def get_all_stations(db: Session = Depends(get_db)):
    """Get all monitored flood stations"""
    # TODO: Fetch from database
    # For now, return mock data
    return [
        {
            "id": 1,
            "station_id": "3533401",
            "station_name": "Sg. Klang at Sulaiman Bridge",
            "river_name": "Sg. Klang",
            "district": "Kuala Lumpur",
            "state": "W.P. Kuala Lumpur",
            "main_basin": "Langat",
            "sub_basin": "Klang",
            "normal_level": 1.0,
            "alert_level": 2.5,
            "warning_level": 3.5,
            "danger_level": 4.5,
            "latitude": 3.1390,
            "longitude": 101.6869,
            "created_at": datetime.now()
        },
        {
            "id": 2,
            "station_id": "3630450",
            "station_name": "Sg. Selangor at Bestari Jaya",
            "river_name": "Sg. Selangor",
            "district": "Kuala Selangor",
            "state": "Selangor",
            "main_basin": "Selangor",
            "sub_basin": "Selangor",
            "normal_level": 0.8,
            "alert_level": 2.0,
            "warning_level": 3.0,
            "danger_level": 4.0,
            "latitude": 3.6098,
            "longitude": 101.2477,
            "created_at": datetime.now()
        }
    ]

@router.get("/stations/{station_id}/latest", response_model=StationStatus)
async def get_latest_station_data(station_id: str, db: Session = Depends(get_db)):
    """Get latest water level reading for a station with trust score"""
    # TODO: Fetch from database
    # Mock data
    return {
        "station_id": station_id,
        "station_name": "Sg. Klang at Sulaiman Bridge",
        "current_level": 2.8,
        "severity": "ALERT",
        "trend": "rising",
        "last_updated": datetime.now(),
        "trust_score": 85.5
    }

@router.post("/stations/scrape")
async def trigger_manual_scrape(db: Session = Depends(get_db)):
    """Manually trigger data scraping for all stations"""
    try:
        run_hourly_scraper()
        return {
            "message": "Scraping completed successfully",
            "timestamp": datetime.now()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ============ ADMIN PAGE 2: AI Flood Prediction ============

@router.post("/predict", response_model=PredictionResponse)
async def run_prediction(request: PredictionRequest, db: Session = Depends(get_db)):
    """Run AI flood prediction for a station"""
    
    predictor = FloodPredictor()
    
    # Get historical readings (mock data)
    readings = [
        {"water_level": 2.8, "timestamp": datetime.now()},
        {"water_level": 2.6, "timestamp": datetime.now() - timedelta(hours=1)},
        {"water_level": 2.4, "timestamp": datetime.now() - timedelta(hours=2)},
    ]
    
    # Get thresholds
    thresholds = {
        'normal_level': 1.0,
        'alert_level': 2.5,
        'warning_level': 3.5,
        'danger_level': 4.5
    }
    
    # Generate prediction
    prediction = predictor.predict(request.station_id, readings, thresholds)
    
    # Save to database (TODO)
    return {
        "id": 1,
        "station_id": prediction['station_id'],
        "predicted_level": prediction['predicted_level'],
        "predicted_severity": prediction['predicted_severity'],
        "confidence_score": prediction['confidence_score'],
        "prediction_timestamp": prediction['prediction_timestamp'],
        "features_used": prediction['features_used'],
        "created_at": datetime.now()
    }

@router.get("/predictions/{station_id}/timeline")
async def get_prediction_timeline(station_id: str, db: Session = Depends(get_db)):
    """Get multi-horizon prediction timeline for a station"""
    
    predictor = FloodPredictor()
    
    # Mock historical data
    readings = [
        {"water_level": 2.8, "timestamp": datetime.now()},
        {"water_level": 2.6, "timestamp": datetime.now() - timedelta(hours=1)},
        {"water_level": 2.4, "timestamp": datetime.now() - timedelta(hours=2)},
    ]
    
    thresholds = {
        'normal_level': 1.0,
        'alert_level': 2.5,
        'warning_level': 3.5,
        'danger_level': 4.5
    }
    
    # Generate timeline predictions
    timeline = predictor.predict_timeline(station_id, readings, thresholds, [1, 3, 6, 12])
    
    return {
        "station_id": station_id,
        "predictions": timeline,
        "generated_at": datetime.now()
    }

# ============ ADMIN PAGE 3: AI Explanation (XAI) ============

@router.get("/predictions/{prediction_id}/explain", response_model=ExplanationResponse)
async def explain_prediction(prediction_id: int, db: Session = Depends(get_db)):
    """Get AI explanation for a prediction"""
    
    # Get prediction from database (mock)
    prediction = {
        'station_id': '3533401',
        'predicted_level': 3.2,
        'predicted_severity': 'WARNING',
        'confidence_score': 78,
        'prediction_horizon_hours': 6,
        'features_used': {
            'current_level': 2.8,
            'rate_of_rise': 0.1,
            'distance_to_danger': 1.7,
            'mean_24h': 2.5,
            'std_24h': 0.3,
            'trend_3h': 0.4,
            'trend_6h': 0.8,
            'current_severity': 'ALERT'
        }
    }
    
    # Generate explanation
    explainer = AIExplainer()
    explanation = explainer.explain_prediction(prediction)
    
    return {
        "id": 1,
        "prediction_id": prediction_id,
        "feature_importance": explanation['feature_importance'],
        "explanation_text": explanation['explanation_text'],
        "created_at": datetime.now()
    }

# ============ ADMIN PAGE 4: Alert Review & Publishing ============

@router.post("/alerts", response_model=AlertResponse)
async def create_alert(alert: AlertCreate, db: Session = Depends(get_db)):
    """Create a new flood alert (unpublished)"""
    # TODO: Save to database
    return {
        "id": 1,
        "station_id": alert.station_id,
        "severity": alert.severity,
        "message": alert.message,
        "is_published": False,
        "published_at": None,
        "created_at": datetime.now()
    }

@router.put("/alerts/{alert_id}", response_model=AlertResponse)
async def update_alert(alert_id: int, alert_update: AlertUpdate, db: Session = Depends(get_db)):
    """Update and optionally publish an alert"""
    # TODO: Update in database
    return {
        "id": alert_id,
        "station_id": "3533401",
        "severity": "WARNING",
        "message": alert_update.message,
        "is_published": alert_update.is_published,
        "published_at": datetime.now() if alert_update.is_published else None,
        "created_at": datetime.now()
    }

@router.get("/alerts", response_model=List[AlertResponse])
async def get_all_alerts(published_only: bool = False, db: Session = Depends(get_db)):
    """Get all alerts (filtered by published status)"""
    # TODO: Fetch from database
    return [
        {
            "id": 1,
            "station_id": "3533401",
            "severity": "WARNING",
            "message": "Water level rising rapidly. Monitor closely.",
            "is_published": True,
            "published_at": datetime.now(),
            "created_at": datetime.now()
        }
    ]

@router.post("/alerts/{alert_id}/generate-message")
async def generate_alert_message(alert_id: int, db: Session = Depends(get_db)):
    """Use LLM to generate alert message based on prediction"""
    
    explainer = AIExplainer()
    
    # Get prediction data (mock)
    prediction = {
        'station_id': '3533401',
        'predicted_level': 3.8,
        'predicted_severity': 'WARNING',
        'confidence_score': 82,
        'prediction_horizon_hours': 6,
        'features_used': {
            'current_level': 3.2,
            'rate_of_rise': 0.15,
            'distance_to_danger': 0.7,
            'current_severity': 'WARNING'
        }
    }
    
    # Generate message
    prompt = f"""Generate a concise flood alert message for the public based on this prediction:

Station: Sg. Klang at Sulaiman Bridge
Predicted Level: {prediction['predicted_level']}m
Severity: {prediction['predicted_severity']}
Time Horizon: {prediction['prediction_horizon_hours']} hours

Keep it clear, actionable, and under 150 characters."""
    
    try:
        response = explainer.model.generate_content(prompt)
        message = response.text.strip()
    except:
        message = f"{prediction['predicted_severity']}: Water level may reach {prediction['predicted_level']}m in {prediction['prediction_horizon_hours']} hours. Stay alert."
    
    return {
        "alert_id": alert_id,
        "generated_message": message
    }