import sprite from "@/assets/icons.svg";

export type IconName =
  | "arm"
  | "back"
  | "broken-link"
  | "brush"
  | "calendar"
  | "camera"
  | "chest"
  | "coins"
  | "forearm"
  | "hand"
  | "leg"
  | "phone"
  | "warning";

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" className={`shrink-0 ${className}`}>
      <use href={`${sprite}#${name}`} />
    </svg>
  );
}
