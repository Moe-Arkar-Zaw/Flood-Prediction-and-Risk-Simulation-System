from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from ..utils.helpers import calculate_trust_score
import logging

logger = logging.getLogger(__name__)

class DataValidator:
    """Validates incoming water level data and calculates trust scores"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def validate_reading(
        self,
        station_id: str,
        water_level: float,
        timestamp: datetime,
        thresholds: Dict[str, float],
        previous_readings: List[Dict]
    ) -> Dict:
        """
        Validate a single water level reading
        
        Args:
            station_id: Station identifier
            water_level: Current water level in meters
            timestamp: Reading timestamp
            thresholds: Dict with normal, alert, warning, danger levels
            previous_readings: List of recent readings for comparison
        
        Returns:
            Dict with validation results and trust score
        """
        
        # Check 1: Timestamp freshness (within last 2 hours)
        now = datetime.now()
        time_diff = (now - timestamp).total_seconds() / 3600
        is_recent = time_diff <= 2
        
        # Check 2: Value within physical range (0-20 meters for most rivers)
        is_within_range = 0 <= water_level <= 20
        
        # Check 3: Sudden abnormal jump detection
        has_sudden_jump = False
        if previous_readings and len(previous_readings) > 0:
            latest_previous = previous_readings[0]['water_level']
            jump_threshold = 2.0  # 2 meters sudden change
            if abs(water_level - latest_previous) > jump_threshold:
                has_sudden_jump = True
                logger.warning(
                    f"Sudden jump detected at {station_id}: "
                    f"{latest_previous}m -> {water_level}m"
                )
        
        # Check 4: Data completeness (% of expected readings in last 24h)
        expected_readings = 24  # Hourly readings
        actual_readings = len(previous_readings)
        data_completeness = min(100, (actual_readings / expected_readings) * 100)
        
        # Calculate trust score
        trust_score = calculate_trust_score(
            is_recent=is_recent,
            has_sudden_jump=has_sudden_jump,
            is_within_range=is_within_range,
            data_completeness=data_completeness
        )
        
        return {
            'is_valid': is_recent and is_within_range and not has_sudden_jump,
            'trust_score': trust_score,
            'validation_flags': {
                'is_recent': is_recent,
                'is_within_range': is_within_range,
                'has_sudden_jump': has_sudden_jump,
                'data_completeness': data_completeness
            },
            'timestamp_age_hours': time_diff
        }
    
    def validate_batch(
        self,
        readings: List[Dict],
        station_thresholds: Dict[str, Dict]
    ) -> List[Dict]:
        """
        Validate multiple readings
        
        Args:
            readings: List of reading dicts
            station_thresholds: Dict mapping station_id to threshold dict
        
        Returns:
            List of readings with validation results
        """
        validated = []
        
        for reading in readings:
            station_id = reading['station_id']
            thresholds = station_thresholds.get(station_id, {})
            
            # Get previous readings from database
            # This is a placeholder - implement actual DB query
            previous_readings = []
            
            validation = self.validate_reading(
                station_id=station_id,
                water_level=reading['water_level'],
                timestamp=reading['timestamp'],
                thresholds=thresholds,
                previous_readings=previous_readings
            )
            
            reading['validation'] = validation
            validated.append(reading)
        
        logger.info(f"Validated {len(validated)} readings")
        return validated