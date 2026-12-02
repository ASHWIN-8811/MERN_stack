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
import { getApiErrorMessage } from "@/services/api";
import {
  createUser,
  deleteUser,
  getUsers,
  updateUser,
} from "@/services/userService";

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Employee");
  const [password, setPassword] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEditing = editingId !== null;

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const list = await getUsers();
      setUsers(list);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to fetch users"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    async function fetchInitial() {
      try {
        const list = await getUsers();
        if (!ignore) setUsers(list);
      } catch (error) {
        if (!ignore) {
          setErrorMessage(getApiErrorMessage(error, "Failed to fetch users"));
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    fetchInitial();

    return () => {
      ignore = true;
    };
  }, []);

  const resetForm = () => {
    setFullName("");
    setEmail("");
    setRole("Employee");
    setPassword("");
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setSubmitting(true);

    try {
      if (isEditing) {
        const payload = { fullName, email, role };
        if (password) payload.password = password;
        const res = await updateUser(editingId, payload);
        setSuccessMessage(res.message || "User updated!");
      } else {
        const res = await createUser({ fullName, email, role, password });
        setSuccessMessage(res.message || "User created!");
      }
      resetForm();
      await loadUsers();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "User save failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await deleteUser(id);
      setSuccessMessage(res.message || "User deleted!");
      if (editingId === id) resetForm();
      await loadUsers();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to delete user"));
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-sm text-gray-600">
            Create, read, update, and delete MongoDB users via /api/users
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="bg-white lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-lg">
                {isEditing ? "Edit User" : "Add New User"}
              </CardTitle>
              <CardDescription>
                {isEditing
                  ? "Update existing user record"
                  : "Create a new user in pulseworksDB"}
              </CardDescription>
            </CardHeader>

            <CardContent>
              {errorMessage && (
                <div className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {errorMessage}
                </div>
              )}
              {successMessage && (
                <div className="mb-3 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
                  {successMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="user-name">Full Name</Label>
                  <Input
                    id="user-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full name"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="user-email">Email</Label>
                  <Input
                    id="user-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@pulseworks.ai"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="user-role">Role</Label>
                  <Select
                    id="user-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="Employee">Employee</option>
                    <option value="Manager">Manager</option>
                    <option value="Admin">Admin</option>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="user-password">
                    {isEditing ? "New Password (optional)" : "Password"}
                  </Label>
                  <Input
                    id="user-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      isEditing ? "Leave blank to keep current" : "Min 6 chars"
                    }
                    required={!isEditing}
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  {isEditing && (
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
                      : isEditing
                        ? "Update User"
                        : "Create User"}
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
                    Users ({users.length})
                  </CardTitle>
                  <CardDescription>Stored in MongoDB</CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={loadUsers}
                  disabled={loading}
                >
                  Refresh
                </Button>
              </div>
            </CardHeader>

            <CardContent className="pt-3">
              {loading ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  Loading users...
                </p>
              ) : users.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  No users found.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {users.map((u) => (
                    <div
                      key={u.id}
                      className="flex flex-col justify-between gap-2 rounded-md border border-gray-200 bg-gray-50 p-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-semibold text-gray-900">
                          {u.fullName}{" "}
                          <span className="ml-1 rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                            {u.role || "Employee"}
                          </span>
                        </p>
                        <p className="text-xs text-gray-600">{u.email}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingId(u.id);
                            setFullName(u.fullName);
                            setEmail(u.email);
                            setRole(u.role || "Employee");
                            setPassword("");
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(u.id)}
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
      </div>
    </AppLayout>
  );
}

export default UsersPage;
