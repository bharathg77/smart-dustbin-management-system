#include <algorithm>
#include <WiFi.h>
#include <PubSubClient.h>
#include <WiFiClientSecure.h>
#include <ArduinoJson.h>
#include "certs.h"

const char* ssid = WIFI_SSID;
const char* password = WIFI_PASSWORD;

// HiveMQ credentials
const char* mqttServer = MQTT_SERVER;
const int mqttPort = MQTT_PORT;
const char* mqttUser = MQTT_USERNAME;
const char* mqttPassword = MQTT_PASSWORD;

// Ultrasonic sensor
int trigPin = 33;
int echoPin = 34;

// Dustbin calibration (cm)
const float emptyDistance = 100.0;
const float fullDistance = 10.0;

// Measurements
float currentDistance;
float fillPercentage;

//readings
float readings[5];
float medianDistance;  // current reading

unsigned long previousMillis = 0;

JsonDocument doc;  //Create a JsonDocument

WiFiClientSecure espClient;
PubSubClient client(espClient);

// Reconnection intervals
const unsigned long WIFI_RETRY_INTERVAL = 10000;
const unsigned long MQTT_RETRY_INTERVAL = 5000;

// Reconnection timers
unsigned long lastWiFiRetry = 0;
unsigned long lastMqttRetry = 0;

// Connection states
bool wifiWasConnected = false;
bool mqttAttempted = false;

// Get distance
float getDistance() {

  unsigned long duration;

  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);

  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);

  digitalWrite(trigPin, LOW);

  duration = pulseIn(echoPin, HIGH, 30000UL);

  if (duration == 0) {
    return -1;
  }

  return duration * 0.0343 / 2;
}

// MQTT Connection Function
void connectMQTT() {

  Serial.println("Connecting to HiveMQ...");

  if (client.connect(
        "BIN-001",
        mqttUser,
        mqttPassword,
        "waste/bin001/status",
        1,
        true,
        "OFFLINE")) {

    Serial.println("MQTT Connected!");

    bool statusResult = client.publish("waste/bin001/status", "ONLINE", true);

    if (statusResult) {
      Serial.println("ONLINE status published");
    }

  } else {

    Serial.print("MQTT connection failed. State: ");
    Serial.println(client.state());
  }
}

void maintainConnections() {

  unsigned long currentMillis = millis();

  // Check WiFi connection
  if (WiFi.status() != WL_CONNECTED) {

    if (wifiWasConnected) {
      Serial.println("WiFi Disconnected!");
      wifiWasConnected = false;
      mqttAttempted = false;
    }

    // Retry WiFi after 10 seconds
    if (currentMillis - lastWiFiRetry >= WIFI_RETRY_INTERVAL) {

      lastWiFiRetry = currentMillis;

      Serial.println("Trying WiFi Reconnection...");

      WiFi.reconnect();
    }

    return;
  }

  // WiFi connected
  if (!wifiWasConnected) {

    wifiWasConnected = true;

    Serial.println("WiFi Connected!");

    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());
  }

  // Check MQTT connection
  if (!client.connected()) {

    if (!mqttAttempted || currentMillis - lastMqttRetry >= MQTT_RETRY_INTERVAL) {

      lastMqttRetry = currentMillis;
      mqttAttempted = true;

      connectMQTT();
    }
  }

  // Maintain MQTT connection
  if (client.connected()) {

    client.loop();
  }
}

void setup() {

  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);

  Serial.begin(9600);
  WiFi.mode(WIFI_STA);

  WiFi.setAutoReconnect(true);

  WiFi.begin(ssid, password);

  Serial.println("Connecting to WiFi...");

  espClient.setCACert(root_ca);

  client.setServer(mqttServer, mqttPort);
}

void loop() {

  maintainConnections();

  if (millis() - previousMillis >= 5000) {
    previousMillis = millis();

    int i = 0;
    int error = 0;

    while (i < 5) {
      currentDistance = getDistance();
      delay(200);
      if (currentDistance != -1) {
        readings[i] = currentDistance;
        error = 0;
        i++;
      } else if (currentDistance == -1) {
        error += 1;
        if (error == 10) {
          Serial.print("Error in sensor readings....");
          break;
        }
      }
    }


    if (i == 5) {

      // printing stored readings
      for (int j = 0; j < 5; j++) {
        Serial.print("Readings : ");
        Serial.println(readings[j]);
      }

      std::sort(readings, readings + 5);  // sorted array
      medianDistance = readings[2];

      // Calculate fill percentage
      fillPercentage = ((emptyDistance - medianDistance) / (emptyDistance - fullDistance)) * 100;

      // Limit percentage between 0 and 100
      fillPercentage = constrain(fillPercentage, 0, 100);

      Serial.print("Current Distance: ");
      Serial.print(currentDistance);
      Serial.println(" cm");

      Serial.print("Median Distance: ");
      Serial.print(medianDistance);
      Serial.println(" cm");

      Serial.print("Dustbin Fill Level: ");
      Serial.print(fillPercentage);
      Serial.println("%");


      // printing sorted readings
      for (int k = 0; k < 5; k++) {
        Serial.print("sorted readings : ");
        Serial.println(readings[k]);
      }

      // Dustbin status
      if (fillPercentage >= 80) {
        Serial.println("Status: FULL / COLLECTION REQUIRED");
      } else if (fillPercentage >= 50 && fillPercentage < 80) {
        Serial.println("Status: FILLING");
      } else {
        Serial.println("Status: NORMAL");
      }

      Serial.println("-------------------------");

      // json data
      doc["bin_id"] = "BIN-001";
      doc["distance_cm"] = medianDistance;
      doc["fill_percentage"] = fillPercentage;

      if (fillPercentage >= 80) {
        doc["status"] = "FULL";
      } else if (fillPercentage >= 50 && fillPercentage < 80) {
        doc["status"] = "FILLING";
      } else {
        doc["status"] = "NORMAL";
      }

      // Print JSON
      String output;
      serializeJson(doc, output);
      Serial.println(output);

      // MQTT Publish
      if (client.connected()) {

        bool publishResult = client.publish("waste/bin001/telemetry", output.c_str(), true);

        if (publishResult) {
          Serial.println("MQTT Publish Successful");
        } else {
          Serial.println("MQTT Publish Failed");
        }

      } else {
        Serial.println("MQTT unavailable. Telemetry not sent.");
      }

      delay(1000);

    } else {
      Serial.print("Not sufficient sensor readings....");
      delay(1000);
    }
  }
}
