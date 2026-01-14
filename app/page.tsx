import { Suspense } from 'react';
import { fetchPNodes } from '../services/pNodeService';
import { DashboardContent } from '../components/DashboardContent';

export const revalidate = 30; // Revalidate every 30 seconds on the server

async function DashboardWrapper() {
  const initialNodes = await fetchPNodes();
  return <DashboardContent initialNodes={initialNodes} />;
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-full items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-xandeum-blue border-t-transparent"></div>
          <p className="text-slate-400 font-medium animate-pulse">Initializing Xandalyze...</p>
        </div>
      </div>
    }>
      <DashboardWrapper />
    </Suspense>
  );
}
