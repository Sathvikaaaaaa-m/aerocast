# AQIcast — Hyderabad AQI Prediction System

## Project Structure
```
aqi-project/
├── backend/
│   ├── app.py
│   ├── hyderabad_aqi_complete.pkl   ← YOUR MODEL FILE GOES HERE
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/App.jsx
│   ├── Dockerfile
│   └── nginx.conf
└── docker-compose.yml
```

---

## Step 1 — Copy your model file
Place your `hyderabad_aqi_complete.pkl` inside the `backend/` folder.

---

## Step 2 — Run without Docker (for development/testing)

### Backend
```bash
cd backend
pip install -r requirements.txt
python app.py
# Runs on http://localhost:5000
```

### Frontend
```bash
cd frontend
npm create vite@latest . -- --template react   # only first time
npm install
npm run dev
# Runs on http://localhost:5173
```

---

## Step 3 — Run with Docker (for deployment)

Make sure Docker Desktop is installed, then:

```bash
# From the root aqi-project/ folder
docker-compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

---

## API Endpoints

| Method | Endpoint         | Description                        |
|--------|------------------|------------------------------------|
| GET    | /health          | Check if API is running            |
| GET    | /features        | List features the model expects    |
| POST   | /predict/simple  | Predict AQI from pollutant inputs  |

### Example /predict/simple request
```json
{
  "pm25": 45,
  "pm10": 80,
  "co": 200,
  "no2": 25,
  "so2": 5,
  "o3": 60,
  "humidity": 65,
  "dew_point": 18,
  "pressure": 1013,
  "wind_gusts": 15,
  "cloud_cover": 40,
  "precipitation": 0,
  "dust": 0,
  "aod": 0.2,
  "prev_aqi": 95
}
```

---

## Model Info
- Algorithm: Random Forest Regressor (400 trees, max_depth=12)
- Test R²: 0.9968
- Test RMSE: 2.07 AQI points
- Data: Hyderabad hourly readings, 2022–2025
- Validation: TimeSeriesSplit (5 folds)
