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
import { useAuth } from "@/context/useAuth";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/services/api";
import { getDashboardStats } from "@/services/dashboardService";

function AdminDashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      try {
        const data = await getDashboardStats();
        if (!ignore) {
          setDashboard(data);
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(
            getApiErrorMessage(error, "Failed to load admin workspace")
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

  const stats = dashboard?.stats || {};
  const taskSummary = dashboard?.taskSummary || {};
  const projectProgress = dashboard?.projectProgress || [];
  const recentTasks = dashboard?.recentTasks || [];
  const recentUsers = dashboard?.recentUsers || [];

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Admin Workspace Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">
                {isAdmin ? "Admin Workspace" : "Manager Workspace"}
              </h1>
              <span className="rounded bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                {user?.role} Access
              </span>
            </div>
            <p className="text-sm text-gray-600">
              Signed in as <strong>{user?.email}</strong> · Full management
              controls enabled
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
            {isAdmin && (
              <Link
                to="/users"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-9 px-4"
                )}
              >
                Manage Users
              </Link>
            )}
            <Link
              to="/projects"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-9 px-4"
              )}
            >
              Projects
            </Link>
            <Link
              to="/teams"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-9 px-4"
              )}
            >
              Teams
            </Link>
            <Link
              to="/employees"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-9 px-4"
              )}
            >
              Employees
            </Link>
            <Link
              to="/ai-chat"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-9 px-4"
              )}
            >
              AI Chat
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

        {/* Full Admin Stats Grid */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {isAdmin && (
            <Card className="bg-white">
              <CardHeader className="pb-2">
                <CardDescription>Total / Active Users</CardDescription>
                <CardTitle className="text-xl">
                  {stats.totalUsers ?? 0} / {stats.activeUsers ?? 0}
                </CardTitle>
              </CardHeader>
            </Card>
          )}
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>Total Teams</CardDescription>
              <CardTitle className="text-xl">{stats.totalTeams ?? 0}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>Projects (Active / Done)</CardDescription>
              <CardTitle className="text-xl">
                {stats.totalProjects ?? 0} ({stats.activeProjects ?? 0} /{" "}
                {stats.completedProjects ?? 0})
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>All Tasks</CardDescription>
              <CardTitle className="text-xl">{taskSummary.total ?? 0}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>Completed Tasks</CardDescription>
              <CardTitle className="text-xl text-green-600">
                {taskSummary.completed ?? 0}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardDescription>Overdue Tasks</CardDescription>
              <CardTitle className="text-xl text-red-600">
                {taskSummary.overdue ?? 0}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Task Breakdown + Project Progress */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="bg-white lg:col-span-5">
            <CardHeader className="border-b border-gray-200 pb-3">
              <CardTitle className="text-lg">Task Status Summary</CardTitle>
              <CardDescription>
                Organization-wide task breakdown
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-3 text-sm">
              <div className="flex justify-between rounded bg-gray-50 px-3 py-2">
                <span>Pending</span>
                <strong>{taskSummary.pending ?? 0}</strong>
              </div>
              <div className="flex justify-between rounded bg-blue-50 px-3 py-2 text-blue-800">
                <span>In Progress</span>
                <strong>{taskSummary.inProgress ?? 0}</strong>
              </div>
              <div className="flex justify-between rounded bg-yellow-50 px-3 py-2 text-yellow-800">
                <span>In Review</span>
                <strong>{taskSummary.inReview ?? 0}</strong>
              </div>
              <div className="flex justify-between rounded bg-green-50 px-3 py-2 text-green-800">
                <span>Completed</span>
                <strong>{taskSummary.completed ?? 0}</strong>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white lg:col-span-7">
            <CardHeader className="border-b border-gray-200 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Project Progress</CardTitle>
                  <CardDescription>
                    Completion across active projects
                  </CardDescription>
                </div>
                <Link
                  to="/projects"
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  View all →
                </Link>
              </div>
            </CardHeader>
            <CardContent className="pt-3">
              {loading ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  Loading progress...
                </p>
              ) : projectProgress.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  No projects created yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {projectProgress.map((proj) => (
                    <div
                      key={proj.id}
                      className="space-y-1.5 rounded border border-gray-200 bg-gray-50 p-3"
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-gray-900">
                          {proj.name}
                        </span>
                        <span className="text-xs text-gray-600">
                          {proj.status} · {proj.completedTasks}/{proj.totalTasks}{" "}
                          tasks ({proj.progress}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded bg-gray-200">
                        <div
                          className="h-full bg-blue-600"
                          style={{ width: `${proj.progress}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Admin-Only Recent Users Overview */}
        {isAdmin && (
          <Card className="bg-white">
            <CardHeader className="border-b border-gray-200 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">
                    User Accounts Overview
                  </CardTitle>
                  <CardDescription>
                    Manage user roles and account status from MongoDB
                  </CardDescription>
                </div>
                <Link
                  to="/users"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" })
                  )}
                >
                  Open User Management
                </Link>
              </div>
            </CardHeader>
            <CardContent className="pt-3">
              {recentUsers.length === 0 ? (
                <p className="py-4 text-center text-sm text-gray-500">
                  No users found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-gray-600">
                        <th className="py-2 pr-4 font-semibold">Name</th>
                        <th className="py-2 pr-4 font-semibold">Email</th>
                        <th className="py-2 pr-4 font-semibold">Role</th>
                        <th className="py-2 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentUsers.map((u) => (
                        <tr key={u.id} className="border-b border-gray-100">
                          <td className="py-2 pr-4 font-medium text-gray-900">
                            {u.fullName}
                          </td>
                          <td className="py-2 pr-4 text-gray-600">{u.email}</td>
                          <td className="py-2 pr-4">
                            <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                              {u.role}
                            </span>
                          </td>
                          <td className="py-2">
                            <span
                              className={`rounded px-2 py-0.5 text-xs font-medium ${
                                u.isActive
                                  ? "bg-green-100 text-green-700"
                                  : "bg-gray-200 text-gray-700"
                              }`}
                            >
                              {u.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Recent Tasks */}
        <Card className="bg-white">
          <CardHeader className="border-b border-gray-200 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-bold">
                  All Recent Tasks
                </CardTitle>
                <CardDescription>
                  Create, assign, edit, and manage tasks across the workspace
                </CardDescription>
              </div>
              <Link
                to="/tasks"
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                Manage all tasks →
              </Link>
            </div>
          </CardHeader>

          <CardContent className="pt-2">
            {loading ? (
              <p className="py-6 text-center text-sm text-gray-500">
                Loading tasks...
              </p>
            ) : recentTasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">
                No tasks found yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-600">
                      <th className="py-2 pr-4 font-semibold">Title</th>
                      <th className="py-2 pr-4 font-semibold">Image</th>
                      <th className="py-2 pr-4 font-semibold">Project</th>
                      <th className="py-2 pr-4 font-semibold">Assigned To</th>
                      <th className="py-2 pr-4 font-semibold">Priority</th>
                      <th className="py-2 pr-4 font-semibold">Status</th>
                      <th className="py-2 pr-4 font-semibold">Due Date</th>
                      <th className="py-2 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentTasks.map((task) => (
                      <tr key={task.id} className="border-b border-gray-100">
                        <td className="py-2.5 pr-4 font-medium text-gray-900">
                          {task.title}
                        </td>
                        <td className="py-2.5 pr-4">
                          {task.image?.url ? (
                            <img
                              src={task.image.url}
                              alt={task.title}
                              className="size-9 rounded border border-gray-300 object-cover"
                            />
                          ) : (
                            <span className="text-xs text-gray-400">None</span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4 text-gray-600">
                          {task.project?.name || "General"}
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

export default AdminDashboardPage;
