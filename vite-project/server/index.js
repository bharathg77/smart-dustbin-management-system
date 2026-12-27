require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const mqtt = require("mqtt");
const { Server } = require("socket.io");

// Express server
const app = express();
const server = http.createServer(app);

app.use(cors({
  origin: "http://localhost:5173",
}));

// Socket.IO server
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

// Latest received telemetry
let latestTelemetry = null;

app.get("/api/health", (req, res) => {
  res.json({
    server: "running",
    mqtt: mqttClient.connected,
  });
});

app.get("/api/telemetry", (req, res) => {
  res.json(latestTelemetry || { message: "No telemetry received yet" });
});

// Validate credentials
const required = [
  "MQTT_HOST",
  "MQTT_USERNAME",
  "MQTT_PASSWORD",
  "MQTT_TOPIC",
];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
}

// Connect to HiveMQ using TLS
const mqttClient = mqtt.connect({
  host: process.env.MQTT_HOST,
  port: Number(process.env.MQTT_PORT || 8883),
  protocol: "mqtts",
  username: process.env.MQTT_USERNAME,
  password: process.env.MQTT_PASSWORD,
  clientId: `binwatch-server-${Date.now()}`,
  clean: true,
  connectTimeout: 30000,
  reconnectPeriod: 5000,
});

// MQTT connection
mqttClient.on("connect", () => {
  console.log("Connected to HiveMQ!");

  mqttClient.subscribe(
    process.env.MQTT_TOPIC,
    { qos: 1 },
    (error) => {
      if (error) {
        console.error("Subscription failed:", error.message);
      } else {
        console.log("Subscribed to:", process.env.MQTT_TOPIC);
      }
    }
  );
});

// Receive ESP32 messages
mqttClient.on("message", (topic, payload) => {
  try {
    const data = JSON.parse(payload.toString());

    latestTelemetry = {
      ...data,
      receivedAt: new Date().toISOString(),
    };

    console.log("Telemetry received:", latestTelemetry);

    // Forward data to React
    io.emit("telemetry", latestTelemetry);

  } catch (error) {
    console.error("Invalid MQTT JSON:", error.message);
  }
});

mqttClient.on("reconnect", () => {
  console.log("Reconnecting to HiveMQ...");
});

mqttClient.on("error", (error) => {
  console.error("MQTT error:", error.message);
});

// React client connection
io.on("connection", (socket) => {
  console.log("React dashboard connected:", socket.id);

  // Send latest reading to newly connected dashboard
  if (latestTelemetry) {
    socket.emit("telemetry", latestTelemetry);
  }
});

// Start backend
const PORT = Number(process.env.PORT || 3001);

server.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});