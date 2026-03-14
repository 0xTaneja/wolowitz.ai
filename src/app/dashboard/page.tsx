import { Navbar } from "@/components/home/navbar";
import { ProjectList } from "@/components/dashboard/project-list";
import Link from "next/link";

export default function DashboardPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Projects</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Your dApps and smart contracts
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-web3 hover:text-web3/80 transition-colors"
          >
            New project
          </Link>
        </div>
        <ProjectList />
      </main>
    </div>
  );
}
