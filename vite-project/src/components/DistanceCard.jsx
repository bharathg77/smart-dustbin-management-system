export default function DistanceCard({ distance = 57.37 }) {
  const emptyDistance = 100;
  const fullDistance = 10;

  const progress = Math.max(
    0,
    Math.min(
      100,
      ((emptyDistance - distance) /
        (emptyDistance - fullDistance)) *
        100
    )
  );

  return (
    <section className="metric-card distance-card">
      <div className="card-heading">
        <div>
          <span className="card-label">ULTRASONIC SENSOR</span>
          <h3>Measured distance</h3>
        </div>

        <span className="sensor-icon">↕</span>
      </div>

      <div className="distance-value">
        {distance.toFixed(2)}
        <span>cm</span>
      </div>

      <p className="card-description">
        Distance between the sensor and the waste surface.
      </p>

      <div className="distance-track">
        <div
          className="distance-track-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="distance-scale">
        <span>100 cm · Empty</span>
        <span>10 cm · Full</span>
      </div>

      <div className="reading-footer">
        <span>Sensor</span>
        <strong>HC-SR04</strong>
      </div>
    </section>
  );
}