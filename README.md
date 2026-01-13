Document 1: Vibe Coding Prompt (Clear Page-by-Page Behavior)
System Overview
Title: AI-Powered Flood Prediction and Risk Simulation System
The system is a station-centric flood intelligence platform that ingests river water-level data hourly, applies AI models for prediction and simulation, and presents validated insights to the public through rich visualizations.
The system has two roles:
Admin (Authority / Analyst) – controls data, AI, and alerts
Public User – consumes insights and awareness information

Global System Behavior (High-Level)
Hourly scheduler triggers data ingestion (web scraping)
Data is validated and assigned a sensor trust score
AI models generate predictions and simulations
Admin reviews results and publishes alerts
Public users view insights, simulations, and trends

ADMIN PANEL – PAGE BY PAGE
Admin Page 1: Station Data Monitoring (Hourly Web Scraping)
Purpose
Ensure incoming station data is up-to-date and reliable before AI processing.
Backend Behavior
Scheduler runs every hour
Web scraper fetches latest water level and timestamp per station
Data validation checks:
Missing values
Timestamp freshness
Sudden abnormal jumps
Sensor Trust Score (0–100) is calculated
Cleaned data stored in database
Admin UI Components
Station selector (dropdown)
Latest water level (m)
Last updated time
Sensor Trust Score indicator (green / yellow / red)
Data Used
Station ID
Water Level (m)
Last Updated
Threshold values

Admin Page 2: AI Flood Prediction
Purpose
Run AI models to predict near-future flood severity.
Backend Behavior
Admin clicks "Run Prediction"
System loads historical water levels
Derived features calculated:
Rate of rise (m/hour)
Distance to thresholds
AI model predicts:
Future water level
Severity class (Normal / Alert / Warning / Danger)
Prediction confidence
Admin UI Components
Time-series chart with threshold bands
Prediction summary card
Confidence percentage
Data Used
Water Level history
Thresholds
Timestamp

Admin Page 3: AI Explanation (XAI)
Purpose
Explain why the AI produced a certain prediction.
Backend Behavior
Model feature importance extracted
LLM converts technical outputs into plain-language explanation
Admin UI Components
Feature contribution bars
AI-generated explanation text
Why This Matters
Supports explainable and trustworthy AI (key FYP strength).

Admin Page 4: Alert Review & Publishing
Purpose
Ensure human-in-the-loop control before public alerts are issued.
Backend Behavior
AI suggests alert message using LLM
Admin edits or approves alert
Published alert saved to database
Admin UI Components
Table of recent predictions
Publish alert button
Editable alert text box
Data Used
Station ID
Severity
Prediction timestamp

PUBLIC DASHBOARD – PAGE BY PAGE
Public Page 1: Live Flood Intelligence Dashboard
Purpose
Provide a quick overview of current flood conditions.
Backend Behavior
Fetch published alerts
Aggregate current station severity
Generate short insight summaries
Public UI Components
Live alert feed
Severity cards by station or area
Basin-level warning indicators

Public Page 2: Flood Risk Timeline Simulator (AI-Powered)
Purpose
Show how flood risk may evolve over the next few hours.
Backend Behavior
Load AI forecast results
Compute probability of crossing thresholds
Generate future risk timeline (+1h, +3h, +6h)
Public UI Components
Interactive timeline slider
Animated water-level prediction curves
Probability tooltips for each severity
Data Used
Water Level
Thresholds
Time

Public Page 3: Basin Intelligence Comparison
Purpose
Compare flood risk across river basins.
Backend Behavior
Group stations by Main Basin / Sub Basin
Compute basin-level flood risk index
Rank basins by severity and trend
Public UI Components
Basin comparison cards
Risk scores
Trend arrows (increasing / stable)

Public Page 4: Top 3 Critical Stations
Purpose
Highlight stations with the highest immediate risk.
Backend Behavior
Rank stations by:
Proximity to danger threshold
Rate of water-level increase
Public UI Components
Top 3 station list
Severity color indicators
Trend icons

Public Page 5: Emergency & Awareness
Purpose
Educate the public and support emergency response.
Backend Behavior
Static content retrieval
Shelter and contact listing
Public UI Components
Emergency contacts
Nearby shelters
Flood safety guidelines

