from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np
import pandas as pd
import requests
import os
from dotenv import load_dotenv
from datetime import datetime
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

load_dotenv()
WAQI_TOKEN = os.getenv("WAQI_TOKEN")

app = Flask(__name__)
limiter = Limiter(
    key_func=get_remote_address,
    app=app,
    storage_uri="memory://",
    default_limits=[]
)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024
CORS(app, origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000"
])

@app.after_request
def add_security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Cache-Control"] = "no-store"
    return response

# Load the saved model bundle
bundle = joblib.load("hyderabad_aqi_complete.pkl")
model = bundle["model"]
selector = bundle["selector"]
selected_features = bundle["features"]

def get_aqi_category(aqi):
    if aqi <= 50:
        return {"label": "Good", "color": "#22c55e", "emoji": "😊", "advice": "Air quality is satisfactory. Enjoy outdoor activities!"}
    elif aqi <= 100:
        return {"label": "Moderate", "color": "#eab308", "emoji": "😐", "advice": "Unusually sensitive people should consider limiting prolonged outdoor exertion."}
    elif aqi <= 150:
        return {"label": "Unhealthy for Sensitive Groups", "color": "#f97316", "emoji": "😷", "advice": "People with respiratory or heart disease, elderly and children should limit prolonged outdoor exertion."}
    elif aqi <= 200:
        return {"label": "Unhealthy", "color": "#ef4444", "emoji": "🤢", "advice": "Everyone may begin to experience health effects. Sensitive groups should avoid outdoor exertion."}
    elif aqi <= 300:
        return {"label": "Very Unhealthy", "color": "#a855f7", "emoji": "🚨", "advice": "Health alert: everyone may experience more serious health effects. Avoid outdoor activity."}
    else:
        return {"label": "Hazardous", "color": "#7f1d1d", "emoji": "☠️", "advice": "Health warnings of emergency conditions. Everyone should avoid all outdoor exertion."}

@app.route("/health", methods=["GET"])
@limiter.limit("60 per minute")
def health():
    return jsonify({"status": "ok", "model": "Hyderabad AQI Random Forest"})

@app.route("/features", methods=["GET"])
@limiter.limit("30 per minute")
def get_features():
    return jsonify({"features": list(selected_features)})

@app.route("/live", methods=["GET"])
@limiter.limit("20 per minute")
def get_live_data():
    """Fetch current Hyderabad air quality data from WAQI API"""
    try:
        station = request.args.get(
            "station", "hyderabad"
        ).strip().lower()

        if station != "hyderabad":
            return jsonify({"error": "Invalid station"}), 400

        if not WAQI_TOKEN:
            return jsonify({"error": "Service unavailable"}), 503

        url = "https://api.waqi.info/feed/hyderabad/"

        res = requests.get(
            url,
            params={"token": WAQI_TOKEN},
            timeout=10,
            allow_redirects=False
        )

        if res.status_code != 200:
            return jsonify({
                "error": "Air quality service unavailable"
            }), 502

        data = res.json()

        if data.get("status") != "ok":
            return jsonify({
                "error": "Air quality data unavailable"
            }), 502

        iaqi = data["data"]["iaqi"]
        time_str = data["data"]["time"]["s"]

        try:
            hour = datetime.strptime(
                time_str, "%Y-%m-%d %H:%M:%S"
            ).hour
        except (ValueError, TypeError):
            hour = datetime.now().hour

        def get_val(key, default):
            return iaqi[key]["v"] if key in iaqi else default

        return jsonify({
            "pm25": get_val("pm25", 45),
            "pm10": get_val("pm10", 80),
            "co": get_val("co", 200),
            "no2": get_val("no2", 25),
            "so2": get_val("so2", 5),
            "o3": get_val("o3", 60),
            "humidity": get_val("h", 65),
            "dew_point": get_val("d", 18),
            "pressure": get_val("p", 1013),
            "wind_gusts": get_val("w", 10),
            "aod": 0.3,
            "prev_aqi": data["data"]["aqi"],
            "hour": hour,
            "timestamp": time_str,
            "station": data["data"]["city"]["name"]
        })

    except requests.RequestException:
        app.logger.warning("WAQI request failed")
        return jsonify({
            "error": "Air quality service unavailable"
        }), 502

    except Exception:
        app.logger.error("Request processing failed")
        return jsonify({
            "error": "Internal server error"
        }), 500


