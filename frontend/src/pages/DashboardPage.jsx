import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/services/api";
import { getTasks } from "@/services/taskService";
import { getUsers } from "@/services/userService";

function DashboardPage() {
  const [tasks, setTasks] = useState([]);
  const [usersCount, setUsersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      try {
        const [taskList, userList] = await Promise.all([
          getTasks(),
          getUsers(),
        ]);
        if (!ignore) {
          setTasks(taskList);
          setUsersCount(userList.length);
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(
            getApiErrorMessage(error, "Failed to load dashboard data")
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      ignore = true;
    };
  }, []);

  const pendingCount = tasks.filter((t) => t.status === "Pending").length;
  const inProgressCount = tasks.filter(
    (t) => t.status === "In Progress"
  ).length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-600">
              Overview of tasks and users stored in MongoDB (pulseworksDB)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/tasks/new"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-9 bg-blue-600 px-4 text-white hover:bg-blue-700"
              )}
            >
              + Create New Task
            </Link>
            <Link
              to="/tasks"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-9 px-4"
              )}
            >
              Manage Tasks
            </Link>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>Total Tasks</CardDescription>
              <CardTitle className="text-2xl">{tasks.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>Pending</CardDescription>
              <CardTitle className="text-2xl text-gray-700">
                {pendingCount}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>In Progress</CardDescription>
              <CardTitle className="text-2xl text-blue-600">
                {inProgressCount}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>Completed</CardDescription>
              <CardTitle className="text-2xl text-green-600">
                {completedCount}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>Users</CardDescription>
              <CardTitle className="text-2xl">{usersCount}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Recent Tasks */}
        <Card className="bg-white">
          <CardHeader className="border-b border-gray-200 pb-4">
            <CardTitle className="text-lg font-bold">Recent Tasks</CardTitle>
            <CardDescription>
              Latest tasks loaded from the backend API
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-2">
            {loading ? (
              <p className="py-6 text-center text-sm text-gray-500">
                Loading dashboard data...
              </p>
            ) : tasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">
                No tasks found yet. Click &ldquo;+ Create New Task&rdquo; to add
                one.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-600">
                      <th className="py-2 pr-4 font-semibold">Title</th>
                      <th className="py-2 pr-4 font-semibold">Assigned To</th>
                      <th className="py-2 pr-4 font-semibold">Priority</th>
                      <th className="py-2 pr-4 font-semibold">Status</th>
                      <th className="py-2 pr-4 font-semibold">Due Date</th>
                      <th className="py-2 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.slice(0, 5).map((task) => (
                      <tr key={task.id} className="border-b border-gray-100">
                        <td className="py-2.5 pr-4 font-medium text-gray-900">
                          {task.title}
                        </td>
                        <td className="py-2.5 pr-4 text-gray-600">
                          {task.assignedEmployee}
                        </td>
                        <td className="py-2.5 pr-4 text-gray-600">
                          {task.priority}
                        </td>
                        <td className="py-2.5 pr-4 text-gray-600">
                          {task.status}
                        </td>
                        <td className="py-2.5 pr-4 text-gray-600">
                          {task.dueDate}
                        </td>
                        <td className="py-2.5">
                          <Link
                            to={`/tasks/${task.id}`}
                            className="font-medium text-blue-600 hover:underline"
                          >
                            View / Edit
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default DashboardPage;
