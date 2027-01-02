import http from 'k6/http';
import { check } from 'k6';

const API_URL = __ENV.API_URL;
const PLAYERS = 200;
const INITIAL_BALANCE = 100_000_000;
const STAKE = 100;
const VIRTUAL_USERS = 50;
const SCENARIO_SECONDS = 20;

const SCENARIO_LABELS = {
  many_players: `${PLAYERS} players`,
  one_player: 'One player',
};

export const options = {
  scenarios: {
    many_players: {
      executor: 'constant-vus',
      exec: 'playAsRandomPlayer',
      vus: VIRTUAL_USERS,
      duration: `${SCENARIO_SECONDS}s`,
    },
    one_player: {
      executor: 'constant-vus',
      exec: 'playAsSamePlayer',
      vus: VIRTUAL_USERS,
      duration: `${SCENARIO_SECONDS}s`,
      startTime: `${SCENARIO_SECONDS + 5}s`,
    },
  },
  thresholds: {
    checks: ['rate==1'],
    'http_reqs{scenario:many_players}': ['count>0'],
    'http_reqs{scenario:one_player}': ['count>0'],
    'http_req_duration{scenario:many_players}': ['p(95)<500'],
    'http_req_duration{scenario:one_player}': ['p(95)<500'],
  },
  summaryTrendStats: ['med', 'p(95)', 'p(99)', 'max'],
};

export function setup() {
  return Array.from({ length: PLAYERS }, () => {
    const playerId = post('/players', { currency: 'EUR' }).json('id');
    execute(playerId, {
      type: 'deposit',
      currency: 'EUR',
      amount: INITIAL_BALANCE,
    });
    return playerId;
  });
}

export function playAsRandomPlayer(playerIds) {
  play(playerIds[Math.floor(Math.random() * playerIds.length)]);
}

export function playAsSamePlayer(playerIds) {
  play(playerIds[0]);
}

export function teardown(playerIds) {
  const reconciliation = http.get(`${API_URL}/reconciliation`);
  const balances = playerIds.map((id) =>
    http.get(`${API_URL}/players/${id}/balance`).json('0.balance'),
  );

  check(null, {
    'balances match the ledger': () => reconciliation.json('isConsistent'),
    'no money is lost or duplicated': () =>
      balances.every((balance) => balance === INITIAL_BALANCE),
  });
}

export function handleSummary({ metrics }) {
  const rows = Object.entries(SCENARIO_LABELS).map(([scenario, label]) => {
    const { count } = metrics[`http_reqs{scenario:${scenario}}`].values;
    const duration = metrics[`http_req_duration{scenario:${scenario}}`].values;
    const latencies = options.summaryTrendStats.map(
      (stat) => `${duration[stat].toFixed(0)} ms`,
    );
    return [label, Math.round(count / SCENARIO_SECONDS), ...latencies];
  });
  const table = [
    ['Scenario', 'Operations/s', ...options.summaryTrendStats],
    Array(options.summaryTrendStats.length + 2).fill('---'),
    ...rows,
  ].map((cells) => `| ${cells.join(' | ')} |`);
  const { passes, fails } = metrics.checks.values;

  return {
    stdout: `\n${table.join('\n')}\n\nChecks: ${passes} passed, ${fails} failed\n`,
  };
}

function play(playerId) {
  const bet = execute(playerId, {
    type: 'bet',
    currency: 'EUR',
    amount: STAKE,
  });
  execute(playerId, { type: 'win', amount: STAKE, betId: bet.json('id') });
}

function execute(playerId, operation) {
  const response = post(`/players/${playerId}/transactions`, operation, {
    'Idempotency-Key': crypto.randomUUID(),
  });
  check(response, { 'operation is accepted': ({ status }) => status === 201 });
  return response;
}

function post(path, body, headers = {}) {
  return http.post(`${API_URL}${path}`, JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}
