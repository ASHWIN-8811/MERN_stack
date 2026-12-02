import { Link } from "react-router-dom";
import { CheckCircle, ClipboardList, Database, Users } from "lucide-react";
import SystemBanner from "@/components/SystemBanner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: ClipboardList,
    title: "Create & Manage Tasks",
    description:
      "Add new tasks with title, description, priority, due date, and status using validated forms.",
  },
  {
    icon: Users,
    title: "Employee & User Records",
    description:
      "Register users, assign tasks to employees, and update or remove records easily.",
  },
  {
    icon: Database,
    title: "MongoDB Database Storage",
    description:
      "All users and tasks are stored safely in MongoDB with Express and Mongoose APIs.",
  },
];

function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-100">
      <SystemBanner />
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-gray-200 bg-white px-4 py-14">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
              Welcome to PulseWorks-AI
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base text-gray-600">
              A simple task and team management web application to create tasks,
              assign employees, track progress, and manage user accounts in one
              place.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/register"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-10 bg-blue-600 px-5 text-white hover:bg-blue-700"
                )}
              >
                Register
              </Link>
              <Link
                to="/login"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-10 px-5"
                )}
              >
                Login
              </Link>
              <Link
                to="/dashboard"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "lg" }),
                  "h-10 px-5"
                )}
              >
                Open Dashboard
              </Link>
              <Link
                to="/tasks/new"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-10 px-5"
                )}
              >
                Create New Task
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="mx-auto max-w-6xl px-4 py-12">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-gray-900">Key Features</h2>
            <p className="mt-2 text-sm text-gray-600">
              Everything you need to organize tasks and team members.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="bg-white">
                  <CardHeader>
                    <Icon className="mb-2 size-8 text-blue-600" />
                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>

          {/* Simple Quick Info Card */}
          <Card className="mt-8 bg-white">
            <CardContent className="flex flex-col items-start justify-between gap-4 py-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <CheckCircle className="mt-0.5 size-5 shrink-0 text-blue-600" />
                <div>
                  <h3 className="font-semibold text-gray-900">
                    Ready to manage your tasks?
                  </h3>
                  <p className="text-sm text-gray-600">
                    Visit the Tasks page or create a new task right away.
                  </p>
                </div>
              </div>
              <Link
                to="/tasks"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-10 bg-blue-600 px-4 text-white hover:bg-blue-700"
                )}
              >
                View All Tasks
              </Link>
            </CardContent>
          </Card>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default LandingPage;
