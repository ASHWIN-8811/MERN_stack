import { Link, Navigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/useAuth";
import { cn } from "@/lib/utils";

function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return (
      <AppLayout>
        <Card className="mx-auto max-w-md bg-white">
          <CardContent className="py-10 text-center text-sm text-gray-500">
            Checking session...
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <AppLayout>
        <Card className="mx-auto max-w-md bg-white">
          <CardHeader>
            <CardTitle className="text-xl text-red-600">
              Access Denied (403)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Your current role (<strong>{user.role}</strong>) does not have
              permission to view this page.
            </p>
            <Link
              to="/dashboard"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-9 bg-blue-600 px-4 text-white hover:bg-blue-700"
              )}
            >
              Back to Dashboard
            </Link>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  return children;
}

export default ProtectedRoute;
