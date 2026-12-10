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
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAuth } from "@/context/useAuth";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/services/api";
import { getProjects } from "@/services/projectService";
import { deleteTask, getTasks } from "@/services/taskService";

function TasksPage() {
  const { user } = useAuth();
  const canCreate = user?.role === "Admin" || user?.role === "Manager";
  const isAdmin = user?.role === "Admin";

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const [taskData, projectData] = await Promise.all([
        getTasks({
          search,
          status: statusFilter,
          priority: priorityFilter,
          projectId: projectFilter,
          page,
          limit: 6,
        }),
        getProjects().catch(() => ({ projects: [] })),
      ]);

      setTasks(taskData.tasks || []);
      setPagination(
        taskData.pagination || { total: 0, page: 1, totalPages: 1 }
      );
      setProjects(projectData.projects || []);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to load tasks"));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, projectFilter, page]);

  useEffect(() => {
    let ignore = false;

    async function fetchTasksInEffect() {
      try {
        const [taskData, projectData] = await Promise.all([
          getTasks({
            search,
            status: statusFilter,
            priority: priorityFilter,
            projectId: projectFilter,
            page,
            limit: 6,
          }),
          getProjects().catch(() => ({ projects: [] })),
        ]);
        if (!ignore) {
          setTasks(taskData.tasks || []);
          setPagination(
            taskData.pagination || { total: 0, page: 1, totalPages: 1 }
          );
          setProjects(projectData.projects || []);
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

    fetchTasksInEffect();

    return () => {
      ignore = true;
    };
  }, [search, statusFilter, priorityFilter, projectFilter, page]);

  useEffect(() => {
    const refreshAssignedTasks = () => {
      void loadTasks();
    };

    window.addEventListener("pulseworks:task-assigned", refreshAssignedTasks);
    return () =>
      window.removeEventListener(
        "pulseworks:task-assigned",
        refreshAssignedTasks
      );
  }, [loadTasks]);

  const handleDelete = async (id) => {
    setErrorMessage("");
    setStatusMessage("");
    setDeletingId(id);

    try {
      const data = await deleteTask(id);
      setStatusMessage(data.message || "Task deleted successfully!");
      await loadTasks();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to delete task"));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Task Management</h1>
            <p className="text-sm text-gray-600">
              Role-scoped tasks ({user?.role}) with search, filters, and
              pagination
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
            {canCreate && (
              <Link
                to="/tasks/new"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-10 bg-blue-600 px-4 text-white hover:bg-blue-700"
                )}
              >
                + New Task
              </Link>
            )}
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
            <div className="space-y-3">
              <div>
                <CardTitle className="text-lg">
                  Tasks ({pagination.total})
                </CardTitle>
                <CardDescription>
                  Click View / Edit to open details, update status, or generate
                  an AI summary
                </CardDescription>
              </div>

              {/* Search & Filters */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  placeholder="Search title, description, assignee..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
                <Select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="In Review">In Review</option>
                  <option value="Completed">Completed</option>
                </Select>
                <Select
                  aria-label="Filter by priority"
                  value={priorityFilter}
                  onChange={(e) => {
                    setPriorityFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Priorities</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </Select>
                <Select
                  aria-label="Filter by project"
                  value={projectFilter}
                  onChange={(e) => {
                    setProjectFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-3">
            {loading ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Loading tasks...
              </p>
            ) : tasks.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                No tasks found.
              </p>
            ) : (
              <div className="space-y-3">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3">
                      {task.image?.url && (
                        <img
                          src={task.image.url}
                          alt={task.title}
                          className="size-16 shrink-0 rounded border border-gray-300 object-cover"
                        />
                      )}
                      <div className="space-y-1">
                        <h2 className="font-semibold text-gray-900">
                          {task.title}
                        </h2>
                        <p className="text-sm text-gray-600">
                          {task.description}
                        </p>
                        {task.aiSummary && (
                          <p className="rounded bg-blue-50 px-2 py-1 text-xs text-blue-800">
                            <strong>AI Summary:</strong> {task.aiSummary}
                          </p>
                        )}
                        <p className="text-xs text-gray-500">
                          Project:{" "}
                          <strong>{task.project?.name || "General"}</strong> |
                          Assigned: <strong>{task.assignedEmployee}</strong> |
                          Priority: <strong>{task.priority}</strong> | Status:{" "}
                          <strong>{task.status}</strong> | Due:{" "}
                          <strong>{task.dueDate}</strong>
                        </p>
                      </div>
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
                      {isAdmin && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={deletingId === task.id}
                          onClick={() => handleDelete(task.id)}
                        >
                          {deletingId === task.id ? "Deleting..." : "Delete"}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-xs text-gray-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
              >
                Next
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default TasksPage;
