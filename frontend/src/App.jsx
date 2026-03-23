import { useState } from "react";

const API = "http://localhost:5000";

const defaultForm = {
  pm25: "", pm10: "", co: "", no2: "",
  so2: "", o3: "", humidity: "", dew_point: "",
  pressure: "", wind_gusts: "", aod: "", prev_aqi: ""
};

const fields = [
  { key: "pm25",       label: "PM2.5",       unit: "µg/m³", placeholder: "92",   tip: "Fine particulate matter" },
  { key: "pm10",       label: "PM10",         unit: "µg/m³", placeholder: "67",   tip: "Coarse particulate matter" },
  { key: "co",         label: "CO",           unit: "µg/m³", placeholder: "7.4",  tip: "Carbon monoxide" },
  { key: "no2",        label: "NO₂",          unit: "µg/m³", placeholder: "4.7",  tip: "Nitrogen dioxide" },
  { key: "so2",        label: "SO₂",          unit: "µg/m³", placeholder: "6.6",  tip: "Sulphur dioxide" },
  { key: "o3",         label: "O₃",           unit: "µg/m³", placeholder: "5.3",  tip: "Ozone" },
  { key: "humidity",   label: "Humidity",     unit: "%",     placeholder: "38",   tip: "Relative humidity" },
  { key: "dew_point",  label: "Dew Point",    unit: "°C",    placeholder: "18",   tip: "Dew point temperature" },
  { key: "pressure",   label: "Pressure",     unit: "hPa",   placeholder: "1017", tip: "Sea level pressure" },
  { key: "wind_gusts", label: "Wind Gusts",   unit: "km/h",  placeholder: "3",    tip: "Wind gust speed" },
  { key: "aod",        label: "AOD",          unit: "",      placeholder: "0.3",  tip: "Aerosol optical depth" },
  { key: "prev_aqi",   label: "Previous AQI", unit: "",      placeholder: "92",   tip: "Last hour's AQI" },
];

// Safe limits for each pollutant (WHO / India NAAQS guidelines)
const pollutantLimits = {
  pm25: { limit: 60,   label: "PM2.5",  unit: "µg/m³", color: "#0077B6" },
  pm10: { limit: 100,  label: "PM10",   unit: "µg/m³", color: "#00B4D8" },
  no2:  { limit: 80,   label: "NO₂",    unit: "µg/m³", color: "#0096C7" },
  so2:  { limit: 80,   label: "SO₂",    unit: "µg/m³", color: "#48CAE4" },
  o3:   { limit: 100,  label: "O₃",     unit: "µg/m³", color: "#90E0EF" },
  co:   { limit: 2000, label: "CO",     unit: "µg/m³", color: "#ADE8F4" },
};

const healthRisks = {
  Good: {
    icon: "😊", color: "#4CAF50", bg: "#F0FDF4", border: "#BBF7D0",
    who: ["Everyone can enjoy outdoor activities", "No restrictions for any group"],
    avoid: [],
    tips: ["Great day for outdoor exercise", "Open windows to let fresh air in", "Perfect for morning walks or runs"],
  },
  Moderate: {
    icon: "😐", color: "#F59E0B", bg: "#FFFBEB", border: "#FDE68A",
    who: ["Unusually sensitive individuals may experience symptoms"],
    avoid: ["Prolonged outdoor exertion if you're sensitive"],
    tips: ["Consider reducing intense outdoor activity", "Sensitive people should monitor symptoms", "Keep windows closed if you have allergies"],
  },
  "Unhealthy for Sensitive Groups": {
    icon: "😷", color: "#FF9800", bg: "#FFF7ED", border: "#FED7AA",
    who: ["Children", "Elderly", "People with asthma or heart disease"],
    avoid: ["Long outdoor activities for sensitive groups", "Strenuous exercise outdoors"],
    tips: ["Sensitive groups should stay indoors", "Keep rescue medication handy if asthmatic", "Monitor air quality updates regularly"],
  },
  Unhealthy: {
    icon: "🤢", color: "#F44336", bg: "#FEF2F2", border: "#FECACA",
    who: ["Everyone may begin to feel effects", "Sensitive groups at high risk"],
    avoid: ["All outdoor physical activity", "Opening windows"],
    tips: ["Stay indoors with windows closed", "Use air purifier if available", "Wear N95 mask if going outside is necessary"],
  },
  "Very Unhealthy": {
    icon: "🚨", color: "#9C27B0", bg: "#FDF4FF", border: "#E9D5FF",
    who: ["Everyone faces serious health risk"],
    avoid: ["Any outdoor activity", "Outdoor exercise of any kind"],
    tips: ["Stay indoors — seal gaps in doors/windows", "Wear N95 mask if forced to go out", "Avoid cooking with high smoke"],
  },
  Hazardous: {
    icon: "☠️", color: "#5D1049", bg: "#FFF0F3", border: "#FECDD3",
    who: ["Everyone at emergency health risk"],
    avoid: ["All outdoor exposure", "Any physical exertion outside"],
    tips: ["Emergency conditions — stay indoors", "N95 mask mandatory if going outside", "Seek medical help if experiencing symptoms"],
  },
};

