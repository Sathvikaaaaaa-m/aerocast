# AeroCast

**Understanding the air around us, one prediction at a time.**

AeroCast is a full-stack Air Quality Index (AQI) monitoring and prediction system focused on Hyderabad, India. It combines machine learning, historical air quality data, and real-time environmental information to provide accessible insights into air pollution and its associated health impacts.

The project explores how data science and web technologies can work together to make environmental information more understandable and actionable.

## Features

- Real-time air quality monitoring through the WAQI API.
- AQI prediction using a trained Random Forest regression model.
- Interactive dashboard for air quality and pollutant visualization.
- Monitoring of PM2.5, PM10, CO, NO2, SO2, and O3.
- AQI-based health impact classification.
- Temporal feature engineering and model-based feature selection.
- REST API integration between the frontend and backend.
- Input validation, API rate limiting, and secure environment variable management.

## Tech Stack

| Component           | Technologies                    |
| ------------------- | ------------------------------- |
| Frontend            | React JS, Vite, JavaScript, CSS |
| Backend             | Python, Flask                   |
| Machine Learning    | Scikit-learn, Random Forest     |
| Data Processing     | Pandas, NumPy                   |
| Model Serialization | Joblib                          |
| Live Data           | WAQI API                        |
| Version Control     | Git, GitHub                     |

## System Architecture

```text
         React Dashboard
                |
                | REST API
                v
          Flask Backend
           /         \
          v           v
      WAQI API    Random Forest
      Live Data       Model
          \           /
           v         v
         AQI Insights and
        Health Classification
```

## Machine Learning

The prediction model was developed using historical air quality and environmental data filtered for Hyderabad.

The machine learning pipeline includes:

- Data cleaning and preprocessing.
- Chronological ordering of observations.
- Lag-based feature engineering.
- Rolling mean calculations.
- Temporal and meteorological features.
- Model-based feature selection.
- Chronological 80:20 train-test split.
- Time-series cross-validation.
- Random Forest regression.

The final model uses 400 decision trees and 30 selected features from 59 engineered features.

## Model Performance

The Random Forest model was evaluated against a naive baseline that uses the previous AQI observation as its prediction.

| Evaluation Metric | Naive Baseline | Random Forest |
| ----------------- | -------------: | ------------: |
| R² Score          |         0.9874 |        0.9968 |
| RMSE              |         4.1279 |        2.0706 |

The Random Forest model achieved approximately **49.84% lower RMSE** compared to the naive baseline.

These results represent historical holdout evaluation and should not be interpreted as guaranteed real-time forecasting performance.

## API Endpoints

| Method | Endpoint          | Description                                      |
| ------ | ----------------- | ------------------------------------------------ |
| GET    | `/health`         | Backend and model health status                  |
| GET    | `/features`       | Model input feature information                  |
| GET    | `/live`           | Live Hyderabad air quality data                  |
| POST   | `/predict`        | Prediction using selected model features         |
| POST   | `/predict/simple` | Prediction using simplified environmental inputs |

## Security

The backend incorporates several security measures:

- Environment variables for API credentials.
- Restricted Cross-Origin Resource Sharing (CORS).
- Request input validation.
- API rate limiting.
- Request payload size restrictions.
- HTTP security headers.
- External API request timeouts and error handling.
- Dependency vulnerability auditing.

Sensitive credentials, datasets, and trained model artifacts are excluded from version control.

## Running Locally

### Prerequisites

- Python
- Node.js and npm
- Git
- WAQI API token
- Trained model artifact

### Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv .venv
```

On Windows:

```bash
.venv\Scripts\activate
```

On Linux or macOS:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the backend directory:

```env
WAQI_TOKEN=your_api_token_here
```

Place the trained `hyderabad_aqi_complete.pkl` model inside the backend directory.

Start the Flask server:

```bash
python app.py
```

The backend runs at `http://localhost:5000`.

### Frontend Setup

Open a separate terminal and navigate to the frontend directory:

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173` in your browser.

**Note:** The trained model and original dataset are not included in the repository and must be obtained separately to run the complete application.

## Current Limitations

AeroCast is an early-stage project with scope for further development.

- The model is currently focused on Hyderabad.
- Live predictions approximate historical lag features using available current observations.
- Live pollutant inputs may differ from the units and measurements used during model training.
- Historical evaluation metrics may not reflect real-world forecasting performance.
- Temporal feature construction requires further validation for future AQI forecasting.
- The trained model has significant storage and memory requirements.
- The application currently runs locally and is not publicly hosted.
- Rate limiting uses in-memory storage, intended for local or single-process operation.

## Future Enhancements

- Support for additional cities and regions.
- Integration of historical live pollutant observations.
- Improved time-series forecasting and validation.
- More memory-efficient model inference.
- Enhanced dashboard design and data visualizations.
- Location-based air quality alerts.
- Cloud deployment with suitable computing resources.

AeroCast is an educational and experimental project. Its predictions and health classifications are intended for informational purposes and should not replace official air quality advisories or professional medical guidance.

---

*Because understanding the air we breathe matters.*
