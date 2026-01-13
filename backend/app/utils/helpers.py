from datetime import datetime
from typing import Optional

def calculate_severity(water_level: float, normal: float, alert: float, warning: float, danger: float) -> str:
    """Calculate flood severity based on water level and thresholds"""
    if water_level >= danger:
        return "DANGER"
    elif water_level >= warning:
        return "WARNING"
    elif water_level >= alert:
        return "ALERT"
    else:
        return "NORMAL"

def calculate_trust_score(
    is_recent: bool,
    has_sudden_jump: bool,
    is_within_range: bool,
    data_completeness: float
) -> float:
    """
    Calculate sensor trust score (0-100)
    
    Args:
        is_recent: Data timestamp is within expected window
        has_sudden_jump: Abnormal spike detected
        is_within_range: Value within expected physical range
        data_completeness: Percentage of recent readings available
    
    Returns:
        Trust score from 0 to 100
    """
    score = 100.0
    
    if not is_recent:
        score -= 30
    if has_sudden_jump:
        score -= 25
    if not is_within_range:
        score -= 35
    
    # Factor in data completeness
    score = score * (data_completeness / 100.0)
    
    return max(0.0, min(100.0, score))

def get_trust_category(score: float) -> str:
    """Convert trust score to category"""
    if score >= 80:
        return "high"
    elif score >= 50:
        return "medium"
    else:
        return "low"

def calculate_trend(current: float, previous: Optional[float]) -> str:
    """Calculate trend direction"""
    if previous is None:
        return "stable"
    
    diff = current - previous
    threshold = 0.05  # 5cm threshold
    
    if diff > threshold:
        return "rising"
    elif diff < -threshold:
        return "falling"
    else:
        return "stable"

def format_timestamp(dt: datetime) -> str:
    """Format datetime for display"""
    return dt.strftime("%Y-%m-%d %H:%M:%S")

def calculate_rate_of_rise(levels: list, timestamps: list) -> float:
    """
    Calculate rate of water level rise in meters per hour
    
    Args:
        levels: List of water levels (most recent first)
        timestamps: List of corresponding timestamps
    
    Returns:
        Rate of rise in m/hour
    """
    if len(levels) < 2 or len(timestamps) < 2:
        return 0.0
    
    level_diff = levels[0] - levels[-1]
    time_diff = (timestamps[0] - timestamps[-1]).total_seconds() / 3600  # Convert to hours
    
    if time_diff <= 0:
        return 0.0
    
    return level_diff / time_diff