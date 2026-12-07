import { SWATCHES } from "@/lib/catalog";

export default function ColorOptions({
  value, label, onChange,
}: {
  value: string | null;
  label: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="color-options" role="group" aria-label={label}>
      {SWATCHES.map(({ name, color }) => (
        <button
          key={color}
          type="button"
          className="color-swatch"
          style={{ backgroundColor: color }}
          onClick={() => onChange(color)}
          aria-label={name}
          title={name}
          aria-pressed={value?.toLowerCase() === color}
        />
      ))}
      <input type="color" value={value ?? "#ffffff"} onChange={(e) => onChange(e.target.value)}
        aria-label={`Custom ${label.toLowerCase()}`} title="Pick a custom color" />
    </div>
  );
}
