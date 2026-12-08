import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/context/useAuth";
import { cn } from "@/lib/utils";
import BrandLogo from "@/components/BrandLogo";

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === "Admin";
  const isManagerOrAdmin = user?.role === "Admin" || user?.role === "Manager";

  const workspacePath = isManagerOrAdmin
    ? "/admin/dashboard"
    : "/employee/dashboard";

  const navItems = [
    { label: "Home", to: "/" },
    ...(user
      ? [
          {
            label: isAdmin ? "Admin Workspace" : "My Workspace",
            to: workspacePath,
          },
          { label: isManagerOrAdmin ? "Tasks" : "My Tasks", to: "/tasks" },
          ...(isManagerOrAdmin
            ? [{ label: "Create Task", to: "/tasks/new" }]
            : []),
          {
            label: isManagerOrAdmin ? "Projects" : "My Projects",
            to: "/projects",
          },
          { label: isManagerOrAdmin ? "Teams" : "My Teams", to: "/teams" },
          ...(isManagerOrAdmin
            ? [{ label: "Employees", to: "/employees" }]
            : []),
          ...(isAdmin ? [{ label: "Users", to: "/users" }] : []),
          { label: "AI Chat", to: "/ai-chat" },
          { label: "Profile", to: "/profile" },
        ]
      : []),
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white shadow-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <BrandLogo />

        {/* Desktop Links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-blue-50 text-blue-600"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <span className="rounded bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                {user.fullName} ({user.role})
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLogout}
              >
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "px-4"
                )}
              >
                Login
              </Link>
              <Link
                to="/register"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "bg-blue-600 px-4 text-white hover:bg-blue-700"
                )}
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          className="inline-flex size-9 items-center justify-center rounded-md border border-gray-300 text-gray-700 lg:hidden"
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-gray-200 bg-white px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3 py-2 text-sm font-medium",
                    isActive
                      ? "bg-blue-50 text-blue-600"
                      : "text-gray-600 hover:bg-gray-100"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-3 border-t border-gray-200 pt-3">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-700">
                  {user.fullName} ({user.role})
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                >
                  Logout
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "w-full"
                  )}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "w-full bg-blue-600 text-white hover:bg-blue-700"
                  )}
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
