import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, BookOpen, Layers, PlayCircle } from "lucide-react";
import { api } from "../services/api";
import { lessonPath } from "../utils/navigation";

// Searches the published courses and their chapters and lessons. The course
// list is small, so it is loaded once on first focus and filtered in the
// browser as the student types.
export default function DashboardSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null); // null = not loaded yet
  const [active, setActive] = useState(0);
  const loading = useRef(false);
  const boxRef = useRef(null);

  async function load() {
    if (items || loading.current) return;
    loading.current = true;
    try {
      const courses = await api.courses.list();
      const details = await Promise.all(
        courses.map((c) => api.courses.get(c.id).catch(() => ({ ...c, modules: [] })))
      );
      const all = [];
      for (const c of details) {
        all.push({ kind: "course", title: c.title, sub: c.exam_category, to: `/course?id=${c.id}` });
        for (const m of c.modules || []) {
          all.push({ kind: "chapter", title: m.title, sub: c.title, to: `/course?id=${c.id}` });
          for (const l of m.lessons || []) {
            all.push({ kind: "lesson", title: l.title, sub: `${c.title} · ${m.title}`, to: lessonPath(l.id, c.id, l.lesson_type) });
          }
        }
      }
      setItems(all);
    } catch {
      setItems([]);
    } finally {
      loading.current = false;
    }
  }

  useEffect(() => {
    const close = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const q = query.trim().toLowerCase();
  const results = q && items
    ? items.filter((it) => it.title.toLowerCase().includes(q) || it.sub?.toLowerCase().includes(q)).slice(0, 8)
    : [];

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && results[active]) { setOpen(false); navigate(results[active].to); }
    else if (e.key === "Escape") setOpen(false);
  };

  const Icon = { course: BookOpen, chapter: Layers, lesson: PlayCircle };

  return (
    <div className="relative hidden md:block" ref={boxRef}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-faint)]" />
      <input
        type="text"
        role="combobox"
        aria-expanded={open && !!q}
        aria-label="Search courses and lessons"
        placeholder="Search courses and lessons..."
        className="app-input w-64 pl-9 pr-4 py-1.5 text-sm"
        value={query}
        onFocus={() => { load(); setOpen(true); }}
        onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); }}
        onKeyDown={onKeyDown}
      />
      {open && q && (
        <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--card-bg)] shadow-lg z-50 py-1" role="listbox">
          {items === null ? (
            <p className="px-4 py-3 text-xs text-[var(--text-muted)]">Searching…</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-3 text-xs text-[var(--text-muted)]">No courses or lessons match "{query.trim()}".</p>
          ) : results.map((it, i) => {
            const I = Icon[it.kind];
            return (
              <Link
                key={`${it.kind}-${it.to}-${i}`}
                to={it.to}
                role="option"
                aria-selected={i === active}
                onClick={() => setOpen(false)}
                onMouseEnter={() => setActive(i)}
                className={`flex items-start gap-3 px-4 py-2.5 text-sm ${i === active ? "bg-[var(--surface-2)]" : ""}`}
              >
                <I className="w-4 h-4 mt-0.5 shrink-0 text-teal-600" />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-[var(--text)]">{it.title}</span>
                  <span className="block truncate text-xs text-[var(--text-muted)] capitalize">{it.kind} · {it.sub}</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
