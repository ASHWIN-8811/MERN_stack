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
import { Select } from "@/components/ui/select";
import { useAuth } from "@/context/useAuth";
import { getApiErrorMessage } from "@/services/api";
import {
  createEmployee,
  deleteEmployee,
  getEmployees,
  updateEmployee,
} from "@/services/employeeService";
import { fetchMockTodos, fetchMockEmployees } from "@/services/mockApiService";

function EmployeesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const canManageEmployees = user?.role === "Admin" || user?.role === "Manager";

  // MongoDB Users / Employees state
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [employeeError, setEmployeeError] = useState("");
  const [employeeSuccess, setEmployeeSuccess] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Employee");
  const [password, setPassword] = useState("");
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
        getApiErrorMessage(error, "Failed to load employees from MongoDB")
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
            getApiErrorMessage(error, "Failed to load employees from MongoDB")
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
    setRole("Employee");
    setPassword("");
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
          role,
        });
        setEmployeeSuccess(res.message || "Employee updated!");
      } else {
        const res = await createEmployee({ name, email, role, password });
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
            Employees (MongoDB Users) &amp; Mock API
          </h1>
          <p className="text-sm text-gray-600">
            Showing real registered users from MongoDB (`pulseworksDB.users`).
          </p>
        </div>

        {employeeError && (
          <div
            role="alert"
            className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {employeeError}
          </div>
        )}
        {employeeSuccess && (
          <div
            role="status"
            className="rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700"
          >
            {employeeSuccess}
          </div>
        )}

        {/* MongoDB Users / Employees CRUD */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {canManageEmployees && (
            <Card className="bg-white lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-lg">
                  {editingId !== null ? "Edit Employee" : "Add Employee"}
                </CardTitle>
                <CardDescription>
                  Saves directly to MongoDB `pulseworksDB.users`
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitEmployee} className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="emp-name">Full Name</Label>
                    <Input
                      id="emp-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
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
                      placeholder="user@example.com"
                      required
                    />
                  </div>
                  {isAdmin && (
                    <div className="space-y-1">
                      <Label htmlFor="emp-role">Role</Label>
                      <Select
                        id="emp-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                      >
                        <option value="Employee">Employee</option>
                        <option value="Manager">Manager</option>
                        <option value="Admin">Admin</option>
                      </Select>
                    </div>
                  )}
                  {editingId === null && (
                    <div className="space-y-1">
                      <Label htmlFor="emp-password">Password</Label>
                      <Input
                        id="emp-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        required
                      />
                    </div>
                  )}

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
          )}

          <Card
            className={`bg-white ${canManageEmployees ? "lg:col-span-7" : "lg:col-span-12"}`}
          >
            <CardHeader className="border-b border-gray-200 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">
                    Registered Employees ({employees.length})
                  </CardTitle>
                  <CardDescription>
                    Loaded from MongoDB (no dummy data)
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
                  Loading employees from MongoDB...
                </p>
              ) : employees.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  No employees found in MongoDB.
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
                          {emp.role} · {emp.email}
                        </p>
                      </div>
                      {canManageEmployees && (
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingId(emp.id);
                              setName(emp.name);
                              setEmail(emp.email);
                              setRole(emp.role);
                              setPassword("");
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
                      )}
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