function AQIGauge({ aqi, color }) {
  const max = 500;
  const r = 85; const cx = 110; const cy = 110;
  const toRad = (d) => (d * Math.PI) / 180;
  const angle = (Math.min(aqi / max, 1)) * 180 - 90;
  const needleX = cx + r * Math.cos(toRad(angle - 90));
  const needleY = cy + r * Math.sin(toRad(angle - 90));
  const zones = [
    { color: "#4CAF50", from: 0, to: 50 }, { color: "#FFC107", from: 50, to: 100 },
    { color: "#FF9800", from: 100, to: 150 }, { color: "#F44336", from: 150, to: 200 },
    { color: "#9C27B0", from: 200, to: 300 }, { color: "#5D1049", from: 300, to: 500 },
  ];
  const arcPath = (from, to) => {
    const s = (from / max) * 180 - 90; const e = (to / max) * 180 - 90;
    const x1 = cx + r * Math.cos(toRad(s - 90)); const y1 = cy + r * Math.sin(toRad(s - 90));
    const x2 = cx + r * Math.cos(toRad(e - 90)); const y2 = cy + r * Math.sin(toRad(e - 90));
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
  };
  return (
    <svg viewBox="0 0 220 160" style={{ width: "100%", maxWidth: 280 }}>
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#E0E0E0" strokeWidth="16" />
      {zones.map((z) => <path key={z.from} d={arcPath(z.from, z.to)} fill="none" stroke={z.color} strokeWidth="16" strokeLinecap="butt" />)}
      <line x1={cx} y1={cy} x2={needleX} y2={needleY} stroke="#2C2C2C" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="6" fill="#2C2C2C" /><circle cx={cx} cy={cy} r="3" fill="#F5F0E8" />
      <text x={cx} y={cy + 28} textAnchor="middle" fontSize="28" fontWeight="800" fill={color} fontFamily="'Outfit', sans-serif">{aqi}</text>
    </svg>
  );
}

