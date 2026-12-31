'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { createPlayer } from '@/lib/api';
import { CURRENCIES, type Currency } from '@/lib/types';
import { ErrorMessage } from './error-message';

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
      <h2>Новый игрок</h2>
      <label>
        Валюта
        <select
          value={currency}
          onChange={(event) => setCurrency(event.target.value as Currency)}
        >
          {CURRENCIES.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
      <button disabled={creation.isPending}>Создать</button>
      <ErrorMessage error={creation.error} />
    </form>
  );
}
