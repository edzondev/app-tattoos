import sprite from "@/assets/icons.svg";

export type IconName =
  | "arm"
  | "back"
  | "beer"
  | "book"
  | "broken-link"
  | "brush"
  | "calendar"
  | "camera"
  | "chest"
  | "coins"
  | "forearm"
  | "hand"
  | "heart"
  | "hourglass"
  | "id"
  | "leg"
  | "lotus"
  | "meal"
  | "phone"
  | "search"
  | "shirt"
  | "sleep"
  | "warning";

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" className={`shrink-0 ${className}`}>
      <use href={`${sprite}#${name}`} />
    </svg>
  );
}
