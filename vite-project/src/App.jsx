import { useEffect, useState } from "react";
import { io } from "socket.io-client";

import Navbar from "./components/Navbar";
import FillLevel from "./components/FillLevel";
import DistanceCard from "./components/DistanceCard";
import StatusCard from "./components/StatusCard";
import FillChart from "./components/FillChart";

function App() {
  // Backend connection status
  const [connectionStatus, setConnectionStatus] = useState("disconnected");

  // Store latest 20 sensor readings for the chart
  const [chartHistory, setChartHistory] = useState([]);

  // Latest ESP32 telemetry
  const [telemetry, setTelemetry] = useState({
    binId: "BIN-001",
    distance: 57.37,
    fillPercentage: 47.37,
    status: "NORMAL",
    lastUpdated: "Waiting for data",
    topic: "waste/bin001/telemetry",
  });

  useEffect(() => {
    // Connect React to Node.js backend
    const socket = io("http://localhost:3001");

    socket.on("connect", () => {
      console.log("Connected to backend:", socket.id);
    });

    // Receive live ESP32 telemetry
    socket.on("telemetry", (data) => {
      console.log("Live ESP32 data:", data);

      // Convert incoming values into numbers
      const fillPercentage = Number(data.fill_percentage);
      const distance = Number(data.distance_cm);

      // Validate incoming readings
      if (
        !Number.isFinite(fillPercentage) ||
        !Number.isFinite(distance) ||
        fillPercentage < 0 ||
        fillPercentage > 100 ||
        distance < 0
      ) {
        console.warn("Invalid telemetry received:", data);
        return;
      }

      // Get timestamp
      const parsedDate = data.receivedAt
        ? new Date(data.receivedAt)
        : new Date();

      const receivedAt = Number.isNaN(parsedDate.getTime())
        ? new Date()
        : parsedDate;

      // Update dashboard values
      setTelemetry({
        binId: data.bin_id || "BIN-001",
        distance: distance,
        fillPercentage: fillPercentage,
        status: data.status || "NORMAL",
        lastUpdated: receivedAt.toLocaleTimeString("en-IN"),
        topic: "waste/bin001/telemetry",
      });

      // Add new reading to chart history
      setChartHistory((previous) => [
        ...previous,
        {
          time: receivedAt.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          value: fillPercentage,
        },
      ].slice(-20));

      setConnectionStatus("connected");
    });

    // Backend connection lost
    socket.on("disconnect", () => {
      console.log("Backend disconnected");
      setConnectionStatus("disconnected");
    });

    // Connection error
    socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error.message);
      setConnectionStatus("disconnected");
    });

    // Cleanup socket when component unmounts
    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <div className="app-shell">

      {/* Navigation */}
      <Navbar connectionStatus={connectionStatus} />

      <main className="dashboard">

        {/* Page heading */}
        <section className="page-heading">
          <div>
            <span className="eyebrow">
              DEVICE MONITORING / {telemetry.binId}
            </span>

            <h1>Smart bin overview</h1>

            <p>
              Monitor capacity, sensor readings and device condition.
            </p>
          </div>

          <div className="last-updated">
            <span>LAST SAMPLE</span>
            <strong>{telemetry.lastUpdated}</strong>
            <small>ESP32 telemetry</small>
          </div>
        </section>

        {/* Main sensor cards */}
        <section className="top-grid">

          <FillLevel
            percentage={telemetry.fillPercentage}
          />

          <DistanceCard
            distance={telemetry.distance}
          />

          <StatusCard
            status={telemetry.status}
            binId={telemetry.binId}
          />

        </section>

        {/* Chart and device information */}
        <section className="lower-grid">

          {/* Live fill-level chart */}
          <FillChart data={chartHistory} />

          {/* Device information */}
          <section className="metric-card device-card">

            <div className="card-heading">
              <div>
                <span className="card-label">
                  DEVICE INFORMATION
                </span>

                <h3>Connection details</h3>
              </div>
            </div>

            <div className="device-details">

              <div>
                <span>Device ID</span>
                <strong>{telemetry.binId}</strong>
              </div>

              <div>
                <span>Controller</span>
                <strong>ESP32</strong>
              </div>

              <div>
                <span>Sensor</span>
                <strong>HC-SR04</strong>
              </div>

              <div>
                <span>MQTT topic</span>
                <strong className="topic-value">
                  {telemetry.topic}
                </strong>
              </div>

              <div>
                <span>Reading method</span>
                <strong>5-sample median</strong>
              </div>

            </div>

            <div className="device-note">
              <span className="note-dot" />

              {connectionStatus === "connected"
                ? "Receiving ESP32 telemetry"
                : "Waiting for ESP32 telemetry"}
            </div>

          </section>

        </section>

        {/* Footer */}
        <footer className="dashboard-footer">
          <span>
            BINWATCH · SMART WASTE MONITORING
          </span>

          <span>
            DEVICE {telemetry.binId}
          </span>
        </footer>

      </main>
    </div>
  );
}

export default App;