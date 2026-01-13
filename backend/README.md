# Flood Intelligence System - Backend

## Setup Instructions

### 1. Create Virtual Environment
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with your database credentials and API keys
```

### 4. Database Setup
Make sure MySQL is running, then:
```bash
mysql -u root -p
CREATE DATABASE flood_intelligence;
exit;

# Import schema
mysql -u root -p flood_intelligence < ../database/schema.sql
mysql -u root -p flood_intelligence < ../database/seed_data.sql
```

### 5. Install Playwright (for web scraping)
```bash
playwright install
```

### 6. Run the Application
```bash
uvicorn app.main:app --reload
```

The API will be available at: http://localhost:8000

## API Documentation

Once running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Project Structure

```
backend/
├── app/
│   ├── main.py              # FastAPI application
│   ├── config.py            # Configuration settings
│   ├── database.py          # Database connection
│   ├── models/              # Pydantic schemas
│   ├── routers/             # API endpoints
│   │   ├── auth.py          # Authentication
│   │   ├── admin.py         # Admin panel APIs
│   │   └── public.py        # Public dashboard APIs
│   ├── services/            # Business logic
│   │   ├── scraper.py       # Web scraping
│   │   ├── validator.py     # Data validation
│   │   ├── predictor.py     # AI prediction
│   │   ├── explainer.py     # XAI explanation
│   │   └── scheduler.py     # Hourly tasks
│   ├── ml/                  # Machine learning
│   │   ├── model.py         # ML model (placeholder)
│   │   └── feature_engineering.py
│   └── utils/               # Helper functions
```

## Key Features

### Admin Panel
1. **Station Monitoring** - Real-time data ingestion
2. **AI Prediction** - Flood forecasting
3. **Explainability** - XAI insights
4. **Alert Publishing** - Human-in-the-loop alerts

### Public Dashboard  
1. **Live Intelligence** - Current conditions
2. **Risk Timeline** - Future predictions
3. **Basin Comparison** - Regional analysis
4. **Critical Stations** - Top risks
5. **Emergency Info** - Safety resources

## Scheduler

The application runs an hourly background task that:
1. Scrapes water level data from all stations
2. Validates incoming data
3. Calculates sensor trust scores
4. Stores data in the database

## Development

### Run Tests
```bash
pytest
```

### Code Quality
```bash
# Format code
black app/

# Lint code
flake8 app/
```

## Deployment

### Production Checklist
- [ ] Update SECRET_KEY in .env
- [ ] Set ENVIRONMENT=production
- [ ] Configure production database
- [ ] Set up SSL/HTTPS
- [ ] Configure CORS origins
- [ ] Set up reverse proxy (nginx)
- [ ] Enable logging and monitoring
- [ ] Set up automated backups

### Docker Deployment (Optional)
```bash
docker build -t flood-backend .
docker run -p 8000:8000 flood-backend
```

## Troubleshooting

### Database Connection Issues
- Verify MySQL is running
- Check DATABASE_URL in .env
- Ensure database exists

### Scraper Not Working
- Check SCRAPER_URL is accessible
- Verify network connectivity
- Review scraper logs

### Scheduler Not Running
- Check logs for errors
- Verify APScheduler is installed
- Ensure timezone is correct