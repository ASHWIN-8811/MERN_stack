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
import { getApiErrorMessage } from "@/services/api";
import {
  createUser,
  deleteUser,
  getUsers,
  toggleUserStatus,
  updateUser,
} from "@/services/userService";

const userSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().email("Please enter a valid email address"),
  role: z.enum(["Admin", "Manager", "Employee"]),
  password: z.string().optional(),
});

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [editingId, setEditingId] = useState(null);

  const isEditing = editingId !== null;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: {
      fullName: "",
      email: "",
      role: "Employee",
      password: "",
    },
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const data = await getUsers({
        search,
        role: roleFilter,
        isActive: statusFilter,
        page,
        limit: 5,
      });
      setUsers(data.users || []);
      setPagination(
        data.pagination || { total: 0, page: 1, totalPages: 1 }
      );
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to fetch users"));
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, page]);

  useEffect(() => {
    let ignore = false;

    async function fetchUsersInEffect() {
      try {
        const data = await getUsers({
          search,
          role: roleFilter,
          isActive: statusFilter,
          page,
          limit: 5,
        });
        if (!ignore) {
          setUsers(data.users || []);
          setPagination(
            data.pagination || { total: 0, page: 1, totalPages: 1 }
          );
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(getApiErrorMessage(error, "Failed to fetch users"));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchUsersInEffect();

    return () => {
      ignore = true;
    };
  }, [search, roleFilter, statusFilter, page]);

  const resetForm = () => {
    reset({ fullName: "", email: "", role: "Employee", password: "" });
    setEditingId(null);
  };

  const onSubmit = async (values) => {
    setErrorMessage("");
    setSuccessMessage("");

    if (!isEditing && (!values.password || values.password.length < 6)) {
      setErrorMessage("Password must be at least 6 characters for new users.");
      return;
    }

    if (isEditing && values.password && values.password.length < 6) {
      setErrorMessage("New password must be at least 6 characters.");
      return;
    }

    try {
      if (isEditing) {
        const payload = {
          fullName: values.fullName,
          email: values.email,
          role: values.role,
        };
        if (values.password) payload.password = values.password;
        const res = await updateUser(editingId, payload);
        setSuccessMessage(res.message || "User updated!");
      } else {
        const res = await createUser({
          fullName: values.fullName,
          email: values.email,
          role: values.role,
          password: values.password,
        });
        setSuccessMessage(res.message || "User created!");
      }
      resetForm();
      await loadUsers();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "User save failed"));
    }
  };

  const handleToggleStatus = async (userItem) => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await toggleUserStatus(userItem.id, !userItem.isActive);
      setSuccessMessage(res.message);
      await loadUsers();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to update status"));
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
          <h1 className="text-2xl font-bold text-gray-900">
            User Management (Admin)
          </h1>
          <p className="text-sm text-gray-600">
            Create, search, filter, paginate, activate/deactivate, and delete
            users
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

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="user-name">Full Name</Label>
                  <Input
                    id="user-name"
                    placeholder="Full name"
                    {...register("fullName")}
                  />
                  {errors.fullName && (
                    <p className="text-xs text-red-600">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="user-email">Email</Label>
                  <Input
                    id="user-email"
                    type="email"
                    placeholder="user@pulseworks.ai"
                    {...register("email")}
                  />
                  {errors.email && (
                    <p className="text-xs text-red-600">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="user-role">Role</Label>
                  <Select id="user-role" {...register("role")}>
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
                    placeholder={
                      isEditing ? "Leave blank to keep current" : "Min 6 chars"
                    }
                    {...register("password")}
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
                    disabled={isSubmitting}
                    className="flex-1 bg-blue-600 text-white hover:bg-blue-700"
                  >
                    {isSubmitting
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
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">
                      Users ({pagination.total})
                    </CardTitle>
                    <CardDescription>
                      Page {pagination.page} of {pagination.totalPages}
                    </CardDescription>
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

                {/* Search & Filters */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Input
                    placeholder="Search name or email..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                  <Select
                    value={roleFilter}
                    onChange={(e) => {
                      setRoleFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">All Roles</option>
                    <option value="Admin">Admin</option>
                    <option value="Manager">Manager</option>
                    <option value="Employee">Employee</option>
                  </Select>
                  <Select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">All Status</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </Select>
                </div>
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
                      <div className="flex items-center gap-3">
                        {u.profileImage?.url ? (
                          <img
                            src={u.profileImage.url}
                            alt={u.fullName}
                            className="size-10 rounded-full border border-gray-300 object-cover"
                          />
                        ) : (
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gray-300 bg-blue-50 text-sm font-bold text-blue-600">
                            {u.fullName?.charAt(0)?.toUpperCase() || "U"}
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-gray-900">
                            {u.fullName}{" "}
                            <span className="ml-1 rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                              {u.role}
                            </span>
                            <span
                              className={`ml-1 rounded px-2 py-0.5 text-xs font-medium ${
                                u.isActive
                                  ? "bg-green-100 text-green-700"
                                  : "bg-gray-200 text-gray-700"
                              }`}
                            >
                              {u.isActive ? "Active" : "Inactive"}
                            </span>
                          </p>
                          <p className="text-xs text-gray-600">{u.email}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleStatus(u)}
                        >
                          {u.isActive ? "Deactivate" : "Activate"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingId(u.id);
                            setValue("fullName", u.fullName);
                            setValue("email", u.email);
                            setValue("role", u.role || "Employee");
                            setValue("password", "");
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

              {/* Pagination */}
              <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="text-xs text-gray-600">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                >
                  Next
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}

export default UsersPage;
