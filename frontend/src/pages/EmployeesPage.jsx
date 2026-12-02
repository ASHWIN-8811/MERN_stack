import { useCallback, useEffect, useState } from "react";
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
import { getApiErrorMessage } from "@/services/api";
import {
  createEmployee,
  deleteEmployee,
  getEmployees,
  updateEmployee,
} from "@/services/employeeService";
import { fetchMockTodos, fetchMockEmployees } from "@/services/mockApiService";

function EmployeesPage() {
  // Backend Employee API state (Task 8)
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [employeeError, setEmployeeError] = useState("");
  const [employeeSuccess, setEmployeeSuccess] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // External Mock API state (Task 6)
  const [mockUsers, setMockUsers] = useState([]);
  const [mockTodos, setMockTodos] = useState([]);
  const [loadingMock, setLoadingMock] = useState(true);
  const [mockError, setMockError] = useState("");

  const loadBackendEmployees = useCallback(async () => {
    setLoadingEmployees(true);
    setEmployeeError("");
    try {
      const list = await getEmployees();
      setEmployees(list);
    } catch (error) {
      setEmployeeError(
        getApiErrorMessage(error, "Failed to load employees from backend")
      );
    } finally {
      setLoadingEmployees(false);
    }
  }, []);

  const loadMockApiData = useCallback(async () => {
    setLoadingMock(true);
    setMockError("");
    try {
      const [usersData, todosData] = await Promise.all([
        fetchMockEmployees(),
        fetchMockTodos(),
      ]);
      setMockUsers(usersData);
      setMockTodos(todosData);
    } catch (error) {
      setMockError(
        getApiErrorMessage(error, "Failed to fetch external Mock API data")
      );
    } finally {
      setLoadingMock(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    async function init() {
      try {
        const list = await getEmployees();
        if (!ignore) setEmployees(list);
      } catch (error) {
        if (!ignore) {
          setEmployeeError(
            getApiErrorMessage(error, "Failed to load employees from backend")
          );
        }
      } finally {
        if (!ignore) setLoadingEmployees(false);
      }

      try {
        const [usersData, todosData] = await Promise.all([
          fetchMockEmployees(),
          fetchMockTodos(),
        ]);
        if (!ignore) {
          setMockUsers(usersData);
          setMockTodos(todosData);
        }
      } catch (error) {
        if (!ignore) {
          setMockError(
            getApiErrorMessage(error, "Failed to fetch external Mock API data")
          );
        }
      } finally {
        if (!ignore) setLoadingMock(false);
      }
    }

    init();

    return () => {
      ignore = true;
    };
  }, []);

  const resetForm = () => {
    setName("");
    setEmail("");
    setDepartment("");
    setRole("");
    setEditingId(null);
  };

  const handleSubmitEmployee = async (event) => {
    event.preventDefault();
    setEmployeeError("");
    setEmployeeSuccess("");
    setSubmitting(true);

    try {
      if (editingId !== null) {
        const res = await updateEmployee(editingId, {
          name,
          email,
          department,
          role,
        });
        setEmployeeSuccess(res.message || "Employee updated!");
      } else {
        const res = await createEmployee({ name, email, department, role });
        setEmployeeSuccess(res.message || "Employee added!");
      }
      resetForm();
      await loadBackendEmployees();
    } catch (error) {
      setEmployeeError(getApiErrorMessage(error, "Employee request failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEmployee = async (id) => {
    setEmployeeError("");
    setEmployeeSuccess("");
    try {
      const res = await deleteEmployee(id);
      setEmployeeSuccess(res.message || "Employee deleted!");
      if (editingId === id) {
        resetForm();
      }
      await loadBackendEmployees();
    } catch (error) {
      setEmployeeError(getApiErrorMessage(error, "Failed to delete employee"));
    }
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Employees &amp; Mock API Integration
          </h1>
          <p className="text-sm text-gray-600">
            Manage backend employees (Express API with Helmet &amp; CORS) and
            fetch external Mock API data with Axios.
          </p>
        </div>

        {/* Backend Employee API CRUD */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="bg-white lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-lg">
                {editingId !== null ? "Edit Employee" : "Add Employee"}
              </CardTitle>
              <CardDescription>
                Connected to Express /api/employees endpoint
              </CardDescription>
            </CardHeader>
            <CardContent>
              {employeeError && (
                <div className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {employeeError}
                </div>
              )}
              {employeeSuccess && (
                <div className="mb-3 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
                  {employeeSuccess}
                </div>
              )}

              <form onSubmit={handleSubmitEmployee} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="emp-name">Name</Label>
                  <Input
                    id="emp-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Employee name"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="emp-email">Email</Label>
                  <Input
                    id="emp-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="employee@pulseworks.ai"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="emp-dept">Department</Label>
                  <Input
                    id="emp-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Engineering"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="emp-role">Role</Label>
                  <Input
                    id="emp-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Developer"
                    required
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  {editingId !== null && (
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
                    disabled={submitting}
                    className="flex-1 bg-blue-600 text-white hover:bg-blue-700"
                  >
                    {submitting
                      ? "Saving..."
                      : editingId !== null
                        ? "Update Employee"
                        : "Add Employee"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="bg-white lg:col-span-7">
            <CardHeader className="border-b border-gray-200 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">
                    Backend Employees ({employees.length})
                  </CardTitle>
                  <CardDescription>
                    In-memory Express REST API records
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={loadBackendEmployees}
                >
                  Refresh
                </Button>
              </div>
            </CardHeader>

            <CardContent className="pt-3">
              {loadingEmployees ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  Loading employees...
                </p>
              ) : employees.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  No employees found.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {employees.map((emp) => (
                    <div
                      key={emp.id}
                      className="flex flex-col justify-between gap-2 rounded-md border border-gray-200 bg-gray-50 p-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-semibold text-gray-900">
                          {emp.name}
                        </p>
                        <p className="text-xs text-gray-600">
                          {emp.role} · {emp.department} · {emp.email}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingId(emp.id);
                            setName(emp.name);
                            setEmail(emp.email);
                            setDepartment(emp.department);
                            setRole(emp.role);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteEmployee(emp.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* External Mock API (Task 6) */}
        <Card className="bg-white">
          <CardHeader className="border-b border-gray-200 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">
                  External Mock API Data (Axios + JSONPlaceholder)
                </CardTitle>
                <CardDescription>
                  Demonstrates Axios GET requests, loading states, and error
                  handling
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={loadMockApiData}
                disabled={loadingMock}
              >
                {loadingMock ? "Fetching..." : "Refetch Mock API"}
              </Button>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {loadingMock ? (
              <p className="py-6 text-center text-sm text-gray-500">
                Fetching data from external Mock API...
              </p>
            ) : mockError ? (
              <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {mockError}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-gray-800">
                    Mock Directory Users
                  </h3>
                  <div className="space-y-2">
                    {mockUsers.map((u) => (
                      <div
                        key={u.id}
                        className="rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm"
                      >
                        <p className="font-medium text-gray-900">{u.name}</p>
                        <p className="text-xs text-gray-600">
                          {u.email} · {u.company?.name}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-gray-800">
                    Mock External Todos
                  </h3>
                  <div className="space-y-2">
                    {mockTodos.map((todo) => (
                      <div
                        key={todo.id}
                        className="flex items-center justify-between rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm"
                      >
                        <span className="truncate pr-2 text-gray-800">
                          {todo.title}
                        </span>
                        <span
                          className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${
                            todo.completed
                              ? "bg-green-100 text-green-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {todo.completed ? "Done" : "Pending"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default EmployeesPage;
