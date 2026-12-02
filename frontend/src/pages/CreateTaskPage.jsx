import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
import { getApiErrorMessage } from "@/services/api";
import { getEmployees } from "@/services/employeeService";
import { createTask } from "@/services/taskService";

const DEFAULT_EMPLOYEES = [
  "Aarav Mehta",
  "Sophia Chen",
  "Liam Brooks",
  "Maya Patel",
];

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
  status: z.enum(["Pending", "In Progress", "Completed"], {
    error: "Please select Pending, In Progress, or Completed",
  }),
});

function CreateTaskPage() {
  const navigate = useNavigate();
  const [employeeOptions, setEmployeeOptions] = useState(DEFAULT_EMPLOYEES);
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
      priority: "",
      dueDate: "",
      status: "",
    },
  });

  useEffect(() => {
    let ignore = false;

    async function loadEmployees() {
      try {
        const list = await getEmployees();
        if (!ignore && list.length > 0) {
          setEmployeeOptions(list.map((emp) => emp.name));
        }
      } catch {
        // Fallback to default employees if backend is unreachable
      }
    }

    loadEmployees();

    return () => {
      ignore = true;
    };
  }, []);

  const onSubmit = async (data) => {
    console.log("Submitted Task Data:", data);
    setApiError("");
    setApiSuccess("");

    try {
      const result = await createTask(data);
      setApiSuccess(
        `${result.message || "Task created!"} (Also logged in browser console)`
      );
      reset();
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
              Fill in all task details below. Validated with React Hook Form and
              Zod, logged to console, and saved to MongoDB.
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
                  {...register("title")}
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
                  {...register("description")}
                />
                {errors.description && (
                  <p className="text-xs text-red-600">
                    {errors.description.message}
                  </p>
                )}
              </div>

              {/* Assigned Employee & Priority */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="task-employee">Assigned Employee</Label>
                  <Select
                    id="task-employee"
                    aria-invalid={Boolean(errors.assignedEmployee)}
                    {...register("assignedEmployee")}
                  >
                    <option value="">Select employee</option>
                    {employeeOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </Select>
                  {errors.assignedEmployee && (
                    <p className="text-xs text-red-600">
                      {errors.assignedEmployee.message}
                    </p>
                  )}
                </div>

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
              </div>

              {/* Due Date & Task Status */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                    <option value="Completed">Completed</option>
                  </Select>
                  {errors.status && (
                    <p className="text-xs text-red-600">
                      {errors.status.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    reset();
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
