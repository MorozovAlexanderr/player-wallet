import { TRANSACTION_TYPE_LABELS } from '@/lib/labels';
import { TRANSACTION_TYPES } from '@/lib/types';

export function TransactionTypeOptions() {
  return TRANSACTION_TYPES.map((type) => (
    <option key={type} value={type}>
      {TRANSACTION_TYPE_LABELS[type]}
    </option>
  ));
}
