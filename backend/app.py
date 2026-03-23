from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np
import pandas as pd
import traceback
import requests
import os
from dotenv import load_dotenv
from datetime import datetime

load_dotenv()
WAQI_TOKEN = os.getenv("WAQI_TOKEN")

app = Flask(__name__)
CORS(app)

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
def health():
    return jsonify({"status": "ok", "model": "Hyderabad AQI Random Forest"})

@app.route("/features", methods=["GET"])
def get_features():
    return jsonify({"features": list(selected_features)})

@app.route("/live", methods=["GET"])
def get_live_data():
    """Fetch current Hyderabad air quality data from WAQI API"""
    try:
        station = request.args.get("station", "hyderabad")
        url = f"https://api.waqi.info/feed/{station}/?token={WAQI_TOKEN}"
        res = requests.get(url, timeout=10)
        data = res.json()

        if data["status"] != "ok":
            return jsonify({"error": "WAQI API error", "detail": data}), 400

        iaqi = data["data"]["iaqi"]
        time_str = data["data"]["time"]["s"]  # e.g. "2024-03-10 14:00:00"

        # Parse hour from timestamp
        try:
            hour = datetime.strptime(time_str, "%Y-%m-%d %H:%M:%S").hour
        except:
            hour = datetime.now().hour

        # Extract pollutant values, use sensible Hyderabad defaults if missing
        def get_val(key, default):
            return iaqi[key]["v"] if key in iaqi else default

        pm25     = get_val("pm25", 45)
        pm10     = get_val("pm10", 80)
        co       = get_val("co",   200)
        no2      = get_val("no2",  25)
        so2      = get_val("so2",  5)
        o3       = get_val("o3",   60)
        humidity = get_val("h",    65)
        dew_point= get_val("d",    18)
        pressure = get_val("p",    1013)
        wind_gusts = get_val("w",  10)
        aod      = 0.3  # WAQI doesn't provide AOD, use typical Hyderabad value
        prev_aqi = data["data"]["aqi"]  # current AQI as previous AQI

        return jsonify({
            "pm25":       pm25,
            "pm10":       pm10,
            "co":         co,
            "no2":        no2,
            "so2":        so2,
            "o3":         o3,
            "humidity":   humidity,
            "dew_point":  dew_point,
            "pressure":   pressure,
            "wind_gusts": wind_gusts,
            "aod":        aod,
            "prev_aqi":   prev_aqi,
            "hour":       hour,
            "timestamp":  time_str,
            "station":    data["data"]["city"]["name"]
        })

    except Exception as e:
        return jsonify({"error": str(e), "trace": traceback.format_exc()}), 400

@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json()
        input_df = pd.DataFrame([data], columns=selected_features)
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
    except Exception as e:
        return jsonify({"error": str(e), "trace": traceback.format_exc()}), 400

@app.route("/predict/simple", methods=["POST"])
def predict_simple():
    try:
        data = request.get_json()

        pm25       = float(data.get("pm25", 0))
        pm10       = float(data.get("pm10", 0))
        co         = float(data.get("co", 0))
        no2        = float(data.get("no2", 0))
        so2        = float(data.get("so2", 0))
        o3         = float(data.get("o3", 0))
        humidity   = float(data.get("humidity", 60))
        dew_point  = float(data.get("dew_point", 15))
        pressure   = float(data.get("pressure", 1013))
        wind_gusts = float(data.get("wind_gusts", 10))
        aod        = float(data.get("aod", 0.2))
        prev_aqi   = float(data.get("prev_aqi", 100))
        hour       = float(data.get("hour", 12))

        row = {
            "humidity_percent":       humidity,
            "dew_point_c":            dew_point,
            "wind_gusts_kmh":         wind_gusts,
            "pressure_msl_hpa":       pressure,
            "pm2_5_ugm3_lag1":        pm25,
            "pm2_5_ugm3_lag2":        pm25,
            "pm10_ugm3_lag1":         pm10,
            "pm10_ugm3_lag2":         pm10,
            "co_ugm3_lag1":           co,
            "co_ugm3_lag2":           co,
            "no2_ugm3_lag1":          no2,
            "no2_ugm3_lag2":          no2,
            "so2_ugm3_lag1":          so2,
            "so2_ugm3_lag2":          so2,
            "o3_ugm3_lag1":           o3,
            "o3_ugm3_lag2":           o3,
            "aod_lag1":               aod,
            "aod_lag2":               aod,
            "humidity_percent_lag1":  humidity,
            "humidity_percent_lag2":  humidity,
            "dew_point_c_lag1":       dew_point,
            "dew_point_c_lag2":       dew_point,
            "pressure_msl_hpa_lag1":  pressure,
            "pressure_msl_hpa_lag2":  pressure,
            "wind_gusts_kmh_lag1":    wind_gusts,
            "wind_gusts_kmh_lag2":    wind_gusts,
            "us_aqi_lag1":            prev_aqi,
            "us_aqi_lag2":            prev_aqi,
            "pm25_roll_mean3":        pm25,
            "hour":                   hour,
        }

        input_df = pd.DataFrame([row], columns=selected_features)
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

    except Exception as e:
        return jsonify({"error": str(e), "trace": traceback.format_exc()}), 400

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
