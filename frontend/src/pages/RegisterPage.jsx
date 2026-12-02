import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AuthShell from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { getApiErrorMessage } from "@/services/api";
import {
  deleteUser,
  getUsers,
  registerUser,
  updateUser,
} from "@/services/userService";

function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Employee");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [editingUserId, setEditingUserId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const isEditing = editingUserId !== null;

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const list = await getUsers();
      setUsers(list);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to load users"));
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    async function loadInitialUsers() {
      try {
        const list = await getUsers();
        if (!ignore) {
          setUsers(list);
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(getApiErrorMessage(error, "Failed to load users"));
        }
      } finally {
        if (!ignore) {
          setLoadingUsers(false);
        }
      }
    }

    loadInitialUsers();

    return () => {
      ignore = true;
    };
  }, []);

  const resetForm = () => {
    setFullName("");
    setEmail("");
    setRole("Employee");
    setPassword("");
    setConfirmPassword("");
    setEditingUserId(null);
  };

  const handleStartEdit = (user) => {
    setErrorMessage("");
    setSuccessMessage("");
    setConfirmDeleteId(null);
    setEditingUserId(user.id);
    setFullName(user.fullName);
    setEmail(user.email);
    setRole(user.role || "Employee");
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!isEditing && password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    if (isEditing && password && password.length < 6) {
      setErrorMessage("New password must be at least 6 characters.");
      return;
    }

    if ((password || confirmPassword) && password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        const payload = { fullName, email, role };
        if (password) {
          payload.password = password;
        }
        const data = await updateUser(editingUserId, payload);
        setSuccessMessage(data.message);
      } else {
        const data = await registerUser({ fullName, email, password, role });
        setSuccessMessage(data.message);
      }

      resetForm();
      await fetchUsers();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Operation failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    setErrorMessage("");
    setSuccessMessage("");
    setDeletingId(userId);

    try {
      const data = await deleteUser(userId);
      setSuccessMessage(data.message);
      setConfirmDeleteId(null);
      if (editingUserId === userId) {
        resetForm();
      }
      await fetchUsers();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to delete user"));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AuthShell containerClassName="max-w-5xl">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Registration / Update Form */}
        <Card className="bg-white lg:col-span-5">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-gray-900">
              {isEditing ? "Update User Account" : "Create Account"}
            </CardTitle>
            <CardDescription>
              {isEditing
                ? "Edit the selected user details below"
                : "Register a new PulseWorks-AI account"}
            </CardDescription>
          </CardHeader>

          <CardContent>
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

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="register-fullname">Full Name</Label>
                <Input
                  id="register-fullname"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="register-email">Email</Label>
                <Input
                  id="register-email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="register-role">Role</Label>
                <Select
                  id="register-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="Employee">Employee</option>
                  <option value="Manager">Manager</option>
                  <option value="Admin">Admin</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="register-password">
                  {isEditing ? "New Password (optional)" : "Password"}
                </Label>
                <Input
                  id="register-password"
                  type="password"
                  placeholder={
                    isEditing
                      ? "Leave blank to keep current password"
                      : "Enter password (min 6 chars)"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required={!isEditing}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="register-confirm-password">
                  {isEditing ? "Confirm New Password" : "Confirm Password"}
                </Label>
                <Input
                  id="register-confirm-password"
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required={!isEditing || Boolean(password)}
                />
              </div>

              <div className="flex gap-2 pt-1">
                {isEditing && (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={resetForm}
                    className="h-10"
                  >
                    Cancel
                  </Button>
                )}
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="h-10 flex-1 bg-blue-600 text-white hover:bg-blue-700"
                >
                  {submitting
                    ? isEditing
                      ? "Updating..."
                      : "Creating..."
                    : isEditing
                      ? "Update User"
                      : "Create Account"}
                </Button>
              </div>
            </form>
          </CardContent>

          <CardFooter className="justify-center border-t border-gray-200 pt-4 text-sm text-gray-600">
            <span>
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-blue-600 hover:underline">
                Login
              </Link>
            </span>
          </CardFooter>
        </Card>

        {/* Registered Users CRUD Table/List */}
        <Card className="bg-white lg:col-span-7">
          <CardHeader className="border-b border-gray-200 pb-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-xl font-bold text-gray-900">
                  Registered Users ({users.length})
                </CardTitle>
                <CardDescription>
                  Read, update, and delete users in MongoDB
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={fetchUsers}
                disabled={loadingUsers}
              >
                {loadingUsers ? "Loading..." : "Refresh"}
              </Button>
            </div>
          </CardHeader>

          <CardContent className="pt-2">
            {loadingUsers ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Loading users...
              </p>
            ) : users.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                No users registered yet.
              </p>
            ) : (
              <div className="space-y-3">
                {users.map((user) => (
                  <div
                    key={user.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {user.fullName}{" "}
                        <span className="ml-1 rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                          {user.role || "Employee"}
                        </span>
                      </p>
                      <p className="text-sm text-gray-600">{user.email}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleStartEdit(user)}
                      >
                        Edit
                      </Button>

                      {confirmDeleteId === user.id ? (
                        <>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={deletingId === user.id}
                            onClick={() => handleDeleteUser(user.id)}
                          >
                            {deletingId === user.id ? "Deleting..." : "Confirm"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setConfirmDeleteId(user.id)}
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AuthShell>
  );
}

export default RegisterPage;
