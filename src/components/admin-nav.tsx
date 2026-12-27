import { Link } from "@tanstack/react-router";

export const ADMIN_TABS = [
  {
    to: "/admin",
    label: "Hoy",
    exact: true,
    path: "M4 5h16v14H4zM4 14h5l1.5 2h3L15 14h5",
  },
  {
    to: "/admin/agenda",
    label: "Agenda",
    path: "M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8",
  },
  {
    to: "/admin/trabajos",
    label: "Trabajos",
    path: "M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15.5 8.5h.01",
  },
  {
    to: "/admin/ajustes",
    label: "Ajustes",
    path: "M4 8h9M17 8h3M4 16h3M11 16h9M15 5.5v5M9 13.5v5",
  },
] as const;

// Abajo en el celular, al alcance del pulgar. A la izquierda en la computadora
export function AdminNav() {
  return (
    <nav
      aria-label="Panel"
      className="bg-ink border-edge max-lg:grid max-lg:grid-cols-4 max-lg:gap-1 max-lg:border-t-2 max-lg:p-2 max-lg:pb-[max(1rem,env(safe-area-inset-bottom))] lg:flex lg:flex-col lg:gap-2"
    >
      {ADMIN_TABS.map(({ to, label, path, ...tab }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: "exact" in tab }}
          className="aria-[current=page]:bg-orange aria-[current=page]:text-ink rounded-inner flex items-center font-bold max-lg:min-h-[58px] max-lg:flex-col max-lg:justify-center max-lg:gap-[3px] max-lg:text-sm lg:min-h-14 lg:gap-3.5 lg:px-[18px] lg:text-lg"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-[26px]"
          >
            <path d={path} />
          </svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
