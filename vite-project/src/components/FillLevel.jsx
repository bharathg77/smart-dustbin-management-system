export default function FillLevel({ percentage = 47.37 }) {
  const circumference = 2 * Math.PI * 68;
  const progress = (percentage / 100) * circumference;

  return (
    <section className="metric-card fill-card">
      <div className="card-heading">
        <div>
          <span className="card-label">CAPACITY OVERVIEW</span>
          <h3>Bin fill level</h3>
        </div>

        <span className="small-tag">LIVE READING</span>
      </div>

      <div className="fill-content">
        <div
          className="gauge"
          role="img"
          aria-label={`Dustbin ${percentage.toFixed(2)} percent full`}
        >
          <svg viewBox="0 0 160 160">
            <circle
              className="gauge-track"
              cx="80"
              cy="80"
              r="68"
            />

            <circle
              className="gauge-progress"
              cx="80"
              cy="80"
              r="68"
              strokeDasharray={`${progress} ${circumference}`}
            />
          </svg>

          <div className="gauge-center">
            <strong>{percentage.toFixed(2)}%</strong>
            <span>FILLED</span>
          </div>
        </div>

        <div className="fill-copy">
          <span className="metric-overline">AVAILABLE CAPACITY</span>

          <strong>{(100 - percentage).toFixed(2)}%</strong>

          <p>
            Remaining space available inside the dustbin.
          </p>

          <div className="fill-note">
            <span className="legend-dot" />
            Collection threshold at 80%
          </div>
        </div>
      </div>

      <div className="card-bottom">
        <span>0% — Empty</span>
        <span>100% — Full</span>
      </div>
    </section>
  );
}