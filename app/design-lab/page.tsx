import DesignLab from "@/components/lab/DesignLab";
import { isLabSection } from "@/lib/lab/navigation";
import "./lab.css";

export const metadata = {
  title: "Generative Design Lab · Mecase",
  description: "Generate phone case geometry from sound, personal events, shared compositions and Case DNA.",
};

export default function DesignLabPage({ searchParams }: { searchParams: { lab?: string | string[] } }) {
  const section = isLabSection(searchParams.lab) ? searchParams.lab : "studio";
  return <DesignLab key={section} initialSection={section} />;
}
