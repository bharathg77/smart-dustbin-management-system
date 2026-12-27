# Smart Dustbin Management System

An IoT-based smart dustbin monitoring project built with an ESP32, an HC-SR04 ultrasonic sensor, MQTT, a Node.js backend, and a React dashboard.

> **Current scope:** This release monitors **one dustbin: BIN-001**. Multi-bin monitoring is a planned future enhancement and is not implemented in the current version.

## Project overview

The ESP32 measures the distance from the ultrasonic sensor to the waste surface. It takes five valid readings, uses their median to reduce noise, estimates the fill percentage, and assigns a status:

| Fill level | Status |
|---|---|
| Below 50% | NORMAL |
| 50% to below 80% | FILLING |
| 80% or above | FULL |

The ESP32 publishes telemetry to HiveMQ Cloud using MQTT over TLS. The Node.js backend subscribes to the telemetry topic and makes the latest reading available to the React dashboard through HTTP and Socket.IO.

## Features

- ESP32-based waste-level measurement with an HC-SR04 ultrasonic sensor.
- Five-reading median filter to reduce noisy measurements.
- Configurable empty and full distance calibration.
- NORMAL, FILLING, and FULL status classification.
- MQTT telemetry publishing and ONLINE/OFFLINE status reporting.
- TLS certificate verification for the ESP32-to-broker connection.
- Node.js and Express backend with MQTT subscription.
- React dashboard using Socket.IO for live telemetry updates.

## System architecture

```text
HC-SR04 Ultrasonic Sensor
          |
          v
      ESP32 (BIN-001)
  - Read distance
  - Median filtering
  - Calculate fill percentage
          |
          | MQTT over TLS
          v
       HiveMQ Cloud
          |
          | MQTT subscription
          v
    Node.js / Express Backend
       |              |
       | HTTP API     | Socket.IO event
       v              v
            React Dashboard
```

## Hardware

| Component | Purpose |
|---|---|
| ESP32 development board | Reads the sensor and publishes telemetry |
| HC-SR04 ultrasonic sensor | Measures the distance to the waste surface |
| Voltage divider or level shifter | Safely reduces the ECHO signal for the ESP32 |
| Jumper wires and suitable power supply | Connections and power |

### Current ESP32 pin connections

| HC-SR04 pin | ESP32 pin |
|---|---:|
| TRIG | GPIO 33 |
| ECHO | GPIO 34, through a voltage divider or level shifter |
| VCC | 5V, subject to the sensor board's requirements |
| GND | GND |

**Electrical safety:** HC-SR04 ECHO is commonly a 5V signal. Do not connect it directly to an ESP32 GPIO. Use a voltage divider or suitable level shifter so the ESP32 input stays within its 3.3V limit.

## Firmware calibration

The current firmware uses these configured distance values:

| Setting | Value | Meaning |
|---|---:|---|
| `emptyDistance` | 100 cm | Distance when the bin is treated as empty |
| `fullDistance` | 10 cm | Distance when the bin is treated as full |

Adjust these values to match the physical bin dimensions and sensor mounting position. The fill percentage is an estimate based on this calibration.

## MQTT topics and payload

The current implementation is configured for **BIN-001**.

| Topic | Purpose |
|---|---|
| `waste/bin001/telemetry` | ESP32 publishes distance, fill percentage, and status |
| `waste/bin001/status` | ESP32 publishes ONLINE; the MQTT Last Will reports OFFLINE after an unexpected disconnect |

Example telemetry payload:

```json
{
  "bin_id": "BIN-001",
  "distance_cm": 35.42,
  "fill_percentage": 71.75,
  "status": "FILLING"
}
```

The values above are illustrative, not live readings.

## Backend API and live updates

The backend currently exposes:

| Endpoint / event | Purpose |
|---|---|
| `GET /api/health` | Reports backend status and MQTT connection state |
| `GET /api/telemetry` | Returns the latest received telemetry |
| Socket.IO `telemetry` event | Pushes new telemetry to connected dashboard clients |

