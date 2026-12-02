import SystemBanner from "@/components/SystemBanner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { cn } from "@/lib/utils";

function AuthShell({ children, containerClassName = "max-w-md" }) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-100">
      <SystemBanner />
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className={cn("w-full", containerClassName)}>{children}</div>
      </main>
      <Footer />
    </div>
  );
}

export default AuthShell;
