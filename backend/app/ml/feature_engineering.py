"""
Feature Engineering Module

This module contains functions for transforming raw water level data
into features suitable for machine learning models.
"""

import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import List, Dict

def create_time_features(df: pd.DataFrame, timestamp_col: str = 'timestamp') -> pd.DataFrame:
    """
    Create time-based features from timestamp
    
    Args:
        df: DataFrame with timestamp column
        timestamp_col: Name of timestamp column
    
    Returns:
        DataFrame with additional time features
    """
    df = df.copy()
    df['hour'] = df[timestamp_col].dt.hour
    df['day_of_week'] = df[timestamp_col].dt.dayofweek
    df['month'] = df[timestamp_col].dt.month
    df['is_weekend'] = df[timestamp_col].dt.dayofweek.isin([5, 6]).astype(int)
    
    return df

def create_lag_features(df: pd.DataFrame, value_col: str, lags: List[int]) -> pd.DataFrame:
    """
    Create lagged features for time series
    
    Args:
        df: DataFrame with time series data
        value_col: Column to create lags for
        lags: List of lag periods (e.g., [1, 3, 6, 12, 24])
    
    Returns:
        DataFrame with lag features
    """
    df = df.copy()
    for lag in lags:
        df[f'{value_col}_lag_{lag}'] = df[value_col].shift(lag)
    
    return df

def create_rolling_features(
    df: pd.DataFrame,
    value_col: str,
    windows: List[int]
) -> pd.DataFrame:
    """
    Create rolling window statistics
    
    Args:
        df: DataFrame with time series data
        value_col: Column to calculate statistics for
        windows: List of window sizes in hours
    
    Returns:
        DataFrame with rolling features
    """
    df = df.copy()
    for window in windows:
        df[f'{value_col}_mean_{window}h'] = df[value_col].rolling(window).mean()
        df[f'{value_col}_std_{window}h'] = df[value_col].rolling(window).std()
        df[f'{value_col}_min_{window}h'] = df[value_col].rolling(window).min()
        df[f'{value_col}_max_{window}h'] = df[value_col].rolling(window).max()
    
    return df

def create_rate_features(df: pd.DataFrame, value_col: str) -> pd.DataFrame:
    """
    Create rate of change features
    
    Args:
        df: DataFrame with time series data
        value_col: Column to calculate rates for
    
    Returns:
        DataFrame with rate features
    """
    df = df.copy()
    
    # First derivative (rate of change)
    df[f'{value_col}_diff_1h'] = df[value_col].diff(1)
    df[f'{value_col}_diff_3h'] = df[value_col].diff(3)
    df[f'{value_col}_diff_6h'] = df[value_col].diff(6)
    
    # Second derivative (acceleration)
    df[f'{value_col}_diff2_1h'] = df[f'{value_col}_diff_1h'].diff(1)
    
    return df

def create_threshold_features(
    df: pd.DataFrame,
    value_col: str,
    thresholds: Dict[str, float]
) -> pd.DataFrame:
    """
    Create features based on threshold distances
    
    Args:
        df: DataFrame with water level data
        value_col: Column name for water level
        thresholds: Dict with normal, alert, warning, danger levels
    
    Returns:
        DataFrame with threshold-based features
    """
    df = df.copy()
    
    df['distance_to_normal'] = thresholds['normal_level'] - df[value_col]
    df['distance_to_alert'] = thresholds['alert_level'] - df[value_col]
    df['distance_to_warning'] = thresholds['warning_level'] - df[value_col]
    df['distance_to_danger'] = thresholds['danger_level'] - df[value_col]
    
    # Binary indicators
    df['above_normal'] = (df[value_col] >= thresholds['normal_level']).astype(int)
    df['above_alert'] = (df[value_col] >= thresholds['alert_level']).astype(int)
    df['above_warning'] = (df[value_col] >= thresholds['warning_level']).astype(int)
    df['above_danger'] = (df[value_col] >= thresholds['danger_level']).astype(int)
    
    return df

def prepare_features_for_training(
    df: pd.DataFrame,
    target_col: str = 'water_level',
    thresholds: Dict[str, float] = None
) -> pd.DataFrame:
    """
    Complete feature engineering pipeline
    
    Args:
        df: Raw DataFrame with timestamp and water_level
        target_col: Target variable column name
        thresholds: Threshold levels dict
    
    Returns:
        DataFrame with all engineered features
    """
    df = df.copy()
    df = df.sort_values('timestamp')
    
    # Time features
    df = create_time_features(df)
    
    # Lag features
    df = create_lag_features(df, target_col, [1, 3, 6, 12, 24])
    
    # Rolling statistics
    df = create_rolling_features(df, target_col, [3, 6, 12, 24])
    
    # Rate of change
    df = create_rate_features(df, target_col)
    
    # Threshold-based features
    if thresholds:
        df = create_threshold_features(df, target_col, thresholds)
    
    # Drop rows with NaN values from feature engineering
    df = df.dropna()
    
    return df