import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/services/api";
import { getProjectTasks } from "@/services/projectService";

function ProjectTaskList({ projectId, totalTasks }) {
  const [expanded, setExpanded] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const toggleTasks = async () => {
    if (expanded) {
      setExpanded(false);
      return;
    }

    setExpanded(true);
    if (loaded || loading) {
      return;
    }

    setLoading(true);
    setErrorMessage("");
    try {
      const response = await getProjectTasks(projectId);
      setTasks(response.tasks || []);
      setLoaded(true);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "Failed to load project tasks")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-t border-gray-200 pt-3">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-expanded={expanded}
        onClick={toggleTasks}
      >
        {expanded ? "Hide" : "Show"} project tasks ({totalTasks})
      </Button>

      {expanded && (
        <div className="mt-3">
          {loading ? (
            <p className="py-3 text-center text-sm text-gray-500">
              Loading project tasks...
            </p>
          ) : errorMessage ? (
            <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {errorMessage}
            </p>
          ) : tasks.length === 0 ? (
            <p className="py-3 text-sm text-gray-500">
              No tasks are assigned to this project yet.
            </p>
          ) : (
            <ul className="divide-y divide-gray-200 rounded-md border border-gray-200 bg-white">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">
                      {task.title}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Assigned to {task.assignedEmployee || "Unassigned"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-blue-50 px-2 py-1 font-medium text-blue-700">
                      {task.status}
                    </span>
                    <span className="text-gray-600">{task.priority}</span>
                    {task.dueDate && (
                      <span className="text-gray-500">Due {task.dueDate}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default ProjectTaskList;
