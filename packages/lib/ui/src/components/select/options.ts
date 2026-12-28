/** The shapes a `Select`'s options come in, and how they're read. */

/** One choice in a `Select`. */
export interface SelectOption<Value extends string = string> {
  /** What choosing the option reports. Unique within the select. */
  value: Value;

  /** Text shown for the option, and in the trigger once it's chosen. */
  label: string;

  /** Shows the option but keeps it from being chosen. @default false */
  disabled?: boolean;
}

/** A run of options set apart from the rest by a rule on either side. */
export interface SelectOptionGroup<Value extends string = string> {
  /** Heading over the group. Leave it out for the rules alone. */
  label?: string;

  /** The group's options, in order. */
  options: ReadonlyArray<SelectOption<Value>>;
}

/** What a `Select` accepts in its `options`: choices and groups of them. */
export type SelectEntry<Value extends string = string> =
  SelectOption<Value> | SelectOptionGroup<Value>;

/** A stretch of the list between two rules. */
export interface SelectSection {
  label: string | undefined;

  /** Where the section starts, counting options from the top. */
  start: number;

  options: ReadonlyArray<SelectOption>;
}

/** Every option in order, groups opened up. */
export const flattenEntries = <Value extends string>(
  entries: ReadonlyArray<SelectEntry<Value>>,
): ReadonlyArray<SelectOption<Value>> =>
  entries.flatMap((entry) => ('options' in entry ? entry.options : [entry]));

/**
 * Split the entries where the list draws its rules: around each group.
 * Options between groups share a section. Empty groups are left out, so
 * two rules never meet.
 */
export const toSections = (
  entries: ReadonlyArray<SelectEntry>,
): ReadonlyArray<SelectSection> => {
  const sections: SelectSection[] = [];
  let start = 0;
  let loose: SelectOption[] = [];

  const push = (
    label: string | undefined,
    options: ReadonlyArray<SelectOption>,
  ) => {
    if (options.length === 0) return;

    sections.push({ label, start, options });
    start += options.length;
  };

  for (const entry of entries) {
    if ('options' in entry) {
      push(undefined, loose);
      loose = [];
      push(entry.label, entry.options);
    } else loose.push(entry);
  }

  push(undefined, loose);

  return sections;
};
