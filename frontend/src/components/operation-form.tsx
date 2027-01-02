'use client';

import { type FormEvent, useState } from 'react';
import { useSubmitOperation } from '@/hooks/use-submit-operation';
import {
  CURRENCY_LABELS,
  SUBMIT_LABELS,
  TRANSACTION_TYPE_LABELS,
} from '@/lib/labels';
import { MONEY_INPUT_PATTERN, parseMoney } from '@/lib/money';
import type { Currency, Operation, TransactionType } from '@/lib/types';
import { ErrorMessage } from './error-message';
import { OptionChips } from './option-chips';

interface OperationFormProps {
  playerId: string;
  initialCurrency: Currency;
}

export function OperationForm({
  playerId,
  initialCurrency,
}: OperationFormProps) {
  const [type, setType] = useState<TransactionType>('deposit');
  const [currency, setCurrency] = useState(initialCurrency);
  const [amount, setAmount] = useState('');
  const [betId, setBetId] = useState('');
  const submission = useSubmitOperation(playerId);

  const needsAmount = type !== 'rollback';
  const needsBetId = type === 'win' || type === 'rollback';

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submission.mutate(buildOperation(type, currency, amount, betId), {
      onSuccess: () => {
        setAmount('');
        setBetId('');
      },
    });
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>New operation</h2>
      <OptionChips
        legend="Type"
        labels={TRANSACTION_TYPE_LABELS}
        value={type}
        onChange={setType}
      />
      {!needsBetId && (
        <OptionChips
          legend="Currency"
          labels={CURRENCY_LABELS}
          value={currency}
          onChange={setCurrency}
        />
      )}
      {needsAmount && (
        <label>
          {needsBetId
            ? 'Amount, in the currency of the bet'
            : `Amount, ${currency}`}
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            pattern={MONEY_INPUT_PATTERN}
            placeholder="10.50"
            title="A number with up to two decimal places"
            required
          />
        </label>
      )}
      {needsBetId && (
        <label>
          Bet number
          <input
            value={betId}
            onChange={(event) => setBetId(event.target.value)}
            inputMode="numeric"
            pattern="\d+"
            title="Bet number from the operation history"
            required
          />
        </label>
      )}
      <button disabled={submission.isPending}>
        {submission.isPending ? 'Submitting…' : SUBMIT_LABELS[type]}
      </button>
      <ErrorMessage error={submission.error} />
    </form>
  );
}

function buildOperation(
  type: TransactionType,
  currency: Currency,
  amount: string,
  betId: string,
): Operation {
  switch (type) {
    case 'rollback':
      return { type, betId: Number(betId) };
    case 'win':
      return { type, amount: parseMoney(amount), betId: Number(betId) };
    default:
      return { type, currency, amount: parseMoney(amount) };
  }
}
