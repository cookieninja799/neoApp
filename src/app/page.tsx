import ScenePage from "@/components/Scene/SceneLoader";
import { getTodayNeoDay } from "@/lib/neo/server";

export const dynamic = "force-dynamic";

export default async function Page() {
  const result = await getTodayNeoDay();

  return <ScenePage result={result} />;
}
