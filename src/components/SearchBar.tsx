import { Search } from "lucide-react";

type SearchBarProps = {
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  filters?: React.ReactNode;
};

export default function SearchBar({ value, placeholder, onChange, filters }: SearchBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex flex-1 items-center gap-2 rounded-2xl border border-ink-700/70 bg-ink-800/80 px-4 py-2">
        <Search className="h-4 w-4 text-ink-100/80" />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder ?? "검색어를 입력하세요"}
          className="w-full bg-transparent text-sm text-ink-100 placeholder:text-ink-100/60 focus:outline-none"
        />
      </div>
      {filters}
    </div>
  );
}
