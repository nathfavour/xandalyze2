import { fetchPNodes } from '../services/pNodeService';
import { DashboardContent } from '../components/DashboardContent';

export const revalidate = 30; // Revalidate every 30 seconds on the server

export default async function Home() {
  const initialNodes = await fetchPNodes();

  return <DashboardContent initialNodes={initialNodes} />;
}
