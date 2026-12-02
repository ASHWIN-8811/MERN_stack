import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/services/api";
import { getEmployees } from "@/services/employeeService";
import { deleteTask, getTaskById, updateTask } from "@/services/taskService";

const DEFAULT_EMPLOYEES = [
  "Aarav Mehta",
  "Sophia Chen",
  "Liam Brooks",
  "Maya Patel",
];

function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [employeeOptions, setEmployeeOptions] = useState(DEFAULT_EMPLOYEES);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedEmployee, setAssignedEmployee] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState("Pending");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadTaskAndEmployees() {
      try {
        const [task, employees] = await Promise.all([
          getTaskById(id),
          getEmployees().catch(() => []),
        ]);

        if (ignore) return;

        if (employees.length > 0) {
          const names = employees.map((e) => e.name);
          if (task.assignedEmployee && !names.includes(task.assignedEmployee)) {
            names.push(task.assignedEmployee);
          }
          setEmployeeOptions(names);
        }

        setTitle(task.title || "");
        setDescription(task.description || "");
        setAssignedEmployee(task.assignedEmployee || "");
        setPriority(task.priority || "Medium");
        setDueDate(task.dueDate || "");
        setStatus(task.status || "Pending");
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

    loadTaskAndEmployees();

    return () => {
      ignore = true;
    };
  }, [id]);

  const handleUpdate = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (title.trim().length < 3) {
      setErrorMessage("Task title must be at least 3 characters.");
      return;
    }

    setSaving(true);
    try {
      const data = await updateTask(id, {
        title,
        description,
        assignedEmployee,
        priority,
        dueDate,
        status,
      });
      setSuccessMessage(data.message || "Task updated successfully!");
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to update task"));
    } finally {
      setSaving(false);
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
              View, update, or delete this task in MongoDB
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

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-employee">Assigned Employee</Label>
                      <Select
                        id="edit-employee"
                        value={assignedEmployee}
                        onChange={(e) => setAssignedEmployee(e.target.value)}
                        required
                      >
                        <option value="">Select employee</option>
                        {employeeOptions.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="edit-priority">Priority</Label>
                      <Select
                        id="edit-priority"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-due-date">Due Date</Label>
                      <Input
                        id="edit-due-date"
                        type="date"
                        value={dueDate}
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
                        <option value="Completed">Completed</option>
                      </Select>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-between gap-2 pt-2">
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
