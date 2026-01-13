from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List

# Auth Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

# Station Schemas
class StationBase(BaseModel):
    station_id: str
    station_name: str
    river_name: str
    district: str
    state: str
    main_basin: str
    sub_basin: str
    normal_level: float
    alert_level: float
    warning_level: float
    danger_level: float
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class StationResponse(StationBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# Water Level Reading Schemas
class WaterLevelReading(BaseModel):
    station_id: str
    water_level: float
    timestamp: datetime
    sensor_trust_score: Optional[float] = None
    is_validated: bool = False

class WaterLevelResponse(WaterLevelReading):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# Prediction Schemas
class PredictionRequest(BaseModel):
    station_id: str

class PredictionResponse(BaseModel):
    id: int
    station_id: str
    predicted_level: float
    predicted_severity: str
    confidence_score: float
    prediction_timestamp: datetime
    features_used: Optional[dict] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

# Explanation Schemas
class ExplanationResponse(BaseModel):
    id: int
    prediction_id: int
    feature_importance: dict
    explanation_text: str
    created_at: datetime
    
    class Config:
        from_attributes = True

# Alert Schemas
class AlertCreate(BaseModel):
    station_id: str
    severity: str
    message: str

class AlertUpdate(BaseModel):
    message: str
    is_published: bool

class AlertResponse(BaseModel):
    id: int
    station_id: str
    severity: str
    message: str
    is_published: bool
    published_at: Optional[datetime] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

# Dashboard Schemas
class StationStatus(BaseModel):
    station_id: str
    station_name: str
    current_level: float
    severity: str
    trend: str
    last_updated: datetime
    trust_score: Optional[float] = None

class BasinRisk(BaseModel):
    basin_name: str
    risk_index: float
    station_count: int
    critical_stations: int
    trend: str

class CriticalStation(BaseModel):
    station_id: str
    station_name: str
    current_level: float
    danger_level: float
    risk_score: float
    rate_of_rise: float
    severity: str
