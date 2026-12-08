import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import AiTaskSummarizer from "@/components/AiTaskSummarizer";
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
import { getApiErrorMessage } from "@/services/api";
import { getProjects } from "@/services/projectService";
import { createTask } from "@/services/taskService";
import { getAssignableUsers } from "@/services/userService";

const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Task title is required")
    .min(3, "Task title must be at least 3 characters"),
  description: z.string().trim().min(1, "Description is required"),
  assignedEmployee: z
    .string()
    .min(1, "Please select an assigned employee"),
  project: z.string().optional(),
  priority: z.enum(["Low", "Medium", "High"], {
    error: "Please select Low, Medium, or High priority",
  }),
  dueDate: z
    .string()
    .min(1, "Due date is required")
    .refine(
      (val) => val === "" || !Number.isNaN(Date.parse(val)),
      "Please select a valid due date"
    ),
  status: z.enum(["Pending", "In Progress", "In Review", "Completed"], {
    error: "Please select Pending, In Progress, In Review, or Completed",
  }),
});

function CreateTaskPage() {
  const navigate = useNavigate();
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [projects, setProjects] = useState([]);
  const [aiTitle, setAiTitle] = useState("");
  const [aiDescription, setAiDescription] = useState("");
  const [aiSummary, setAiSummary] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileInputKey, setFileInputKey] = useState(0);
  const [apiError, setApiError] = useState("");
  const [apiSuccess, setApiSuccess] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      assignedEmployee: "",
      project: "",
      priority: "",
      dueDate: "",
      status: "",
    },
  });

  useEffect(() => {
    let ignore = false;

    async function loadOptions() {
      try {
        const [usersList, projectsData] = await Promise.all([
          getAssignableUsers().catch(() => []),
          getProjects().catch(() => ({ projects: [] })),
        ]);
        if (!ignore) {
          setAssignableUsers(usersList);
          setProjects(projectsData.projects || []);
        }
      } catch {
        // Leave assignableUsers empty if request fails
      } finally {
        if (!ignore) {
          setLoadingUsers(false);
        }
      }
    }

    loadOptions();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] || null;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedImage(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : "");
  };

  const clearSelectedImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedImage(null);
    setPreviewUrl("");
    setFileInputKey((prev) => prev + 1);
  };

  const onSubmit = async (data) => {
    console.log("Submitted Task Data:", data);
    setApiError("");
    setApiSuccess("");

    const matchedUser = assignableUsers.find(
      (u) => u.id === data.assignedEmployee || u.fullName === data.assignedEmployee
    );

    const payload = {
      title: data.title,
      description: data.description,
      assignedEmployee: matchedUser ? matchedUser.fullName : data.assignedEmployee,
      assignedTo: matchedUser ? matchedUser.id : "",
      project: data.project || "",
      priority: data.priority,
      dueDate: data.dueDate,
      status: data.status,
      aiSummary,
    };

    try {
      const result = await createTask(payload, selectedImage);
      setApiSuccess(
        `${result.message || "Task created!"} (Also logged in browser console)`
      );
      reset();
      setAiTitle("");
      setAiDescription("");
      setAiSummary("");
      clearSelectedImage();
    } catch (error) {
      setApiError(getApiErrorMessage(error, "Failed to save task to database"));
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-2xl">
        <Card className="bg-white">
          <CardHeader className="border-b border-gray-200 pb-4">
            <CardTitle className="text-2xl font-bold text-gray-900">
              Create New Task
            </CardTitle>
            <CardDescription>
              Validated with React Hook Form &amp; Zod, supports AI Task
              Summarizer, Cloudinary image upload, and MongoDB storage.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-4">
            {apiError && (
              <div
                role="alert"
                className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {apiError}
              </div>
            )}

            {apiSuccess && (
              <div
                role="status"
                className="mb-4 flex flex-col justify-between gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700 sm:flex-row sm:items-center"
              >
                <span>{apiSuccess}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/tasks")}
                >
                  View Tasks
                </Button>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-4"
            >
              {/* Task Title */}
              <div className="space-y-1.5">
                <Label htmlFor="task-title">Task Title</Label>
                <Input
                  id="task-title"
                  type="text"
                  placeholder="Enter task title"
                  aria-invalid={Boolean(errors.title)}
                  {...register("title", {
                    onChange: (e) => setAiTitle(e.target.value),
                  })}
                />
                {errors.title && (
                  <p className="text-xs text-red-600">{errors.title.message}</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label htmlFor="task-description">Description</Label>
                <Textarea
                  id="task-description"
                  placeholder="Enter brief description of the task"
                  aria-invalid={Boolean(errors.description)}
                  {...register("description", {
                    onChange: (e) => setAiDescription(e.target.value),
                  })}
                />
                {errors.description && (
                  <p className="text-xs text-red-600">
                    {errors.description.message}
                  </p>
                )}
              </div>

              {/* AI Task Auto-Summarizer (Task 14) */}
              <AiTaskSummarizer
                title={aiTitle}
                description={aiDescription}
                initialSummary={aiSummary}
                onSummaryGenerated={(summaryText) => setAiSummary(summaryText)}
              />

              {/* Assigned Employee & Project */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="task-employee">Assigned User (from MongoDB)</Label>
                  <Select
                    id="task-employee"
                    aria-invalid={Boolean(errors.assignedEmployee)}
                    disabled={loadingUsers}
                    {...register("assignedEmployee")}
                  >
                    {loadingUsers ? (
                      <option value="">Loading users from MongoDB...</option>
                    ) : assignableUsers.length === 0 ? (
                      <option value="">No active users found in MongoDB</option>
                    ) : (
                      <>
                        <option value="">Select user</option>
                        {assignableUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.fullName} ({u.role})
                          </option>
                        ))}
                      </>
                    )}
                  </Select>
                  {errors.assignedEmployee && (
                    <p className="text-xs text-red-600">
                      {errors.assignedEmployee.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="task-project">Project (Optional)</Label>
                  <Select id="task-project" {...register("project")}>
                    <option value="">No project (General)</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.status})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {/* Priority, Due Date & Task Status */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="task-priority">Priority</Label>
                  <Select
                    id="task-priority"
                    aria-invalid={Boolean(errors.priority)}
                    {...register("priority")}
                  >
                    <option value="">Select priority</option>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </Select>
                  {errors.priority && (
                    <p className="text-xs text-red-600">
                      {errors.priority.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="task-due-date">Due Date</Label>
                  <Input
                    id="task-due-date"
                    type="date"
                    aria-invalid={Boolean(errors.dueDate)}
                    {...register("dueDate")}
                  />
                  {errors.dueDate && (
                    <p className="text-xs text-red-600">
                      {errors.dueDate.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="task-status">Task Status</Label>
                  <Select
                    id="task-status"
                    aria-invalid={Boolean(errors.status)}
                    {...register("status")}
                  >
                    <option value="">Select status</option>
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="In Review">In Review</option>
                    <option value="Completed">Completed</option>
                  </Select>
                  {errors.status && (
                    <p className="text-xs text-red-600">
                      {errors.status.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Optional Task Image (Cloudinary) */}
              <div className="space-y-2">
                <Label htmlFor="task-image">
                  Task Image (Optional · JPG, JPEG, PNG, WEBP · Max 2 MB)
                </Label>
                <Input
                  key={fileInputKey}
                  id="task-image"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                />
                {previewUrl && (
                  <div className="flex items-center gap-3 rounded-md border border-gray-200 bg-gray-50 p-2.5">
                    <img
                      src={previewUrl}
                      alt="Selected task preview"
                      className="size-16 rounded border border-gray-300 object-cover"
                    />
                    <div className="flex-1 text-xs text-gray-600">
                      <p className="font-medium text-gray-800">
                        {selectedImage?.name}
                      </p>
                      <p>
                        {((selectedImage?.size || 0) / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={clearSelectedImage}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    reset();
                    setAiSummary("");
                    clearSelectedImage();
                    setApiError("");
                    setApiSuccess("");
                  }}
                  className="h-10"
                >
                  Reset
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="h-10 bg-blue-600 px-6 text-white hover:bg-blue-700"
                >
                  {isSubmitting ? "Creating..." : "Create Task"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default CreateTaskPage;
