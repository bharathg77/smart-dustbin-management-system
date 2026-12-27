export default function Navbar({ connectionStatus = "preview" }) {
  const statusText = {
    connected: "MQTT connected",
    disconnected: "MQTT disconnected",
    preview: "Preview mode",
  };

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div className="brand-mark">
            <span />
            <span />
            <span />
          </div>

          <div className="brand-copy">
            <h2>BinWatch</h2>
            <span>SMART WASTE MONITORING</span>
          </div>
        </div>

        <div className="topbar-right">
          <div className="breadcrumb">
            <span>MONITORING</span>
            <span className="breadcrumb-slash">/</span>
            <strong>OVERVIEW</strong>
          </div>

          <div className={`connection-pill ${connectionStatus}`}>
            <span className="connection-dot" />
            {statusText[connectionStatus]}
          </div>
        </div>
      </div>
    </header>
  );
}