import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, X } from "lucide-react";
import { useAuth } from "@/context/useAuth";
import { API_BASE_URL } from "@/services/api";
import { io } from "socket.io-client";

function TaskAssignmentNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const timers = useRef(new Map());

  useEffect(() => {
    if (user?.role !== "Employee") {
      return undefined;
    }

    const activeTimers = timers.current;
    const socketUrl = new URL(API_BASE_URL, window.location.origin).origin;
    const socket = io(socketUrl, {
      withCredentials: true,
    });

    socket.on("task:assigned", (payload) => {
      if (!payload?.task?.id || !payload.task.title) {
        return;
      }

      window.dispatchEvent(new Event("pulseworks:task-assigned"));

      const id = `${payload.task.id}-${Date.now()}`;
      setNotifications((current) => [
        ...current
          .filter((notification) => notification.userId === user.id)
          .slice(-2),
        { id, userId: user.id, ...payload },
      ]);

      const timer = window.setTimeout(() => {
        setNotifications((current) =>
          current.filter((notification) => notification.id !== id)
        );
        timers.current.delete(id);
      }, 8000);
      timers.current.set(id, timer);
    });

    return () => {
      socket.disconnect();
      activeTimers.forEach((timer) => window.clearTimeout(timer));
      activeTimers.clear();
    };
  }, [user?.id, user?.role]);

  const dismissNotification = (id) => {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setNotifications((current) =>
      current.filter((notification) => notification.id !== id)
    );
  };

  const visibleNotifications = notifications.filter(
    (notification) => notification.userId === user?.id
  );

  if (user?.role !== "Employee" || visibleNotifications.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed right-4 top-20 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3"
    >
      {visibleNotifications.map(({ id, task, assignedBy }) => (
        <section
          key={id}
          className="rounded-lg border border-blue-100 bg-white p-4 shadow-lg"
          role="status"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Bell className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold text-gray-900">New task assigned</h2>
                <button
                  type="button"
                  aria-label="Dismiss task notification"
                  className="-mr-1 -mt-1 rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                  onClick={() => dismissNotification(id)}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-1 text-sm font-medium text-gray-800">{task.title}</p>
              <p className="mt-1 text-xs text-gray-500">
                Assigned by {assignedBy || "your administrator"}
                {task.project ? ` | ${task.project}` : ""}
              </p>
              <Link
                to={`/tasks/${task.id}`}
                onClick={() => dismissNotification(id)}
                className="mt-3 inline-flex text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                View task
              </Link>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

export default TaskAssignmentNotifications;