def validate_number(value, name, minimum=None, maximum=None):
    if isinstance(value, bool):
        raise ValueError(f"{name} must be a number")

    try:
        value = float(value)
    except (TypeError, ValueError, OverflowError):
        raise ValueError(f"{name} must be a number")

    if not np.isfinite(value):
        raise ValueError(f"{name} must be finite")

    if minimum is not None and value < minimum:
        raise ValueError(f"{name} is below the allowed range")

    if maximum is not None and value > maximum:
        raise ValueError(f"{name} exceeds the allowed range")

    return value
@app.route("/predict", methods=["POST"])
@limiter.limit("30 per minute")
def predict():
    if not request.is_json:
        return jsonify({
            "error": "Content-Type must be application/json"
        }), 415

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Invalid JSON object"
        }), 400

    try:
        validated = {}

        for feature in selected_features:
            if feature not in data:
                raise ValueError(f"Missing feature: {feature}")

            validated[feature] = validate_number(
                data[feature], feature
            )

    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    try:
        input_df = pd.DataFrame(
            [validated], columns=selected_features
        )

        prediction = model.predict(input_df)[0]
        prediction = round(float(prediction), 1)
        category = get_aqi_category(prediction)

        return jsonify({
            "aqi": prediction,
            "category": category["label"],
            "color": category["color"],
            "emoji": category["emoji"],
            "advice": category["advice"]
        })

    except Exception:
        app.logger.error("Prediction failed")
        return jsonify({
            "error": "Internal server error"
        }), 500

@app.route("/predict/simple", methods=["POST"])
@limiter.limit("30 per minute")
def predict_simple():
    if not request.is_json:
        return jsonify({
            "error": "Content-Type must be application/json"
        }), 415

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Invalid JSON object"
        }), 400

    try:
        pm25 = validate_number(data.get("pm25", 0), "pm25", 0)
        pm10 = validate_number(data.get("pm10", 0), "pm10", 0)
        co = validate_number(data.get("co", 0), "co", 0)
        no2 = validate_number(data.get("no2", 0), "no2", 0)
        so2 = validate_number(data.get("so2", 0), "so2", 0)
        o3 = validate_number(data.get("o3", 0), "o3", 0)

        humidity = validate_number(
            data.get("humidity", 60), "humidity", 0, 100
        )
        dew_point = validate_number(
            data.get("dew_point", 15), "dew_point"
        )
        pressure = validate_number(
            data.get("pressure", 1013), "pressure", 1
        )
        wind_gusts = validate_number(
            data.get("wind_gusts", 10), "wind_gusts", 0
        )
        aod = validate_number(
            data.get("aod", 0.2), "aod", 0
        )
        prev_aqi = validate_number(
            data.get("prev_aqi", 100), "prev_aqi", 0
        )
        hour = validate_number(
            data.get("hour", 12), "hour", 0, 23
        )

        if not hour.is_integer():
            raise ValueError("hour must be a whole number")

    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    try:
        row = {
            "humidity_percent": humidity,
            "dew_point_c": dew_point,
            "wind_gusts_kmh": wind_gusts,
            "pressure_msl_hpa": pressure,
            "pm2_5_ugm3_lag1": pm25,
            "pm2_5_ugm3_lag2": pm25,
            "pm10_ugm3_lag1": pm10,
            "pm10_ugm3_lag2": pm10,
            "co_ugm3_lag1": co,
            "co_ugm3_lag2": co,
            "no2_ugm3_lag1": no2,
            "no2_ugm3_lag2": no2,
            "so2_ugm3_lag1": so2,
            "so2_ugm3_lag2": so2,
            "o3_ugm3_lag1": o3,
            "o3_ugm3_lag2": o3,
            "aod_lag1": aod,
            "aod_lag2": aod,
            "humidity_percent_lag1": humidity,
            "humidity_percent_lag2": humidity,
            "dew_point_c_lag1": dew_point,
            "dew_point_c_lag2": dew_point,
            "pressure_msl_hpa_lag1": pressure,
            "pressure_msl_hpa_lag2": pressure,
            "wind_gusts_kmh_lag1": wind_gusts,
            "wind_gusts_kmh_lag2": wind_gusts,
            "us_aqi_lag1": prev_aqi,
            "us_aqi_lag2": prev_aqi,
            "pm25_roll_mean3": pm25,
            "hour": hour,
        }

        input_df = pd.DataFrame(
            [row], columns=selected_features
        )
        input_df = input_df.astype(float)

        prediction = model.predict(input_df)[0]
        prediction = round(float(prediction), 1)
        category = get_aqi_category(prediction)

        return jsonify({
            "aqi": prediction,
            "category": category["label"],
            "color": category["color"],
            "emoji": category["emoji"],
            "advice": category["advice"]
        })

    except Exception:
        app.logger.error("Prediction failed")
        return jsonify({
            "error": "Internal server error"
        }), 500




if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
