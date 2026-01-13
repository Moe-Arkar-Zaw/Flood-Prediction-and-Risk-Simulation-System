import logging
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
from .scraper import run_hourly_scraper
from .ingest import ingest_all
from ..config import settings
from ..database import SessionLocal

logger = logging.getLogger(__name__)
scheduler = BackgroundScheduler()

def scheduled_scraper_task():
    """Scheduled task to run hourly scraper"""
    try:
        logger.info("🌐 Starting scheduled scraper...")
        run_hourly_scraper()
        logger.info("✅ Scheduled scraper completed")
    except Exception as e:
        logger.error(f"❌ Scheduled scraper failed: {str(e)}")

def scheduled_ingest_task():
    """Scheduled task to ingest latest data (only if enabled)"""
    if not settings.ENABLE_SCHEDULER:
        logger.debug("Ingestion scheduler disabled, skipping...")
        return
    
    try:
        logger.info("💾 Starting scheduled data ingestion...")
        db = SessionLocal()
        ingest_all(db)
        db.close()
        logger.info("✅ Scheduled ingestion completed")
    except Exception as e:
        logger.error(f"❌ Scheduled ingestion failed: {str(e)}")

def start_scheduler():
    """Start background scheduler for scraping and ingestion"""
    try:
        # Add scraper job (always runs - every X minutes)
        scheduler.add_job(
            scheduled_scraper_task,
            trigger=IntervalTrigger(minutes=settings.SCRAPER_INTERVAL_MINUTES),
            id="hourly_scraper",
            name="Hourly Web Scraper",
            replace_existing=True
        )
        
        # Add ingestion job (only if scheduler enabled - every hour)
        if settings.ENABLE_SCHEDULER:
            scheduler.add_job(
                scheduled_ingest_task,
                trigger=IntervalTrigger(minutes=60),  # Ingest every hour
                id="hourly_ingestion",
                name="Hourly Data Ingestion",
                replace_existing=True
            )
        
        scheduler.start()
        logger.info(f"✅ Scheduler started with {len(scheduler.get_jobs())} jobs")
        for job in scheduler.get_jobs():
            logger.info(f"   - {job.name} (id: {job.id})")
    except Exception as e:
        logger.error(f"❌ Failed to start scheduler: {str(e)}")

def stop_scheduler():
    """Stop background scheduler"""
    try:
        if scheduler.running:
            scheduler.shutdown()
            logger.info("✅ Scheduler stopped")
    except Exception as e:
        logger.error(f"❌ Failed to stop scheduler: {str(e)}")
