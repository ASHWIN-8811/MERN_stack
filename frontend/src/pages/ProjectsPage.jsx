import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import ProjectTaskList from "@/components/ProjectTaskList";
import { useAuth } from "@/context/useAuth";
import { getApiErrorMessage } from "@/services/api";
import {
  createProject,
  deleteProject,
  getProjects,
  updateProject,
} from "@/services/projectService";
import { getTeams } from "@/services/teamService";
import { getAssignableUsers } from "@/services/userService";

const projectSchema = z
  .object({
    name: z.string().trim().min(3, "Project name must be at least 3 characters"),
    description: z.string().trim().min(1, "Project description is required"),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
    manager: z.string().min(1, "Please select a project manager"),
    team: z.string().optional(),
    status: z.enum(["Planning", "Active", "On Hold", "Completed"]),
  })
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

function ProjectsPage() {
  const { user } = useAuth();
  const canCreateOrEdit = user?.role === "Admin" || user?.role === "Manager";
  const isAdmin = user?.role === "Admin";

  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [editingId, setEditingId] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: "",
      description: "",
      startDate: "",
      endDate: "",
      manager: user?.id || "",
      team: "",
      status: "Planning",
    },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const [projectData, teamData, userList] = await Promise.all([
        getProjects({ search, status: statusFilter }),
        getTeams(),
        canCreateOrEdit ? getAssignableUsers() : Promise.resolve([]),
      ]);
      setProjects(projectData.projects || []);
      setTeams(teamData.teams || []);
      setAssignableUsers(userList);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to load projects"));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, canCreateOrEdit]);

  useEffect(() => {
    let ignore = false;

    async function fetchProjectsInEffect() {
      try {
        const [projectData, teamData, userList] = await Promise.all([
          getProjects({ search, status: statusFilter }),
          getTeams(),
          canCreateOrEdit ? getAssignableUsers() : Promise.resolve([]),
        ]);
        if (!ignore) {
          setProjects(projectData.projects || []);
          setTeams(teamData.teams || []);
          setAssignableUsers(userList);
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(getApiErrorMessage(error, "Failed to load projects"));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchProjectsInEffect();

    return () => {
      ignore = true;
    };
  }, [search, statusFilter, canCreateOrEdit]);

  const resetForm = () => {
    reset({
      name: "",
      description: "",
      startDate: "",
      endDate: "",
      manager: user?.id || "",
      team: "",
      status: "Planning",
    });
    setEditingId(null);
  };

  const onSubmit = async (values) => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const payload = {
        ...values,
        team: values.team || null,
      };
      if (editingId) {
        const res = await updateProject(editingId, payload);
        setSuccessMessage(res.message || "Project updated!");
      } else {
        const res = await createProject(payload);
        setSuccessMessage(res.message || "Project created!");
      }
      resetForm();
      await loadData();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to save project"));
    }
  };

  const handleDelete = async (id) => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await deleteProject(id);
      setSuccessMessage(res.message || "Project deleted!");
      if (editingId === id) resetForm();
      await loadData();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to delete project"));
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Project Management
          </h1>
          <p className="text-sm text-gray-600">
            Manage projects, assign managers &amp; teams, and track task
            completion progress
          </p>
        </div>

        {errorMessage && (
          <div className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            {errorMessage}
          </div>
        )}
        {successMessage && (
          <div className="rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700">
            {successMessage}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {canCreateOrEdit && (
            <Card className="bg-white lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-lg">
                  {editingId ? "Edit Project" : "Create New Project"}
                </CardTitle>
                <CardDescription>
                  Admins and Managers can create and update projects
                </CardDescription>
              </CardHeader>

              <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="proj-name">Project Name</Label>
                    <Input
                      id="proj-name"
                      placeholder="e.g., PulseWorks Web Release"
                      {...register("name")}
                    />
                    {errors.name && (
                      <p className="text-xs text-red-600">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="proj-desc">Description</Label>
                    <Textarea
                      id="proj-desc"
                      placeholder="Project goals and scope"
                      {...register("description")}
                    />
                    {errors.description && (
                      <p className="text-xs text-red-600">
                        {errors.description.message}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="proj-start">Start Date</Label>
                      <Input
                        id="proj-start"
                        type="date"
                        {...register("startDate")}
                      />
                      {errors.startDate && (
                        <p className="text-xs text-red-600">
                          {errors.startDate.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="proj-end">End Date</Label>
                      <Input
                        id="proj-end"
                        type="date"
                        {...register("endDate")}
                      />
                      {errors.endDate && (
                        <p className="text-xs text-red-600">
                          {errors.endDate.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="proj-manager">Project Manager</Label>
                      <Select id="proj-manager" {...register("manager")}>
                        <option value="">Select manager</option>
                        {assignableUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.fullName} ({u.role})
                          </option>
                        ))}
                      </Select>
                      {errors.manager && (
                        <p className="text-xs text-red-600">
                          {errors.manager.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="proj-team">Team (Optional)</Label>
                      <Select id="proj-team" {...register("team")}>
                        <option value="">No team assigned</option>
                        {teams.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="proj-status">Project Status</Label>
                    <Select id="proj-status" {...register("status")}>
                      <option value="Planning">Planning</option>
                      <option value="Active">Active</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Completed">Completed</option>
                    </Select>
                  </div>

                  <div className="flex gap-2 pt-2">
                    {editingId && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={resetForm}
                      >
                        Cancel
                      </Button>
                    )}
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 bg-blue-600 text-white hover:bg-blue-700"
                    >
                      {isSubmitting
                        ? "Saving..."
                        : editingId
                          ? "Update Project"
                          : "Create Project"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <Card
            className={`bg-white ${canCreateOrEdit ? "lg:col-span-7" : "lg:col-span-12"}`}
          >
            <CardHeader className="border-b border-gray-200 pb-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">
                      Projects ({projects.length})
                    </CardTitle>
                    <CardDescription>
                      Live project progress computed from tasks
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={loadData}
                    disabled={loading}
                  >
                    Refresh
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Search project name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    <option value="Planning">Planning</option>
                    <option value="Active">Active</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                  </Select>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-4">
              {loading ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  Loading projects...
                </p>
              ) : projects.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  No projects found.
                </p>
              ) : (
                <div className="space-y-3">
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      className="space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-gray-900">
                            {project.name}{" "}
                            <span className="ml-1 rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                              {project.status}
                            </span>
                          </h3>
                          <p className="mt-1 text-sm text-gray-600">
                            {project.description}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            Manager:{" "}
                            <strong>{project.manager?.fullName}</strong> · Team:{" "}
                            <strong>{project.team?.name || "None"}</strong> ·{" "}
                            {project.startDate} to {project.endDate}
                          </p>
                        </div>

                        {canCreateOrEdit && (
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingId(project.id);
                                setValue("name", project.name);
                                setValue("description", project.description);
                                setValue("startDate", project.startDate);
                                setValue("endDate", project.endDate);
                                setValue("manager", project.manager?.id || "");
                                setValue("team", project.team?.id || "");
                                setValue("status", project.status);
                              }}
                            >
                              Edit
                            </Button>
                            {isAdmin && (
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDelete(project.id)}
                              >
                                Delete
                              </Button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-xs text-gray-600">
                          <span>Task Completion Progress</span>
                          <span>
                            {project.completedTasks}/{project.totalTasks} tasks (
                            {project.progress}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded bg-gray-200">
                          <div
                            className="h-full bg-blue-600"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                      </div>

                      <ProjectTaskList
                        projectId={project.id}
                        totalTasks={project.totalTasks}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}

export default ProjectsPage;
