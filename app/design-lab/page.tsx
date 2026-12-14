import DesignLab from "@/components/lab/DesignLab";
import { isLabSection } from "@/lib/lab/navigation";
import { getLabPreset } from "@/lib/lab/presets";
import "./lab.css";

export const metadata = {
  title: "Generative Design Lab · Mecase",
  description: "Generate phone case geometry from sound, personal events, shared compositions and Case DNA.",
};

export default function DesignLabPage({ searchParams }: { searchParams: { lab?: string | string[]; starter?: string | string[] } }) {
  const section = isLabSection(searchParams.lab) ? searchParams.lab : "studio";
  const preset = section === "studio" ? getLabPreset(searchParams.starter) : undefined;
  return <DesignLab key={preset?.slug ?? section} initialSection={section} starter={preset} />;
}
