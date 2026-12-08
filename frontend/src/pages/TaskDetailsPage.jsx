import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AiTaskSummarizer from "@/components/AiTaskSummarizer";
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
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/useAuth";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/services/api";
import { getProjects } from "@/services/projectService";
import {
  deleteTask,
  deleteTaskImage,
  getTaskById,
  updateTask,
} from "@/services/taskService";
import { getAssignableUsers } from "@/services/userService";

function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const isEmployee = user?.role === "Employee";
  const canEditAllFields = user?.role === "Admin" || user?.role === "Manager";

  const [assignableUsers, setAssignableUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [assignedEmployee, setAssignedEmployee] = useState("");
  const [project, setProject] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState("Pending");
  const [aiSummary, setAiSummary] = useState("");
  const [taskImage, setTaskImage] = useState({ url: "", publicId: "" });
  const [selectedImage, setSelectedImage] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [removingImage, setRemovingImage] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadTaskAndOptions() {
      try {
        const [task, usersList, projectsData] = await Promise.all([
          getTaskById(id),
          canEditAllFields ? getAssignableUsers().catch(() => []) : Promise.resolve([]),
          getProjects().catch(() => ({ projects: [] })),
        ]);

        if (ignore) return;

        setAssignableUsers(usersList);
        setProjects(projectsData.projects || []);
        setTitle(task.title || "");
        setDescription(task.description || "");
        setAssignedTo(task.assignedTo?.id || "");
        setAssignedEmployee(task.assignedEmployee || "");
        setProject(task.project?.id || "");
        setPriority(task.priority || "Medium");
        setDueDate(task.dueDate || "");
        setStatus(task.status || "Pending");
        setAiSummary(task.aiSummary || "");
        setTaskImage(task.image || { url: "", publicId: "" });
      } catch (error) {
        if (!ignore) {
          setErrorMessage(
            getApiErrorMessage(error, "Failed to load task details")
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadTaskAndOptions();

    return () => {
      ignore = true;
    };
  }, [id, canEditAllFields]);

  const handleUpdate = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (canEditAllFields && title.trim().length < 3) {
      setErrorMessage("Task title must be at least 3 characters.");
      return;
    }

    const matchedUser = assignableUsers.find(
      (u) => u.id === assignedTo || u.fullName === assignedEmployee
    );

    const payload = isEmployee
      ? {
          status,
          description,
          aiSummary,
        }
      : {
          title,
          description,
          assignedEmployee: matchedUser ? matchedUser.fullName : assignedEmployee,
          assignedTo: matchedUser ? matchedUser.id : "",
          project,
          priority,
          dueDate,
          status,
          aiSummary,
        };

    setSaving(true);
    try {
      const data = await updateTask(id, payload, selectedImage);
      if (data.task?.image) {
        setTaskImage(data.task.image);
      }
      setSelectedImage(null);
      setFileInputKey((prev) => prev + 1);
      setSuccessMessage(data.message || "Task updated successfully!");
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to update task"));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveImage = async () => {
    setErrorMessage("");
    setSuccessMessage("");
    setRemovingImage(true);

    try {
      const data = await deleteTaskImage(id);
      setTaskImage(data.task?.image || { url: "", publicId: "" });
      setSuccessMessage(data.message || "Task image removed!");
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to delete task image"));
    } finally {
      setRemovingImage(false);
    }
  };

  const handleDelete = async () => {
    setErrorMessage("");
    setDeleting(true);

    try {
      await deleteTask(id);
      navigate("/tasks");
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to delete task"));
      setDeleting(false);
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-2xl space-y-4">
        <div>
          <Link
            to="/tasks"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            ← Back to Tasks
          </Link>
        </div>

        <Card className="bg-white">
          <CardHeader className="border-b border-gray-200 pb-4">
            <CardTitle className="text-2xl font-bold text-gray-900">
              Task Details &amp; Edit
            </CardTitle>
            <CardDescription>
              {isEmployee
                ? "You can update your assigned task status, notes, and generate an AI summary"
                : "View, edit, summarize with AI, or manage Cloudinary task images"}
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-4">
            {loading ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Loading task details...
              </p>
            ) : (
              <>
                {errorMessage && (
                  <div
                    role="alert"
                    className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                  >
                    {errorMessage}
                  </div>
                )}

                {successMessage && (
                  <div
                    role="status"
                    className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700"
                  >
                    {successMessage}
                  </div>
                )}

                <form onSubmit={handleUpdate} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-title">Task Title</Label>
                    <Input
                      id="edit-title"
                      type="text"
                      value={title}
                      disabled={!canEditAllFields}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-description">Description</Label>
                    <Textarea
                      id="edit-description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      required
                    />
                  </div>

                  {/* AI Task Auto-Summarizer (Task 14) */}
                  <AiTaskSummarizer
                    title={title}
                    description={description}
                    initialSummary={aiSummary}
                    onSummaryGenerated={(summaryText) =>
                      setAiSummary(summaryText)
                    }
                  />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-employee">Assigned Employee</Label>
                      {canEditAllFields && assignableUsers.length > 0 ? (
                        <Select
                          id="edit-employee"
                          value={assignedTo}
                          onChange={(e) => {
                            const selectedId = e.target.value;
                            setAssignedTo(selectedId);
                            const found = assignableUsers.find(
                              (u) => u.id === selectedId
                            );
                            if (found) setAssignedEmployee(found.fullName);
                          }}
                          required
                        >
                          <option value="">Select employee</option>
                          {assignableUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.fullName} ({u.role})
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <Input
                          id="edit-employee"
                          value={assignedEmployee}
                          disabled
                        />
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="edit-project">Project</Label>
                      <Select
                        id="edit-project"
                        value={project}
                        disabled={!canEditAllFields}
                        onChange={(e) => setProject(e.target.value)}
                      >
                        <option value="">No project (General)</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-priority">Priority</Label>
                      <Select
                        id="edit-priority"
                        value={priority}
                        disabled={!canEditAllFields}
                        onChange={(e) => setPriority(e.target.value)}
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="edit-due-date">Due Date</Label>
                      <Input
                        id="edit-due-date"
                        type="date"
                        value={dueDate}
                        disabled={!canEditAllFields}
                        onChange={(e) => setDueDate(e.target.value)}
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="edit-status">Task Status</Label>
                      <Select
                        id="edit-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="In Review">In Review</option>
                        <option value="Completed">Completed</option>
                      </Select>
                    </div>
                  </div>

                  {/* Task Image Preview & Replacement */}
                  <div className="space-y-2">
                    <Label htmlFor="edit-task-image">
                      Task Image (Cloudinary · JPG, JPEG, PNG, WEBP · Max 2 MB)
                    </Label>

                    {taskImage?.url && (
                      <div className="flex flex-col gap-3 rounded-md border border-gray-200 bg-gray-50 p-3 sm:flex-row sm:items-center">
                        <img
                          src={taskImage.url}
                          alt={title}
                          className="h-24 w-32 rounded border border-gray-300 object-cover"
                        />
                        <div className="flex-1 space-y-1 text-xs text-gray-600">
                          <p>
                            <strong>Public ID:</strong> {taskImage.publicId}
                          </p>
                          <a
                            href={taskImage.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block text-blue-600 hover:underline"
                          >
                            Open full image
                          </a>
                        </div>
                        {canEditAllFields && (
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={removingImage}
                            onClick={handleRemoveImage}
                          >
                            {removingImage ? "Removing..." : "Remove Image"}
                          </Button>
                        )}
                      </div>
                    )}

                    <Input
                      key={fileInputKey}
                      id="edit-task-image"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setSelectedImage(e.target.files?.[0] || null)
                      }
                    />
                  </div>

                  <div className="flex flex-wrap justify-between gap-2 pt-2">
                    {isAdmin ? (
                      <Button
                        type="button"
                        variant="destructive"
                        size="lg"
                        disabled={deleting}
                        onClick={handleDelete}
                        className="h-10"
                      >
                        {deleting ? "Deleting..." : "Delete Task"}
                      </Button>
                    ) : (
                      <span />
                    )}

                    <Button
                      type="submit"
                      size="lg"
                      disabled={saving}
                      className="h-10 bg-blue-600 px-6 text-white hover:bg-blue-700"
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default TaskDetailsPage;
