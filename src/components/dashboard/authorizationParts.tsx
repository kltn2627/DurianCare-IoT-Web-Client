export function formatAuthorizationDate(value?: string | null) {
  return value ? new Date(value).toLocaleDateString("vi-VN") : "Không giới hạn";
}

export function Heading({ icon, text, title }: { icon: React.ReactNode; text: string; title: string }) {
  return (
    <div className="flex items-center gap-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e9f0ea] text-[#2E5A44]">{icon}</span>
      <div>
        <h2 className="text-[15px] font-bold">{title}</h2>
        <p className="mt-1 text-[13px] text-[#7e8b83]">{text}</p>
      </div>
    </div>
  );
}

export function Tags({ labels }: { labels: string[] }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {labels.map((label) => (
        <span key={label} className="rounded-full bg-[#eef3ee] px-3 py-1 text-[13px] font-bold text-[#587161]">{label}</span>
      ))}
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="rounded-xl bg-[#f6f8f5] px-5 py-4 text-sm text-[#7f8c84]">{text}</p>;
}

export function Checks({ legend, onToggle, options, selected }: {
  legend: string;
  onToggle: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  selected: string[];
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#f6f8f5] px-4 py-3 text-sm font-semibold">
            <input type="checkbox" className="accent-[#2E5A44]" checked={selected.includes(option.value)} onChange={() => onToggle(option.value)} />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
