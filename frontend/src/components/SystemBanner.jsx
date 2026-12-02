import { useEffect, useState } from "react";

const STATUS_CONFIG = {
  Online: {
    barClass: "bg-green-50 border-b border-green-200 text-green-800",
    dotClass: "bg-green-600",
    message: "All PulseWorks-AI services and database connections are running normally.",
  },
  Maintenance: {
    barClass: "bg-yellow-50 border-b border-yellow-200 text-yellow-800",
    dotClass: "bg-yellow-500",
    message: "Scheduled system maintenance is in progress. Some updates may be slower.",
  },
  Offline: {
    barClass: "bg-red-50 border-b border-red-200 text-red-800",
    dotClass: "bg-red-600",
    message: "System is currently offline. Please check your backend server connection.",
  },
};

function SystemBanner() {
  const [systemStatus, setSystemStatus] = useState("Online");
  const [currentTime, setCurrentTime] = useState(() =>
    new Date().toLocaleString()
  );

  const appName = "PulseWorks-AI";
  const environment = import.meta.env.MODE || "development";
  const activeConfig = STATUS_CONFIG[systemStatus] || STATUS_CONFIG.Online;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleString());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className={`w-full px-4 py-2 text-xs sm:text-sm ${activeConfig.barClass}`}>
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className={`inline-block size-2.5 rounded-full ${activeConfig.dotClass}`} />
            {appName}
          </span>
          <span className="rounded bg-white/70 px-2 py-0.5 text-xs font-medium uppercase">
            Env: {environment}
          </span>
          <span className="font-medium">Status: {systemStatus}</span>
          <span>— {activeConfig.message}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs">{currentTime}</span>
          <div className="flex items-center gap-1">
            {["Online", "Maintenance", "Offline"].map((statusOption) => (
              <button
                key={statusOption}
                type="button"
                onClick={() => setSystemStatus(statusOption)}
                className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                  systemStatus === statusOption
                    ? "border-gray-800 bg-gray-800 text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
                }`}
              >
                {statusOption}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SystemBanner;
