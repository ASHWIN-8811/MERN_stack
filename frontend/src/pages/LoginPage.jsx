import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
import { useAuth } from "@/context/useAuth";
import { getApiErrorMessage } from "@/services/api";
import { loginUser } from "@/services/userService";

function LoginPage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setLoading(true);

    try {
      const data = await loginUser({ email, password });
      const loggedUser = data.user;
      setUser(loggedUser);
      const targetPath =
        loggedUser?.role === "Admin" || loggedUser?.role === "Manager"
          ? "/admin/dashboard"
          : "/employee/dashboard";
      setStatusMessage(
        `${data.message} Opening ${loggedUser?.role || "Employee"} workspace...`
      );
      setTimeout(() => {
        navigate(targetPath);
      }, 600);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = (event) => {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage(
      email
        ? `Password reset link info sent for ${email}.`
        : "Please enter your email address first, then click Forgot Password."
    );
  };

  return (
    <AuthShell>
      <Card className="bg-white">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-gray-900">
            Login to PulseWorks-AI
          </CardTitle>
          <CardDescription>
            Sign in securely with HttpOnly cookie JWT authentication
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

          {statusMessage && (
            <div
              role="status"
              className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700"
            >
              {statusMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <a
                  href="#forgot-password"
                  onClick={handleForgotPassword}
                  className="text-xs text-blue-600 hover:underline"
                >
                  Forgot Password?
                </a>
              </div>
              <Input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={loading}
              className="h-10 w-full bg-blue-600 text-white hover:bg-blue-700"
            >
              {loading ? "Logging in..." : "Login"}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center border-t border-gray-200 pt-4 text-sm text-gray-600">
          <span>
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-semibold text-blue-600 hover:underline">
              Register here
            </Link>
          </span>
        </CardFooter>
      </Card>
    </AuthShell>
  );
}

export default LoginPage;
