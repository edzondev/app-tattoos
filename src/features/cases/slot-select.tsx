import { INPUT } from "@/components/form/fields";
import { formatShortDay, formatTime, toDay } from "@/lib/lima";

export function SlotSelect({
  slots,
  value,
  onChange,
  label,
}: {
  slots: Array<Date>;
  value: Date;
  onChange: (date: Date) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value.getTime()}
      onChange={(event) => onChange(new Date(Number(event.target.value)))}
      className={`${INPUT} cursor-pointer font-bold`}
    >
      {slots.map((slot) => (
        <option key={slot.getTime()} value={slot.getTime()}>
          {formatShortDay(toDay(slot))}, {formatTime(slot)}
        </option>
      ))}
    </select>
  );
}
