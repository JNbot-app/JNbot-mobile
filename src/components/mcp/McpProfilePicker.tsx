import React, { useMemo } from "react";
import { PickerField } from "../PickerField";
import { useStore } from "../../store/store";

const ALL = "*";

/** Profiles an AI client may use; "All profiles" excludes picking single ones, like the desktop selector. */
export function McpProfilePicker({ value, onChange }: { value: string[]; onChange: (profileKeys: string[]) => void }) {
  const profiles = useStore((state) => state.profiles);
  const options = useMemo(
    () => [{ label: "All profiles", value: ALL }, ...profiles.map(({ id, name }) => ({ label: name, value: id }))],
    [profiles],
  );
  return (
    <PickerField
      title="Profiles"
      multiple
      options={options}
      value={value}
      placeholder="Choose profiles"
      onChange={(next) => {
        const keys = next as string[];
        const pickedAll = keys.includes(ALL) && !value.includes(ALL);
        onChange(pickedAll ? [ALL] : keys.filter((key) => key !== ALL || keys.length === 1));
      }}
    />
  );
}
