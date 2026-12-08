import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/useAuth";

function DashboardPage() {
  const { user } = useAuth();

  if (user?.role === "Admin" || user?.role === "Manager") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Navigate to="/employee/dashboard" replace />;
}

export default DashboardPage;
