import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
import { useAuth } from "@/context/useAuth";
import { getApiErrorMessage } from "@/services/api";
import {
  deleteProfileImage,
  uploadProfileImage,
} from "@/services/userService";

function ProfilePage() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuth();

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleUpload = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!selectedFile) {
      setErrorMessage("Please choose an image file first.");
      return;
    }

    setUploading(true);
    try {
      const data = await uploadProfileImage(selectedFile);
      setUser(data.user);
      setSuccessMessage(data.message || "Profile image uploaded!");
      setSelectedFile(null);
      setFileInputKey((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "Failed to upload profile image")
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteImage = async () => {
    setErrorMessage("");
    setSuccessMessage("");
    setDeleting(true);

    try {
      const data = await deleteProfileImage();
      setUser(data.user);
      setSuccessMessage(data.message || "Profile image deleted!");
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "Failed to delete profile image")
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
            <p className="text-sm text-gray-600">
              Authenticated via HttpOnly cookie JWT (/api/auth/me) with
              Cloudinary profile image upload
            </p>
          </div>
          <Button type="button" variant="outline" onClick={handleLogout}>
            Logout
          </Button>
        </div>

        <Card className="bg-white">
          <CardHeader className="border-b border-gray-200 pb-4">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              {user?.profileImage?.url ? (
                <img
                  src={user.profileImage.url}
                  alt={user.fullName}
                  className="size-20 rounded-full border border-gray-300 object-cover"
                />
              ) : (
                <div className="flex size-20 items-center justify-center rounded-full border border-gray-300 bg-blue-50 text-2xl font-bold text-blue-600">
                  {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
                </div>
              )}

              <div>
                <CardTitle className="text-xl font-bold text-gray-900">
                  {user?.fullName}
                </CardTitle>
                <CardDescription>{user?.email}</CardDescription>
                <p className="mt-1 inline-block rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                  Role: {user?.role}
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-5 pt-4">
            {errorMessage && (
              <div
                role="alert"
                className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700"
              >
                {successMessage}
              </div>
            )}

            {user?.profileImage?.url && (
              <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
                <p>
                  <strong>Cloudinary Public ID:</strong>{" "}
                  {user.profileImage.publicId}
                </p>
                <p className="mt-1 truncate">
                  <strong>Image URL:</strong>{" "}
                  <a
                    href={user.profileImage.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {user.profileImage.url}
                  </a>
                </p>
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="profile-image-input">
                  Upload or Replace Profile Image (JPG, JPEG, PNG, WEBP · Max 2
                  MB)
                </Label>
                <Input
                  key={fileInputKey}
                  id="profile-image-input"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  disabled={uploading}
                  className="bg-blue-600 text-white hover:bg-blue-700"
                >
                  {uploading
                    ? "Uploading to Cloudinary..."
                    : user?.profileImage?.url
                      ? "Replace Profile Image"
                      : "Upload Profile Image"}
                </Button>

                {user?.profileImage?.url && (
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={deleting}
                    onClick={handleDeleteImage}
                  >
                    {deleting ? "Deleting..." : "Delete Profile Image"}
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default ProfilePage;
