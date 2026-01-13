from sqlalchemy import Column, Integer, BigInteger, String, DECIMAL, DateTime, TIMESTAMP, Enum, Boolean, UniqueConstraint, Index
from sqlalchemy.ext.declarative import declared_attr
from ..database import Base
import enum

class SeverityEnum(enum.Enum):
    NORMAL = "NORMAL"
    ALERT = "ALERT"
    WARNING = "WARNING"
    DANGER = "DANGER"


class Station(Base):
    __tablename__ = "stations"

    id = Column(Integer, primary_key=True, autoincrement=True)
    station_id = Column(String(32), nullable=False)
    station_name = Column(String(255), nullable=False)
    district = Column(String(100), nullable=True)
    main_basin = Column(String(100), nullable=True)
    sub_river_basin = Column(String(100), nullable=True)
    state_code = Column(String(3), nullable=False)

    threshold_normal = Column(DECIMAL(6, 2), nullable=True)
    threshold_alert = Column(DECIMAL(6, 2), nullable=True)
    threshold_warning = Column(DECIMAL(6, 2), nullable=True)
    threshold_danger = Column(DECIMAL(6, 2), nullable=True)

    __table_args__ = (
        UniqueConstraint('station_id', 'state_code', name='uq_station'),
        Index('idx_state', 'state_code'),
        Index('idx_basin', 'main_basin')
    )


class WaterLevelHistory(Base):
    __tablename__ = "water_level_history"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    station_id = Column(String(32), nullable=False)
    water_level = Column(DECIMAL(7, 2), nullable=False)
    last_updated = Column(DateTime, nullable=False)
    scraped_at = Column(DateTime, nullable=False)
    state_code = Column(String(3), nullable=False)

    rate_of_rise = Column(DECIMAL(6, 2), nullable=True)
    distance_to_threshold = Column(DECIMAL(6, 2), nullable=True)

    created_at = Column(TIMESTAMP, nullable=False)

    __table_args__ = (
        Index('idx_station_time', 'station_id', 'last_updated'),
        Index('idx_scraped_time', 'scraped_at'),
        Index('idx_state_time', 'state_code', 'last_updated')
    )


class WaterLevelLatest(Base):
    __tablename__ = "water_level_latest"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    station_id = Column(String(32), nullable=False)
    water_level = Column(DECIMAL(7, 2), nullable=False)
    last_updated = Column(DateTime, nullable=False)
    scraped_at = Column(DateTime, nullable=False)
    state_code = Column(String(3), nullable=False)

    __table_args__ = (
        UniqueConstraint('station_id', name='uq_station_latest'),
        Index('idx_state', 'state_code'),
    )


class FloodAlert(Base):
    __tablename__ = "flood_alerts"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    station_id = Column(String(32), nullable=False)
    alert_level = Column(Enum(SeverityEnum), nullable=False)
    water_level = Column(DECIMAL(7, 2), nullable=False)
    triggered_at = Column(DateTime, nullable=False)

    model_version = Column(String(50), nullable=True)
    is_ai_generated = Column(Boolean, default=False)

    __table_args__ = (
        Index('idx_station_alert', 'station_id', 'triggered_at'),
    )
