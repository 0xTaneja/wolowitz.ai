import { HeroSection } from "@/components/home/hero-section";
import { Navbar } from "@/components/home/navbar";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background relative overflow-hidden">
      {/* Subtle gradient orbs */}
      <div className="pointer-events-none absolute top-[-20%] left-[50%] -translate-x-1/2 w-[800px] h-[600px] rounded-full bg-web3/[0.04] blur-[120px]" />
      <Navbar />
      <main className="flex-1 flex items-center justify-center relative">
        <HeroSection />
      </main>
    </div>
  );
}
