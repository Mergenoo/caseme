import Simulator from "@/components/simulator/Simulator";
import { getStarter } from "@/lib/starters";
import "./studio.css";

export const metadata = { title: "Case Studio · Mecase" };

export default function CaseSimulatorPage({ searchParams }: { searchParams: { starter?: string | string[] } }) {
  const starter = typeof searchParams.starter === "string" ? getStarter(searchParams.starter) : undefined;
  return <Simulator key={starter?.id ?? "studio"} starter={starter} />;
}
