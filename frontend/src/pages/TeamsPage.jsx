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
import { useAuth } from "@/context/useAuth";
import { getApiErrorMessage } from "@/services/api";
import {
  addTeamMember,
  createTeam,
  deleteTeam,
  getTeams,
  removeTeamMember,
  updateTeam,
} from "@/services/teamService";
import { getAssignableUsers } from "@/services/userService";

const teamSchema = z.object({
  name: z.string().trim().min(2, "Team name must be at least 2 characters"),
  description: z.string().trim().optional(),
  leader: z.string().min(1, "Please select a team leader"),
});

function TeamsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const canManageMembers = user?.role === "Admin" || user?.role === "Manager";

  const [teams, setTeams] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [memberPickMap, setMemberPickMap] = useState({});

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(teamSchema),
    defaultValues: { name: "", description: "", leader: "" },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const [teamData, userList] = await Promise.all([
        getTeams({ search }),
        canManageMembers ? getAssignableUsers() : Promise.resolve([]),
      ]);
      setTeams(teamData.teams || []);
      setAssignableUsers(userList);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to load teams"));
    } finally {
      setLoading(false);
    }
  }, [search, canManageMembers]);

  useEffect(() => {
    let ignore = false;

    async function fetchTeamsInEffect() {
      try {
        const [teamData, userList] = await Promise.all([
          getTeams({ search }),
          canManageMembers ? getAssignableUsers() : Promise.resolve([]),
        ]);
        if (!ignore) {
          setTeams(teamData.teams || []);
          setAssignableUsers(userList);
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(getApiErrorMessage(error, "Failed to load teams"));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchTeamsInEffect();

    return () => {
      ignore = true;
    };
  }, [search, canManageMembers]);

  const resetForm = () => {
    reset({ name: "", description: "", leader: "" });
    setEditingId(null);
  };

  const onSubmit = async (values) => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      if (editingId) {
        const res = await updateTeam(editingId, values);
        setSuccessMessage(res.message || "Team updated!");
      } else {
        const res = await createTeam(values);
        setSuccessMessage(res.message || "Team created!");
      }
      resetForm();
      await loadData();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to save team"));
    }
  };

  const handleAddMember = async (teamId) => {
    const memberId = memberPickMap[teamId];
    if (!memberId) {
      setErrorMessage("Please select an employee to add.");
      return;
    }
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await addTeamMember(teamId, memberId);
      setSuccessMessage(res.message || "Member added!");
      setMemberPickMap((prev) => ({ ...prev, [teamId]: "" }));
      await loadData();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to add member"));
    }
  };

  const handleRemoveMember = async (teamId, memberId) => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await removeTeamMember(teamId, memberId);
      setSuccessMessage(res.message || "Member removed!");
      await loadData();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to remove member"));
    }
  };

  const handleDeleteTeam = async (id) => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await deleteTeam(id);
      setSuccessMessage(res.message || "Team deleted!");
      if (editingId === id) resetForm();
      await loadData();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Failed to delete team"));
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Team Management</h1>
          <p className="text-sm text-gray-600">
            Create teams, assign team leaders, and manage team members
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
          {isAdmin && (
            <Card className="bg-white lg:col-span-4">
              <CardHeader>
                <CardTitle className="text-lg">
                  {editingId ? "Edit Team" : "Create New Team"}
                </CardTitle>
                <CardDescription>
                  Admins can create teams and assign leaders
                </CardDescription>
              </CardHeader>

              <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="team-name">Team Name</Label>
                    <Input
                      id="team-name"
                      placeholder="e.g., Frontend Team"
                      {...register("name")}
                    />
                    {errors.name && (
                      <p className="text-xs text-red-600">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="team-desc">Description</Label>
                    <Textarea
                      id="team-desc"
                      placeholder="Brief team description"
                      {...register("description")}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="team-leader">Team Leader</Label>
                    <Select id="team-leader" {...register("leader")}>
                      <option value="">Select team leader</option>
                      {assignableUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.fullName} ({u.role})
                        </option>
                      ))}
                    </Select>
                    {errors.leader && (
                      <p className="text-xs text-red-600">
                        {errors.leader.message}
                      </p>
                    )}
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
                          ? "Update Team"
                          : "Create Team"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <Card
            className={`bg-white ${isAdmin ? "lg:col-span-8" : "lg:col-span-12"}`}
          >
            <CardHeader className="border-b border-gray-200 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">
                    Teams ({teams.length})
                  </CardTitle>
                  <CardDescription>
                    Teams and assigned members from MongoDB
                  </CardDescription>
                </div>
                <div className="w-56">
                  <Input
                    placeholder="Search team name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-4">
              {loading ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  Loading teams...
                </p>
              ) : teams.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">
                  No teams found.
                </p>
              ) : (
                <div className="space-y-4">
                  {teams.map((team) => {
                    const isLeader =
                      String(team.leader?.id || "") === String(user?.id || "");
                    const canEditMembers = isAdmin || isLeader;

                    return (
                      <div
                        key={team.id}
                        className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-bold text-gray-900">
                              {team.name}
                            </h3>
                            {team.description && (
                              <p className="text-sm text-gray-600">
                                {team.description}
                              </p>
                            )}
                            <p className="mt-1 text-xs text-gray-600">
                              Leader:{" "}
                              <strong>
                                {team.leader?.fullName || "Unassigned"}
                              </strong>{" "}
                              ({team.leader?.email})
                            </p>
                          </div>

                          {isAdmin && (
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setEditingId(team.id);
                                  setValue("name", team.name);
                                  setValue("description", team.description);
                                  setValue("leader", team.leader?.id || "");
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDeleteTeam(team.id)}
                              >
                                Delete
                              </Button>
                            </div>
                          )}
                        </div>

                        {/* Members list */}
                        <div className="space-y-2 border-t border-gray-200 pt-2.5">
                          <p className="text-xs font-semibold text-gray-700">
                            Members ({team.members?.length || 0}):
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {(team.members || []).length === 0 ? (
                              <span className="text-xs text-gray-500">
                                No members added yet.
                              </span>
                            ) : (
                              team.members.map((member) => (
                                <span
                                  key={member.id}
                                  className="inline-flex items-center gap-1.5 rounded border border-gray-300 bg-white px-2.5 py-1 text-xs"
                                >
                                  <span>
                                    {member.fullName} ({member.role})
                                  </span>
                                  {canEditMembers && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveMember(team.id, member.id)
                                      }
                                      className="font-bold text-red-600 hover:text-red-800"
                                      title="Remove member"
                                    >
                                      ×
                                    </button>
                                  )}
                                </span>
                              ))
                            )}
                          </div>

                          {canEditMembers && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <div className="w-60">
                                <Select
                                  value={memberPickMap[team.id] || ""}
                                  onChange={(e) =>
                                    setMemberPickMap((prev) => ({
                                      ...prev,
                                      [team.id]: e.target.value,
                                    }))
                                  }
                                >
                                  <option value="">Select user to add...</option>
                                  {assignableUsers.map((u) => (
                                    <option key={u.id} value={u.id}>
                                      {u.fullName} ({u.role})
                                    </option>
                                  ))}
                                </Select>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleAddMember(team.id)}
                              >
                                + Add Member
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}

export default TeamsPage;
