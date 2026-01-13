"""
scraper_engine.py
-----------------
Hourly scraper for Public InfoBanjir water-level data.

Outputs:
1) Latest snapshot CSV (overwrite)
2) History CSV (append-only)

Designed for:
- AI training
- Flood trend analysis
- Admin monitoring
"""

import os
import time
import logging
from datetime import datetime
from io import StringIO

import requests
import pandas as pd

# ======================
# CONFIGURATION
# ======================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATA_DIR = os.path.abspath(os.path.join(BASE_DIR, "../data"))
LATEST_DIR = os.path.join(DATA_DIR, "latest")
HISTORY_DIR = os.path.join(DATA_DIR, "history")
LOG_DIR = os.path.abspath(os.path.join(BASE_DIR, "../logs"))

os.makedirs(LATEST_DIR, exist_ok=True)
os.makedirs(HISTORY_DIR, exist_ok=True)
os.makedirs(LOG_DIR, exist_ok=True)

LOG_FILE = os.path.join(LOG_DIR, "scraper.log")

logging.basicConfig(
    filename=LOG_FILE,
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)

SCRAPER_URL = (
    "https://publicinfobanjir.water.gov.my/"
    "aras-air/data-paras-air/aras-air-data/"
)

STATE_CODES = ["KDH", "PRK", "SEL", "JHR", "PHG"]

HEADERS = {
    "User-Agent": "Mozilla/5.0",
    "Accept-Language": "en-US,en;q=0.9"
}

TIMEOUT = 30
RETRIES = 3
RETRY_SLEEP = 2


# ======================
# HELPER FUNCTIONS
# ======================

def current_utc() -> str:
    return datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")


def normalize_columns(columns) -> list:
    """
    Handles both string and MultiIndex (tuple) columns
    """
    normalized = []

    for col in columns:
        if isinstance(col, tuple):
            col = "_".join(str(c) for c in col if c)
        col = (
            str(col)
            .strip()
            .lower()
            .replace(" ", "_")
            .replace("-", "_")
        )
        normalized.append(col)

    return normalized


# ======================
# SCRAPER CORE
# ======================

def fetch_state_data(state_code: str) -> pd.DataFrame:
    params = {
        "state": state_code,
        "district": "ALL",
        "station": "ALL",
        "lang": "en"
    }

    for attempt in range(1, RETRIES + 1):
        try:
            response = requests.get(
                SCRAPER_URL,
                params=params,
                headers=HEADERS,
                timeout=TIMEOUT
            )
            response.raise_for_status()

            tables = pd.read_html(StringIO(response.text))
            if not tables:
                raise ValueError("No tables found on page")

            df = tables[0]
            df.columns = normalize_columns(df.columns)

            df["state_code"] = state_code
            df["scraped_at"] = current_utc()

            logging.info(
                f"{state_code} scraped successfully "
                f"({len(df)} rows)"
            )

            return df

        except Exception as e:
            logging.warning(
                f"{state_code} attempt {attempt} failed: {e}"
            )
            time.sleep(RETRY_SLEEP)

    logging.error(f"Failed to fetch data for state {state_code}")
    return pd.DataFrame()


# ======================
# MAIN PIPELINE
# ======================

def run_hourly_scraper():
    logging.info("Hourly scraping started")

    all_states = []

    for state in STATE_CODES:
        df = fetch_state_data(state)
        if not df.empty:
            all_states.append(df)

    if not all_states:
        logging.error("No data collected in this run")
        return

    final_df = pd.concat(all_states, ignore_index=True)

    # -------- Save LATEST (overwrite)
    latest_path = os.path.join(LATEST_DIR, "water_level_latest.csv")
    final_df.to_csv(latest_path, index=False)

    # -------- Save HISTORY (append)
    history_path = os.path.join(HISTORY_DIR, "water_level_history.csv")
    header_needed = not os.path.exists(history_path)
    final_df.to_csv(
        history_path,
        mode="a",
        header=header_needed,
        index=False
    )

    logging.info(
        f"Scraping completed successfully "
        f"({len(final_df)} total rows)"
    )


# ======================
# MANUAL RUN SUPPORT
# ======================

if __name__ == "__main__":
    print("Running scraper manually...")
    run_hourly_scraper()
    print("Scraping completed.")
