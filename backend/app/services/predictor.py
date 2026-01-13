from datetime import datetime, timedelta
from typing import Dict, List
import numpy as np
from ..utils.helpers import calculate_severity
import logging

logger = logging.getLogger(__name__)

class FloodPredictor:
    """AI-based flood prediction service"""
    
    def __init__(self):
        self.model = None  # Placeholder for ML model
        # In production, load trained model here
        # from ..ml.model import load_model
        # self.model = load_model()
    
    def engineer_features(
        self,
        readings: List[Dict],
        thresholds: Dict[str, float]
    ) -> Dict:
        """
        Engineer features from historical readings
        
        Args:
            readings: List of historical water level readings (sorted by time desc)
            thresholds: Dict with normal, alert, warning, danger levels
        
        Returns:
            Dict of engineered features
        """
        if not readings:
            return {}
        
        levels = [r['water_level'] for r in readings]
        timestamps = [r['timestamp'] for r in readings]
        
        current_level = levels[0]
        
        # Feature 1: Rate of rise (m/hour)
        if len(levels) >= 2:
            time_diff = (timestamps[0] - timestamps[1]).total_seconds() / 3600
            rate_of_rise = (levels[0] - levels[1]) / time_diff if time_diff > 0 else 0
        else:
            rate_of_rise = 0
        
        # Feature 2: Distance to each threshold
        distance_to_alert = thresholds['alert_level'] - current_level
        distance_to_warning = thresholds['warning_level'] - current_level
        distance_to_danger = thresholds['danger_level'] - current_level
        
        # Feature 3: Statistical features
        mean_24h = np.mean(levels) if levels else current_level
        std_24h = np.std(levels) if len(levels) > 1 else 0
        max_24h = max(levels) if levels else current_level
        
        # Feature 4: Trend indicators
        if len(levels) >= 3:
            trend_3h = levels[0] - levels[2]
            trend_6h = levels[0] - levels[min(5, len(levels)-1)]
        else:
            trend_3h = 0
            trend_6h = 0
        
        # Feature 5: Current severity
        current_severity = calculate_severity(
            current_level,
            thresholds['normal_level'],
            thresholds['alert_level'],
            thresholds['warning_level'],
            thresholds['danger_level']
        )
        
        return {
            'current_level': current_level,
            'rate_of_rise': rate_of_rise,
            'distance_to_alert': distance_to_alert,
            'distance_to_warning': distance_to_warning,
            'distance_to_danger': distance_to_danger,
            'mean_24h': mean_24h,
            'std_24h': std_24h,
            'max_24h': max_24h,
            'trend_3h': trend_3h,
            'trend_6h': trend_6h,
            'current_severity': current_severity
        }
    
    def predict(
        self,
        station_id: str,
        readings: List[Dict],
        thresholds: Dict[str, float],
        hours_ahead: int = 6
    ) -> Dict:
        """
        Generate flood prediction
        
        Args:
            station_id: Station identifier
            readings: Historical readings
            thresholds: Threshold levels
            hours_ahead: Prediction horizon in hours
        
        Returns:
            Dict with prediction results
        """
        
        # Engineer features
        features = self.engineer_features(readings, thresholds)
        
        # TODO: Use actual ML model for prediction
        # For now, use simple heuristic
        current_level = features.get('current_level', 0)
        rate_of_rise = features.get('rate_of_rise', 0)
        
        # Simple linear extrapolation
        predicted_level = current_level + (rate_of_rise * hours_ahead)
        
        # Calculate predicted severity
        predicted_severity = calculate_severity(
            predicted_level,
            thresholds['normal_level'],
            thresholds['alert_level'],
            thresholds['warning_level'],
            thresholds['danger_level']
        )
        
        # Calculate confidence score (0-100)
        # In production, this would come from the model
        base_confidence = 70
        if rate_of_rise > 0.5:  # High rate of change reduces confidence
            confidence = base_confidence - 20
        else:
            confidence = base_confidence
        
        return {
            'station_id': station_id,
            'predicted_level': round(predicted_level, 2),
            'predicted_severity': predicted_severity,
            'confidence_score': confidence,
            'prediction_timestamp': datetime.now(),
            'prediction_horizon_hours': hours_ahead,
            'features_used': features
        }
    
    def predict_timeline(
        self,
        station_id: str,
        readings: List[Dict],
        thresholds: Dict[str, float],
        horizons: List[int] = [1, 3, 6, 12]
    ) -> List[Dict]:
        """
        Generate predictions for multiple time horizons
        
        Args:
            station_id: Station identifier
            readings: Historical readings
            thresholds: Threshold levels
            horizons: List of hours ahead to predict
        
        Returns:
            List of prediction dicts for each horizon
        """
        predictions = []
        
        for hours in horizons:
            pred = self.predict(station_id, readings, thresholds, hours)
            predictions.append(pred)
        
        return predictions