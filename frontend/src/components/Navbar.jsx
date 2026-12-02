import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import BrandLogo from "@/components/BrandLogo";

const navItems = [
  { label: "Home", to: "/" },
  { label: "Dashboard", to: "/dashboard" },
  { label: "Tasks", to: "/tasks" },
  { label: "Create Task", to: "/tasks/new" },
  { label: "Employees", to: "/employees" },
  { label: "Users", to: "/users" },
];

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white shadow-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <BrandLogo />

        {/* Desktop Links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors",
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

        {/* Desktop Login / Register */}
        <div className="hidden items-center gap-2 md:flex">
          <Link
            to="/login"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "px-4")}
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
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          className="inline-flex size-9 items-center justify-center rounded-md border border-gray-300 text-gray-700 md:hidden"
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-gray-200 bg-white px-4 py-3 md:hidden">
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

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-gray-200 pt-3">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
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
        </div>
      )}
    </header>
  );
}

export default Navbar;
