
export default function FillChart({ data = [] }) {
  const points = data.slice(-20).map((item, index, array) => ({
    ...item,
    x:
      array.length === 1
        ? 375
        : 60 + index * (630 / (array.length - 1)),
    y: 174 - Math.max(0, Math.min(100, item.value)) * 1.28,
  }));

  const linePath = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} 174 L ${points[0].x} 174 Z`
      : "";

  const latestValue = data.length
    ? Number(data[data.length - 1].value).toFixed(2)
    : "--";

  return (
    <section className="metric-card chart-card">
      <div className="chart-heading">
        <div>
          <span className="card-label">SENSOR HISTORY</span>
          <h3>Fill level over time</h3>
          <p>Live ESP32 capacity readings</p>
        </div>

        <span className="chart-period">LIVE</span>
      </div>

      <div className="chart-container">
        {points.length > 0 ? (
          <svg
            viewBox="0 0 720 220"
            className="chart-svg"
            role="img"
            aria-label="Live dustbin fill-level history"
          >
            {[46, 78, 110, 142, 174].map((y, index) => (
              <g key={y}>
                <line
                  x1="45"
                  y1={y}
                  x2="690"
                  y2={y}
                  className="chart-grid"
                />

                <text
                  x="34"
                  y={y + 4}
                  className="chart-axis-label"
                >
                  {100 - index * 25}%
                </text>
              </g>
            ))}

            {points.length > 1 && (
              <path d={areaPath} className="chart-area" />
            )}

            {points.length > 1 && (
              <path
                d={linePath}
                className="chart-line"
                fill="none"
              />
            )}

            {points.map((point) => (
              <circle
                key={`${point.time}-${point.x}`}
                cx={point.x}
                cy={point.y}
                r="4"
                className="chart-point"
              />
            ))}

            {points.map((point, index) => {
              const showLabel =
                index === 0 ||
                index === points.length - 1 ||
                index === Math.floor((points.length - 1) / 2);

              return showLabel ? (
                <text
                  key={`time-${point.time}-${index}`}
                  x={point.x}
                  y="202"
                  textAnchor="middle"
                  className="chart-time-label"
                >
                  {point.time}
                </text>
              ) : null;
            })}
          </svg>
        ) : (
          <div className="chart-empty">
            Waiting for ESP32 readings...
          </div>
        )}
      </div>

      <div className="chart-footer">
        <div className="chart-legend">
          <span />
          Fill percentage
        </div>

        <strong>{latestValue}% current level</strong>
      </div>
    </section>
  );
}