The backend listens on port `3001` by default. The Vite development server is configured to run on port `5173`.

## Repository structure

```text
smart-dustbin-dashboard/
├── firmware/
│   ├── ESP32-Smart-Dustbuin-Management-System.ino
│   └── certs.h
├── vite-project/
│   ├── server/
│   │   ├── index.js
│   │   ├── package.json
│   │   └── .env              # Local configuration; not committed
│   ├── src/
│   │   ├── components/
│   │   ├── App.jsx
│   │   └── ...
│   ├── package.json
│   └── ...
├── .gitignore
└── README.md
```

## Technology stack

- **Firmware:** ESP32 Arduino framework, Wi-Fi, PubSubClient, WiFiClientSecure, ArduinoJson
- **Messaging:** MQTT with HiveMQ Cloud
- **Backend:** Node.js, Express, MQTT.js, Socket.IO
- **Frontend:** React, Vite, Socket.IO Client

## Setup

### 1. Configure and upload the ESP32 firmware

1. Open the firmware sketch in Arduino IDE.
2. Install the required ArduinoJson library (the sketch uses the ArduinoJson 7 `JsonDocument` API) and PubSubClient. Wi-Fi and TLS support are provided by the ESP32 Arduino core.
3. Configure the Wi-Fi and HiveMQ connection values using your existing local configuration method. Do not commit real passwords, tokens, or private keys.
4. Ensure `certs.h` contains the correct trusted Root CA certificate for your MQTT broker.
5. Check the sensor wiring and calibration values, compile the sketch, and upload it to the ESP32.

### 2. Configure and start the backend

From the repository root:

```bash
cd vite-project/server
npm install
```

Create a local `.env` file in `vite-project/server/` with the variables expected by `server/index.js`:

```dotenv
MQTT_HOST=your-hivemq-cluster-hostname
MQTT_PORT=8883
MQTT_USERNAME=your-mqtt-username
MQTT_PASSWORD=your-mqtt-password
MQTT_TOPIC=waste/bin001/telemetry
PORT=3001
```

Use your actual local broker values in your own `.env` file. Keep this file out of Git and never publish its real values. The MQTT host value should be the broker hostname, without an `mqtts://` prefix.

Start the backend:

```bash
node index.js
```

### 3. Start the frontend

Open a second terminal from the repository root:

```bash
cd vite-project
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The backend should be running and connected to HiveMQ, and the ESP32 should be publishing telemetry for live readings to appear.

## Current limitations

- Only one dustbin, **BIN-001**, is supported by the current firmware and dashboard flow.
- The fill estimate depends on correct sensor placement and distance calibration.
- Live updates require the ESP32, Wi-Fi, MQTT broker, backend, and dashboard to be available.
- The project should be tested with the actual assembled hardware before relying on its measurements.

## Future roadmap

Multi-bin support is a planned next stage. Possible implementation steps include:

1. Give every physical dustbin a unique ID (for example, BIN-001, BIN-002, and BIN-003).
2. Publish telemetry on a separate topic for each bin, such as `waste/bin002/telemetry`.
3. Update the backend to subscribe to the bin topic pattern and store the latest reading separately for each bin.
4. Update the dashboard to display all registered bins and their individual fill levels and statuses.
5. Add location information, collection alerts, and historical readings.

Other planned enhancements include a map view, collection-management workflow, historical analytics, and improved device-health monitoring. These features are not part of the current single-bin version.

## Security notes

- Never commit real Wi-Fi passwords, MQTT credentials, API keys, access tokens, or private keys.
- Keep local environment files such as `.env` out of Git.
- A public Root CA certificate can generally be committed; a private key or credential must not be.
- If credentials were ever pushed to a public repository, rotate them. Removing a file in a later commit does not erase the values from earlier Git history.

## License

No license has been added yet. Add a `LICENSE` file before explicitly allowing others to reuse, modify, or distribute this project.
