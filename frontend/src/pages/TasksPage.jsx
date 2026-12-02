import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/services/api";
import { deleteTask, getTasks } from "@/services/taskService";

function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const list = await getTasks();
      setTasks(list);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to load tasks"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    async function fetchInitial() {
      try {
        const list = await getTasks();
        if (!ignore) {
          setTasks(list);
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(getApiErrorMessage(error, "Failed to load tasks"));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchInitial();

    return () => {
      ignore = true;
    };
  }, []);

  const handleDelete = async (id) => {
    setErrorMessage("");
    setStatusMessage("");
    setDeletingId(id);

    try {
      const data = await deleteTask(id);
      setStatusMessage(data.message || "Task deleted successfully!");
      setTasks((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to delete task"));
    } finally {
      setDeletingId(null);
    }
  };

  const filteredTasks =
    statusFilter === "All"
      ? tasks
      : tasks.filter((task) => task.status === statusFilter);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">All Tasks</h1>
            <p className="text-sm text-gray-600">
              View, filter, edit, and delete tasks stored in MongoDB
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-44">
              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </Select>
            </div>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={loadTasks}
              disabled={loading}
              className="h-10"
            >
              Refresh
            </Button>
            <Link
              to="/tasks/new"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-10 bg-blue-600 px-4 text-white hover:bg-blue-700"
              )}
            >
              + New Task
            </Link>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="rounded-md border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700"
          >
            {statusMessage}
          </div>
        )}

        <Card className="bg-white">
          <CardHeader className="border-b border-gray-200 pb-4">
            <CardTitle className="text-lg">
              Task List ({filteredTasks.length})
            </CardTitle>
            <CardDescription>
              Click View / Edit to open task details or update a task
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-3">
            {loading ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Loading tasks...
              </p>
            ) : filteredTasks.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                No tasks found.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <h2 className="font-semibold text-gray-900">
                        {task.title}
                      </h2>
                      <p className="text-sm text-gray-600">
                        {task.description}
                      </p>
                      <p className="text-xs text-gray-500">
                        Assigned: <strong>{task.assignedEmployee}</strong> |
                        Priority: <strong>{task.priority}</strong> | Status:{" "}
                        <strong>{task.status}</strong> | Due:{" "}
                        <strong>{task.dueDate}</strong>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        to={`/tasks/${task.id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" })
                        )}
                      >
                        View / Edit
                      </Link>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={deletingId === task.id}
                        onClick={() => handleDelete(task.id)}
                      >
                        {deletingId === task.id ? "Deleting..." : "Delete"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default TasksPage;
