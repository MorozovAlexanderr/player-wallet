import { useId } from 'react';
import styles from './option-chips.module.css';

interface OptionChipsProps<Option extends string> {
  legend: string;
  labels: Record<Option, string>;
  value: Option;
  onChange: (option: Option) => void;
}

export function OptionChips<Option extends string>({
  legend,
  labels,
  value,
  onChange,
}: OptionChipsProps<Option>) {
  const name = useId();
  const options = Object.keys(labels) as Option[];

  return (
    <fieldset className={styles.group}>
      <legend>{legend}</legend>
      {options.map((option) => (
        <label key={option} className={styles.chip}>
          <input
            type="radio"
            name={name}
            checked={option === value}
            onChange={() => onChange(option)}
          />
          {labels[option]}
        </label>
      ))}
    </fieldset>
  );
}
