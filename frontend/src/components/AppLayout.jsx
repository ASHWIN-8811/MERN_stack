import SystemBanner from "@/components/SystemBanner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

function AppLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-100">
      <SystemBanner />
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}

export default AppLayout;
