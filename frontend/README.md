# Flood Intelligence System - Frontend

React-based web interface for the AI-Powered Flood Intelligence System.

## Setup Instructions

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Configure Environment
Create `.env` file:
```env
VITE_API_URL=http://localhost:8000
```

### 3. Run Development Server
```bash
npm run dev
```

The application will be available at: http://localhost:5173

## Demo Credentials

### Admin User
- Username: `admin@flood.gov`
- Password: `admin123`

### Public User
- Username: `public@user.com`
- Password: `public123`

## Features

### Public Dashboard
- **Live Alerts**: View active flood warnings
- **Station Status**: Monitor current water levels
- **Summary Statistics**: Overview of flood conditions
- **Real-time Updates**: Automatic data refresh

### Admin Panel
- **Station Monitoring**: Track all stations with trust scores
- **Manual Scraping**: Trigger data collection
- **Data Validation**: View sensor trust indicators
- **Alert Management**: Create and publish alerts

## Project Structure

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── admin/
│   │   │   └── StationMonitoring.jsx
│   │   └── common/
│   │       ├── Navbar.jsx
│   │       └── SeverityBadge.jsx
│   ├── services/
│   │   └── api.js           # API client
│   ├── App.jsx              # Main application
│   ├── main.jsx             # Entry point
│   └── index.css            # Global styles
├── package.json
└── vite.config.js
```

## Available Scripts

### Development
```bash
npm run dev
```
Runs the app in development mode at http://localhost:5173

### Build
```bash
npm run build
```
Builds the app for production to the `dist` folder

### Preview
```bash
npm run preview
```
Preview the production build locally

## Technology Stack

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Lucide React** - Icon library
- **Recharts** - Data visualization

## Development Guidelines

### Component Structure
- Use functional components with hooks
- Keep components focused and single-responsibility
- Extract reusable logic into custom hooks

### State Management
- Use React Context for global state
- Local state with useState for component-specific data
- API calls in useEffect hooks

### Styling
- Inline styles for component-specific styling
- CSS modules for shared styles
- Consistent color palette from design system

## API Integration

The frontend communicates with the backend API through the `api.js` service layer:

```javascript
import { publicAPI, adminAPI } from './services/api';

// Public endpoints
const alerts = await publicAPI.getActiveAlerts();
const summary = await publicAPI.getDashboardSummary();

// Admin endpoints (requires authentication)
const stations = await adminAPI.getStations();
await adminAPI.runPrediction(stationId);
```

## Authentication

JWT tokens are stored in localStorage:
- Login creates token
- Token included in API requests via interceptor
- Logout removes token
- Protected routes check for valid token

## Deployment

### Build for Production
```bash
npm run build
```

### Deploy to Static Hosting
The `dist` folder can be deployed to:
- Netlify
- Vercel
- AWS S3 + CloudFront
- GitHub Pages

### Environment Variables
Set production API URL:
```env
VITE_API_URL=https://api.yourdomain.com
```

## Troubleshooting

### API Connection Issues
- Verify backend is running
- Check VITE_API_URL in .env
- Review browser console for CORS errors

### Build Errors
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Clear Vite cache: `rm -rf node_modules/.vite`

### Authentication Issues
- Clear localStorage: `localStorage.clear()`
- Check token expiration
- Verify credentials with backend