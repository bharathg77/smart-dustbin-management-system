export default function StatusCard({
  status = "NORMAL",
  binId = "BIN-001",
}) {
  const normalizedStatus = status.toUpperCase();

  const descriptions = {
    NORMAL: "Bin is operating within its normal capacity range.",
    FILLING: "Bin is filling up. Collection planning may be needed.",
    FULL: "Bin has reached its full threshold. Collection required.",
  };

  const activeStatus = ["NORMAL", "FILLING", "FULL"].includes(
    normalizedStatus
  )
    ? normalizedStatus
    : "NORMAL";

  return (
    <section className="metric-card status-card">
      <div className="card-heading">
        <div>
          <span className="card-label">DEVICE CONDITION</span>
          <h3>Current status</h3>
        </div>

        <span className="device-id">{binId}</span>
      </div>

      <div className={`status-badge ${activeStatus.toLowerCase()}`}>
        <span />
        {activeStatus}
      </div>

      <p className="card-description status-description">
        {descriptions[activeStatus]}
      </p>

      <div className="status-divider" />

      <div className="status-ranges">
        <div className={activeStatus === "NORMAL" ? "range-active" : ""}>
          <span className="range-dot normal-dot" />
          <span>Normal</span>
          <strong>0–49%</strong>
        </div>

        <div className={activeStatus === "FILLING" ? "range-active" : ""}>
          <span className="range-dot filling-dot" />
          <span>Filling</span>
          <strong>50–79%</strong>
        </div>

        <div className={activeStatus === "FULL" ? "range-active" : ""}>
          <span className="range-dot full-dot" />
          <span>Full</span>
          <strong>80–100%</strong>
        </div>
      </div>
    </section>
  );
}