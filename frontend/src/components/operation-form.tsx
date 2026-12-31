'use client';

import { type FormEvent, useState } from 'react';
import { useSubmitOperation } from '@/hooks/use-submit-operation';
import { MONEY_INPUT_PATTERN, parseMoney } from '@/lib/money';
import type { Currency, Operation, TransactionType } from '@/lib/types';
import { ErrorMessage } from './error-message';
import { TransactionTypeOptions } from './transaction-type-options';

interface OperationFormProps {
  playerId: string;
  currency: Currency;
}

export function OperationForm({ playerId, currency }: OperationFormProps) {
  const [type, setType] = useState<TransactionType>('deposit');
  const [amount, setAmount] = useState('');
  const [betId, setBetId] = useState('');
  const submission = useSubmitOperation(playerId);

  const needsAmount = type !== 'rollback';
  const needsBetId = type === 'win' || type === 'rollback';

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submission.mutate(buildOperation(type, amount, betId), {
      onSuccess: () => {
        setAmount('');
        setBetId('');
      },
    });
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Операция</h2>
      <label>
        Тип
        <select
          value={type}
          onChange={(event) => setType(event.target.value as TransactionType)}
        >
          <TransactionTypeOptions />
        </select>
      </label>
      {needsAmount && (
        <label>
          Сумма, {currency}
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            pattern={MONEY_INPUT_PATTERN}
            placeholder="10.50"
            title="Число, не больше двух знаков после запятой"
            required
          />
        </label>
      )}
      {needsBetId && (
        <label>
          Номер ставки
          <input
            value={betId}
            onChange={(event) => setBetId(event.target.value)}
            inputMode="numeric"
            pattern="\d+"
            title="Номер ставки из истории операций"
            required
          />
        </label>
      )}
      <button disabled={submission.isPending}>
        {submission.isPending ? 'Отправляем…' : 'Выполнить'}
      </button>
      <ErrorMessage error={submission.error} />
    </form>
  );
}

function buildOperation(
  type: TransactionType,
  amount: string,
  betId: string,
): Operation {
  switch (type) {
    case 'rollback':
      return { type, betId: Number(betId) };
    case 'win':
      return { type, amount: parseMoney(amount), betId: Number(betId) };
    default:
      return { type, amount: parseMoney(amount) };
  }
}
