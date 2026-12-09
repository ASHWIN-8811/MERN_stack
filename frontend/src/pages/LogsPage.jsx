import { useCallback, useEffect, useState } from "react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getApiErrorMessage } from "@/services/api";
import { getLogs } from "@/services/logService";

function LogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchLogs = useCallback(async () => {
    try {
      const data = await getLogs();
      setLogs(data.logs || []);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to load logs"));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLogs = useCallback(() => {
    setLoading(true);
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    let ignore = false;

    getLogs()
      .then((data) => {
        if (!ignore) {
          setLogs(data.logs || []);
          setErrorMessage("");
        }
      })
      .catch((error) => {
        if (!ignore) {
          setErrorMessage(getApiErrorMessage(error, "Failed to load logs"));
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">User Activity Logs</h1>
            <p className="text-sm text-gray-600">
              See who performed each action and what changed
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={loadLogs}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>

        <Card className="bg-white">
          <CardHeader className="border-b border-gray-200 pb-4">
            <CardTitle className="text-lg">Recent actions</CardTitle>
            <CardDescription>
              Showing up to 100 user actions from the active audit log
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-3">
            {errorMessage ? (
              <p role="alert" className="py-6 text-center text-sm text-red-600">
                {errorMessage}
              </p>
            ) : loading ? (
              <p className="py-6 text-center text-sm text-gray-500">
                Loading logs...
              </p>
            ) : logs.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">
                No log entries yet.
              </p>
            ) : (
              <div className="space-y-2">
                {logs.map((entry, index) => (
                  <article
                    key={`${entry.timestamp}-${index}`}
                    className="rounded-md border border-gray-200 bg-gray-50 p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold uppercase text-blue-700">
                        {entry.actor?.role || "User"}
                      </span>
                      <time
                        className="text-xs text-gray-500"
                        dateTime={entry.timestamp}
                      >
                        {new Date(entry.timestamp).toLocaleString()}
                      </time>
                    </div>
                    <p className="mt-2 text-sm font-medium text-gray-900">
                      <span className="font-semibold">
                        {entry.actor?.name || entry.actor?.email || "Unknown user"}
                      </span>{" "}
                      {entry.action} {entry.entity}
                      {entry.details?.name ? `: ${entry.details.name}` : ""}
                    </p>
                    {entry.actor?.email && (
                      <p className="mt-1 text-xs text-gray-500">
                        {entry.actor.email}
                      </p>
                    )}
                    {Object.keys(entry.details || {}).length > 0 && (
                      <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                        {Object.entries(entry.details).map(([key, value]) => (
                          <div key={key} className="flex gap-1">
                            <dt className="font-medium">{key}:</dt>
                            <dd>
                              {typeof value === "object"
                                ? JSON.stringify(value)
                                : String(value)}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </article>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default LogsPage;
