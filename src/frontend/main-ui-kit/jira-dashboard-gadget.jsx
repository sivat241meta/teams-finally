/**
 * Teams, Finally: "Team workload" Jira dashboard gadget.
 *
 * A compact version of the Workload tab on the app's global page: one table row per team
 * (open, overdue, unassigned, pressure) and a bar chart of open items per team.
 *
 * UI Kit note: only components exported by @forge/react can be rendered (no <div>, <span>, etc.).
 * Data comes from the shared resolver: getPulse() -> { teams: [Workload], generatedAt } or { error }.
 * The server caches getPulse for a few minutes; the Refresh button asks for fresh numbers.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import ForgeReconciler, {
  Button,
  DynamicTable,
  EmptyState,
  Heading,
  HorizontalBarChart,
  Inline,
  LoadingButton,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from '@forge/react';
import { invoke } from '@forge/bridge';

// Gadgets are narrow, so we show at most this many teams.
const MAX_TEAMS = 6;

// ---------------------------------------------------------------- helpers

/** Always returns an array, so `.map` never crashes on missing data. */
const arr = (value) => (Array.isArray(value) ? value : []);

/** "10:42" */
function formatTime(iso) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** Same Calm / Busy / High pressure mapping as the global page. Null when there is no score. */
function pressureLevel(score) {
  const n = Number(score);
  if (score === null || score === undefined || !Number.isFinite(n)) return null;
  if (n >= 67) return { label: 'High pressure', appearance: 'removed' };
  if (n >= 34) return { label: 'Busy', appearance: 'moved' };
  return { label: 'Calm', appearance: 'success' };
}

/** Calls a resolver and normalises the answer to { data } or { error }. */
async function callResolver(name, payload) {
  try {
    const result = await invoke(name, payload || {});
    if (result && typeof result === 'object' && !Array.isArray(result) && result.error) {
      return { error: String(result.error) };
    }
    return { data: result };
  } catch (e) {
    return { error: (e && e.message) || 'Something went wrong. Please try again.' };
  }
}

// ---------------------------------------------------------------- building blocks

/** A number in a table cell; red or yellow (and bold) only when it is above zero. */
const Count = ({ value, tone }) => {
  const n = Number(value) || 0;
  const color = n > 0 && tone === 'danger' ? 'color.text.danger' : n > 0 && tone === 'warning' ? 'color.text.warning' : 'color.text';
  return (
    <Text color={color} weight={n > 0 && tone ? 'bold' : 'regular'}>
      {String(n)}
    </Text>
  );
};

/** One row per team. */
const TeamsTable = ({ teams }) => {
  const head = {
    cells: [
      { key: 'team', content: 'Team' },
      { key: 'open', content: 'Open' },
      { key: 'overdue', content: 'Overdue' },
      { key: 'unassigned', content: 'Unassigned' },
      { key: 'pressure', content: 'Pressure' },
    ],
  };
  const rows = teams.map((t, i) => {
    const level = pressureLevel(t.pressure);
    return {
      key: `team-${t.id || i}`,
      cells: [
        {
          key: 'team',
          content: (
            <Inline space="space.075" alignBlock="center" shouldWrap>
              <Text weight="medium">{t.name || 'Unnamed team'}</Text>
              {t.isMine ? <Lozenge appearance="inprogress">Your team</Lozenge> : null}
            </Inline>
          ),
        },
        { key: 'open', content: <Count value={t.open} /> },
        { key: 'overdue', content: <Count value={t.overdue} tone="danger" /> },
        { key: 'unassigned', content: <Count value={t.unassigned} tone="warning" /> },
        // Blank when the team has no pressure score.
        { key: 'pressure', content: level ? <Lozenge appearance={level.appearance}>{level.label}</Lozenge> : null },
      ],
    };
  });
  return <DynamicTable head={head} rows={rows} label="Team workload" />;
};

/** Open items per team, busiest first. */
const OpenByTeamChart = ({ teams }) => {
  const top = [...teams].sort((a, b) => (Number(b.open) || 0) - (Number(a.open) || 0)).slice(0, MAX_TEAMS);
  if (!top.some((t) => Number(t.open) > 0)) {
    return <Text color="color.text.subtle">No open work across these teams.</Text>;
  }
  const data = top.map((t) => ({ team: t.name || 'Unnamed team', open: Number(t.open) || 0 }));
  return (
    <HorizontalBarChart
      data={data}
      xAccessor="team"
      yAccessor="open"
      title="Open items per team"
      height={Math.max(140, 70 + top.length * 32)}
      showBorder={false}
      hideMenu
    />
  );
};

// ---------------------------------------------------------------- gadget

const App = () => {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const started = useRef(false);

  // `force` skips the server's short-lived cache (used by the Refresh button).
  const load = useCallback(async (force) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    const res = await callResolver('getPulse', force ? { force: true } : undefined);
    setState((s) => ({ loading: false, data: res.error ? s.data : res.data || {}, error: res.error || null }));
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    load(false);
  }, [load]);

  const allTeams = arr(state.data && state.data.teams).filter(Boolean);
  const teams = allTeams.slice(0, MAX_TEAMS);
  const updated = state.data && state.data.generatedAt;

  let body;
  if (state.loading && !state.data) {
    body = (
      <Inline space="space.100" alignBlock="center">
        <Spinner size="small" label="Loading team workload" />
        <Text color="color.text.subtle">Counting open work…</Text>
      </Inline>
    );
  } else if (state.error) {
    body = (
      <SectionMessage appearance="error" title="Couldn't load team workload">
        <Stack space="space.100">
          <Text>{state.error}</Text>
          <Inline>
            <Button spacing="compact" onClick={() => load(true)}>
              Retry
            </Button>
          </Inline>
        </Stack>
      </SectionMessage>
    );
  } else if (!teams.length) {
    body = <EmptyState width="narrow" header="No teams yet" description="Open Apps → Teams, Finally once to sync your teams." />;
  } else {
    body = (
      <Stack space="space.200">
        <TeamsTable teams={teams} />
        <OpenByTeamChart teams={teams} />
        {allTeams.length > teams.length ? (
          <Text size="small" color="color.text.subtlest">
            {`Showing ${teams.length} of ${allTeams.length} teams. Open Apps → Teams, Finally to see them all.`}
          </Text>
        ) : null}
      </Stack>
    );
  }

  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center" space="space.100" shouldWrap>
        <Heading size="small">Team workload</Heading>
        <Inline space="space.100" alignBlock="center">
          {updated ? (
            <Text size="small" color="color.text.subtlest">
              {`Updated ${formatTime(updated)}`}
            </Text>
          ) : null}
          <LoadingButton spacing="compact" isLoading={state.loading} onClick={() => load(true)}>
            Refresh
          </LoadingButton>
        </Inline>
      </Inline>
      {body}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
