'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { createPlayer } from '@/lib/api';
import { CURRENCY_LABELS } from '@/lib/labels';
import type { Currency } from '@/lib/types';
import { ErrorMessage } from './error-message';
import { OptionChips } from './option-chips';

export function CreatePlayerForm() {
  const router = useRouter();
  const [currency, setCurrency] = useState<Currency>('EUR');
  const creation = useMutation({
    mutationFn: createPlayer,
    onSuccess: ({ id }) => router.push(`/players/${id}`),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    creation.mutate(currency);
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>New player</h2>
      <OptionChips
        legend="Currency"
        labels={CURRENCY_LABELS}
        value={currency}
        onChange={setCurrency}
      />
      <button disabled={creation.isPending}>Create player</button>
      <ErrorMessage error={creation.error} />
    </form>
  );
}