function PollutantChart({ form }) {
  const entries = Object.entries(pollutantLimits).map(([key, meta]) => {
    const val = parseFloat(form[key]) || 0;
    const pct = Math.min((val / (meta.limit * 1.5)) * 100, 100);
    const overLimit = val > meta.limit;
    return { key, val, pct, overLimit, ...meta };
  });

  return (
    <div style={{ background: "#fff", border: "1px solid #E0E0E0", borderRadius: 20, padding: "24px 28px", animation: "fadeUp 0.5s ease" }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: "#2C2C2C", marginBottom: 4 }}>Pollutant Breakdown</div>
        <div style={{ fontSize: 12, color: "#9CA3AF" }}>Dashed line shows safe limit (India NAAQS). Red bars exceed safe levels.</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {entries.map((e) => (
          <div key={e.key}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "#2C2C2C" }}>{e.label}</span>
              <span style={{ fontSize: 12, color: e.overLimit ? "#F44336" : "#9CA3AF", fontWeight: e.overLimit ? 700 : 400 }}>
                {e.val} {e.unit} {e.overLimit ? "⚠️ above limit" : `/ ${e.limit} limit`}
              </span>
            </div>
            <div style={{ position: "relative", height: 10, background: "#F5F0E8", borderRadius: 999, overflow: "visible" }}>
              <div style={{
                height: "100%", width: `${e.pct}%`,
                background: e.overLimit ? "linear-gradient(90deg, #0077B6, #F44336)" : `linear-gradient(90deg, #0077B6, #00B4D8)`,
                borderRadius: 999, transition: "width 0.8s ease"
              }} />
              {/* Safe limit marker */}
              <div style={{
                position: "absolute", top: -3, bottom: -3,
                left: `${(e.limit / (e.limit * 1.5)) * 100}%`,
                width: 2, background: "#9CA3AF", borderRadius: 1
              }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HealthRiskCard({ category }) {
  const risk = healthRisks[category] || healthRisks["Moderate"];
  return (
    <div style={{ background: risk.bg, border: `1px solid ${risk.border}`, borderRadius: 20, padding: "24px 28px", animation: "fadeUp 0.6s ease" }}>
      <div style={{ fontSize: 16, fontWeight: 700, color: "#2C2C2C", marginBottom: 18 }}>Health Risk Guide</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: risk.color, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>At Risk Groups</div>
          {risk.who.map((w, i) => (
            <div key={i} style={{ display: "flex", gap: 8, marginBottom: 7, alignItems: "flex-start" }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: risk.color, marginTop: 4, flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: "#4B5563", lineHeight: 1.5 }}>{w}</span>
            </div>
          ))}
        </div>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#9CA3AF", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>Recommendations</div>
          {risk.tips.map((t, i) => (
            <div key={i} style={{ display: "flex", gap: 8, marginBottom: 7, alignItems: "flex-start" }}>
              <span style={{ fontSize: 13, color: "#374151" }}>→</span>
              <span style={{ fontSize: 13, color: "#374151", lineHeight: 1.5 }}>{t}</span>
            </div>
          ))}
        </div>
      </div>
      {risk.avoid.length > 0 && (
        <div style={{ marginTop: 16, background: `${risk.color}12`, border: `1px solid ${risk.color}30`, borderRadius: 10, padding: "10px 14px" }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: risk.color }}>Avoid: </span>
          <span style={{ fontSize: 12, color: "#4B5563" }}>{risk.avoid.join(" · ")}</span>
        </div>
      )}
    </div>
  );
}

function ResultCard({ result }) {
  return (
    <div style={{ background: "#fff", borderRadius: 24, padding: "28px 20px", textAlign: "center", boxShadow: "0 8px 40px rgba(0,119,182,0.10)", border: "1px solid #E0E0E0", animation: "fadeUp 0.5s ease" }}>
      <div style={{ fontSize: 40, marginBottom: 2 }}>{result.emoji}</div>
      <AQIGauge aqi={result.aqi} color={result.color} />
      <div style={{ display: "inline-block", background: `${result.color}18`, border: `1.5px solid ${result.color}`, color: result.color, borderRadius: 999, padding: "5px 16px", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", margin: "8px 0 10px" }}>{result.category}</div>
      <p style={{ color: "#6B7280", fontSize: 12, lineHeight: 1.7, margin: 0 }}>{result.advice}</p>
    </div>
  );
}

export default function App() {
  const [form, setForm] = useState(defaultForm);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [liveLoading, setLiveLoading] = useState(false);
  const [error, setError] = useState(null);
  const [liveStation, setLiveStation] = useState(null);
  const [liveTimestamp, setLiveTimestamp] = useState(null);
  const [selectedStation, setSelectedStation] = useState("hyderabad");

  const stations = [
    { value: "hyderabad",                    label: "Somajiguda" },
    { value: "india/hyderabad/sanathnagar",  label: "Sanathnagar" },
    { value: "india/hyderabad/us-consulate", label: "US Consulate, Secunderabad" },
  ];

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async () => {
    setLoading(true); setError(null); setResult(null);
    try {
      const res = await fetch(`${API}/predict/simple`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResult(data);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  const loadLiveData = async () => {
    setLiveLoading(true); setError(null);
    try {
      const res = await fetch(`${API}/live?station=${selectedStation}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setForm({ pm25: String(data.pm25), pm10: String(data.pm10), co: String(data.co), no2: String(data.no2), so2: String(data.so2), o3: String(data.o3), humidity: String(data.humidity), dew_point: String(data.dew_point), pressure: String(data.pressure), wind_gusts: String(data.wind_gusts), aod: String(data.aod), prev_aqi: String(data.prev_aqi) });
      setLiveStation(data.station); setLiveTimestamp(data.timestamp);
    } catch (e) { setError("Could not load live data: " + e.message); }
    setLiveLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#F5F0E8", fontFamily: "'Outfit', sans-serif", color: "#2C2C2C" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Cormorant+Garamond:wght@400;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::placeholder { color: #C0C0C0; font-size: 13px; }
        input:focus { outline: none; }
        input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:0.3;} }
        @keyframes spin { from{transform:rotate(0deg);} to{transform:rotate(360deg);} }
        .field-wrap:hover { border-color: #00B4D8 !important; box-shadow: 0 0 0 3px rgba(0,180,216,0.08); }
        .predict-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 8px 24px rgba(0,119,182,0.3) !important; }
        .live-btn:hover:not(:disabled) { transform: translateY(-1px); }
      `}</style>

      {/* Header */}
      <header style={{ background: "#fff", borderBottom: "1px solid #E0E0E0", padding: "0 48px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, boxShadow: "0 1px 12px rgba(0,0,0,0.04)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg, #0077B6, #00B4D8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🌬️</div>
          <div>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 700, color: "#0077B6", lineHeight: 1 }}>Aerocast</div>
            <div style={{ fontSize: 9, color: "#9CA3AF", letterSpacing: "0.15em", textTransform: "uppercase", marginTop: 1 }}>Hyderabad AQI · ML Powered</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {liveStation && <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#4CAF50" }}><div style={{ width: 6, height: 6, borderRadius: "50%", background: "#4CAF50", animation: "pulse 2s infinite" }} />{liveStation}</div>}
          <div style={{ fontSize: 12, color: "#9CA3AF", background: "#F5F0E8", padding: "4px 12px", borderRadius: 999, border: "1px solid #E0E0E0" }}>Hyderabad, IN</div>
        </div>
      </header>

      <main style={{ maxWidth: 1160, margin: "0 auto", padding: "48px 24px" }}>

        {/* Hero */}
        <div style={{ marginBottom: 40 }}>
          <p style={{ fontSize: 11, color: "#00B4D8", fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 10 }}>Real-time prediction</p>
          <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "clamp(40px, 5vw, 68px)", fontWeight: 700, lineHeight: 1.05, letterSpacing: "-0.02em", color: "#0077B6", marginBottom: 18 }}>
            How's the air in<br />Hyderabad right now?
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <select
                value={selectedStation}
                onChange={(e) => setSelectedStation(e.target.value)}
                style={{ background: "#fff", border: "1.5px solid #E0E0E0", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "#2C2C2C", fontFamily: "'Outfit', sans-serif", cursor: "pointer", fontWeight: 600, height: 44 }}
              >
                {stations.map((s) => (
                  <option key={s.value} value={s.value}>📍 {s.label}</option>
                ))}
              </select>
              <button className="live-btn" onClick={loadLiveData} disabled={liveLoading} style={{ background: liveLoading ? "#E0E0E0" : "linear-gradient(135deg, #0077B6, #00B4D8)", border: "none", color: liveLoading ? "#9CA3AF" : "#fff", borderRadius: 12, padding: "11px 22px", fontSize: 14, fontWeight: 600, cursor: liveLoading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 8, transition: "all 0.2s", boxShadow: "0 4px 14px rgba(0,119,182,0.2)", fontFamily: "'Outfit', sans-serif" }}>
              {liveLoading ? <span style={{ width: 14, height: 14, border: "2px solid #9CA3AF", borderTopColor: "transparent", borderRadius: "50%", display: "inline-block", animation: "spin 0.8s linear infinite" }} /> : "📡"}
              {liveLoading ? "Fetching..." : "Load Live Hyderabad Data"}
            </button>
            </div>
            <span style={{ fontSize: 12, color: "#9CA3AF" }}>or enter values manually below</span>
          </div>
          {liveTimestamp && <div style={{ marginTop: 10, fontSize: 11, color: "#9CA3AF" }}>Last updated: {liveTimestamp} · WAQI monitoring network</div>}
        </div>

        {/* Main Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 28, alignItems: "start" }}>

          {/* Left */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div style={{ height: 1, flex: 1, background: "#E0E0E0" }} />
              <span style={{ fontSize: 10, color: "#9CA3AF", letterSpacing: "0.12em", textTransform: "uppercase", whiteSpace: "nowrap" }}>Atmospheric Inputs</span>
              <div style={{ height: 1, flex: 1, background: "#E0E0E0" }} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))", gap: 10, marginBottom: 18 }}>
              {fields.map((f) => (
                <div key={f.key} className="field-wrap" style={{ background: "#fff", border: "1.5px solid #E0E0E0", borderRadius: 12, padding: "12px 14px", transition: "all 0.18s" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: "#9CA3AF", letterSpacing: "0.07em", textTransform: "uppercase" }}>{f.label}</label>
                    {f.unit && <span style={{ fontSize: 10, color: "#C0C0C0" }}>{f.unit}</span>}
                  </div>
                  <input type="number" name={f.key} value={form[f.key]} onChange={handleChange} placeholder={f.placeholder} style={{ width: "100%", border: "none", background: "transparent", fontSize: 20, fontWeight: 700, color: "#2C2C2C", padding: 0, fontFamily: "'Outfit', sans-serif" }} />
                  <div style={{ fontSize: 10, color: "#C0C0C0", marginTop: 3 }}>{f.tip}</div>
                </div>
              ))}
            </div>

            <button className="predict-btn" onClick={handleSubmit} disabled={loading} style={{ width: "100%", background: loading ? "#E0E0E0" : "#0077B6", border: "none", borderRadius: 12, color: loading ? "#9CA3AF" : "#fff", fontSize: 15, fontWeight: 700, padding: "15px", cursor: loading ? "not-allowed" : "pointer", transition: "all 0.2s", boxShadow: loading ? "none" : "0 4px 16px rgba(0,119,182,0.25)", fontFamily: "'Outfit', sans-serif" }}>
              {loading ? "Running model..." : "⚡  Predict AQI"}
            </button>

            {error && <div style={{ marginTop: 12, background: "#FEF2F2", border: "1px solid #FCA5A5", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "#DC2626" }}>⚠️ {error}</div>}

            {/* Charts — only show after prediction */}
            {result && (
              <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 16 }}>
                <PollutantChart form={form} />
                <HealthRiskCard category={result.category} />
              </div>
            )}
          </div>

          {/* Right */}
          <div style={{ position: "sticky", top: 80 }}>
            {result ? <ResultCard result={result} /> : (
              <div style={{ background: "#fff", border: "1.5px dashed #E0E0E0", borderRadius: 24, padding: "52px 20px", textAlign: "center" }}>
                <div style={{ fontSize: 44, marginBottom: 12, opacity: 0.25 }}>🌬️</div>
                <p style={{ fontSize: 13, color: "#9CA3AF", lineHeight: 1.7 }}>Load live data or fill in values,<br />then click Predict AQI.</p>
              </div>
            )}

            {/* AQI Scale */}
            <div style={{ background: "#fff", border: "1px solid #E0E0E0", borderRadius: 16, padding: "18px 20px", marginTop: 14 }}>
              <div style={{ fontSize: 10, color: "#9CA3AF", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14, fontWeight: 700 }}>AQI Reference Scale</div>
              {[
                { label: "Good",                  range: "0–50",    color: "#4CAF50" },
                { label: "Moderate",              range: "51–100",  color: "#FFC107" },
                { label: "Unhealthy (Sensitive)", range: "101–150", color: "#FF9800" },
                { label: "Unhealthy",             range: "151–200", color: "#F44336" },
                { label: "Very Unhealthy",        range: "201–300", color: "#9C27B0" },
                { label: "Hazardous",             range: "301+",    color: "#5D1049" },
              ].map((s) => (
                <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 9 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: "#6B7280", flex: 1 }}>{s.label}</span>
                  <span style={{ fontSize: 11, color: "#C0C0C0", fontWeight: 600 }}>{s.range}</span>
                </div>
              ))}
            </div>

            {/* AQI Info */}
            <div style={{ background: "linear-gradient(135deg, #0077B6, #00B4D8)", borderRadius: 16, padding: "20px", marginTop: 14, color: "#fff" }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10, opacity: 0.8 }}>What is AQI?</div>
              <p style={{ fontSize: 13, lineHeight: 1.7, opacity: 0.9 }}>The Air Quality Index measures how clean or polluted the air is. It's calculated from pollutant concentrations like PM2.5, PM10, NO₂, SO₂, CO and O₃.</p>
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.2)", fontSize: 12, opacity: 0.7 }}>
                Hyderabad's AQI is most affected by PM2.5 from vehicular emissions, especially in winter months.
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer style={{ borderTop: "1px solid #E0E0E0", background: "#fff", padding: "20px 48px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 48 }}>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 700, color: "#0077B6" }}>Aerocast</div>
        <div style={{ fontSize: 11, color: "#9CA3AF" }}>Built with React · Flask · Random Forest · WAQI · Hyderabad 2022–2025</div>
      </footer>
    </div>
  );
}
