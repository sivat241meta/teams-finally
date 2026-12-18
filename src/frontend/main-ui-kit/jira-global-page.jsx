/**
 * Teams, Finally: global page (Apps → Teams, Finally).
 *
 * Three tabs:
 *  - Workload        : open / overdue / unassigned work per team, load per person and a rebalance hint
 *  - My teams' work  : every open work item that belongs to any team the signed-in user is in
 *  - Setup           : sync teams, sample data, notifications, a JQL cheatsheet and app status
 *
 * UI Kit note: only components exported by @forge/react can be rendered (no <div>, <span>, etc.).
 * All data comes from the app's resolver via `invoke(name, payload)`; any resolver may answer
 * `{ error: "message" }`, which we show as an error message with a Retry button.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Checkbox,
  Code,
  DynamicTable,
  EmptyState,
  Heading,
  HelperMessage,
  HorizontalBarChart,
  Inline,
  Label,
  Link,
  List,
  ListItem,
  LoadingButton,
  Lozenge,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTransition,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
  Toggle,
  User,
  ValidMessage,
  xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

// ---------------------------------------------------------------- styles (design tokens only)
// Design note: sharp corners everywhere (radius.small = 4px max), no pill-shaped boxes.

const cardStyle = xcss({
  backgroundColor: 'elevation.surface.raised',
  borderColor: 'color.border',
  borderStyle: 'solid',
  borderWidth: 'border.width',
  borderRadius: 'radius.small',
  padding: 'space.300',
});

const tabBodyStyle = xcss({ paddingTop: 'space.300' });

// Stat tiles get a soft background that hints at their meaning (red = overdue, yellow = unassigned).
const tileBase = { borderRadius: 'radius.small', padding: 'space.150', minWidth: '128px' };
const tileStyles = {
  neutral: xcss({ ...tileBase, backgroundColor: 'color.background.neutral' }),
  danger: xcss({ ...tileBase, backgroundColor: 'color.background.danger' }),
  warning: xcss({ ...tileBase, backgroundColor: 'color.background.warning' }),
  success: xcss({ ...tileBase, backgroundColor: 'color.background.success' }),
};

// One suggested move in the Rebalance dialog: a thin divider above each row.
const moveRowStyle = xcss({
  borderTopColor: 'color.border',
  borderTopStyle: 'solid',
  borderTopWidth: 'border.width',
  paddingBlock: 'space.150',
});

// Lines the move details up under the checkbox label.
const moveDetailStyle = xcss({ paddingInlineStart: 'space.300', paddingTop: 'space.050' });

// ---------------------------------------------------------------- small helpers

const MY_TEAMS_JQL = 'teamMember = currentUser() AND statusCategory != Done';

/** Always returns an array, so `.map` never crashes on missing data. */
const arr = (value) => (Array.isArray(value) ? value : []);

/** "1 work item" / "3 work items". */
const plural = (n, word) => `${n} ${word}${Number(n) === 1 ? '' : 's'}`;

/** Relative Jira search URL for a JQL query. */
const jqlUrl = (jql) => `/issues/?jql=${encodeURIComponent(jql || '')}`;

/** Removes a trailing ORDER BY so the query reads nicely on screen. */
const withoutOrderBy = (jql) => String(jql || '').replace(/\s+ORDER BY[\s\S]*$/i, '');

/** Escapes a value for use inside double quotes in JQL. */
const jqlString = (value) => `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

const pad = (n) => String(n).padStart(2, '0');

/** Today as YYYY-MM-DD in the viewer's time zone (Jira due dates have no time part). */
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parses a Jira due date (YYYY-MM-DD) as a local date, so it never shifts by a day. */
function parseDay(day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(day || ''));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

const isOverdue = (day) => Boolean(day) && String(day).slice(0, 10) < todayKey();

/** "18 Dec 2026" */
function formatDay(day) {
  const d = parseDay(day);
  return d ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
}

/** "18 Dec 2026, 10:42" */
function formatDateTime(iso) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return '';
  return `${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
}

/** "10:42" */
function formatTime(iso) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** "just now" / "5 min ago" / "3 h ago" / "2 days ago" */
function timeAgo(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  if (!iso || Number.isNaN(ms)) return '';
  const min = Math.round(ms / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours} h ago`;
  return plural(Math.round(hours / 24), 'day') + ' ago';
}

/** Picks a Lozenge colour from a status name (we only get the name, not its category). */
function statusAppearance(name) {
  const s = String(name || '').toLowerCase();
  if (/done|closed|resolved|complete/.test(s)) return 'success';
  if (/block|hold|impediment/.test(s)) return 'removed';
  if (/progress|review|doing|develop|testing|qa|waiting/.test(s)) return 'inprogress';
  return 'default';
}

/** Turns the 0-100 pressure score into a word people understand. */
function pressureLevel(score) {
  const n = Number(score);
  if (score === null || score === undefined || !Number.isFinite(n)) return null;
  if (n >= 67) return { label: 'High pressure', appearance: 'removed' };
  if (n >= 34) return { label: 'Busy', appearance: 'moved' };
  return { label: 'Calm', appearance: 'success' };
}

/**
 * Calls a resolver and normalises the answer to { data } or { error },
 * whether the backend returned { error } or the call itself threw.
 */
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

/**
 * Loads a resolver the first time its tab becomes active, and again whenever `version`
 * changes (for example after a sync or after sample data is loaded).
 */
function useTabData(name, active, version) {
  const [state, setState] = useState({ loading: false, data: null, error: null });
  const requested = useRef(null);

  const load = useCallback(
    async (payload) => {
      setState((s) => ({ ...s, loading: true, error: null }));
      const res = await callResolver(name, payload);
      setState((s) => ({ loading: false, data: res.error ? s.data : res.data, error: res.error || null }));
    },
    [name]
  );

  useEffect(() => {
    if (active && requested.current !== version) {
      requested.current = version;
      // The first load may use the server's short-lived cache; later loads (after a sync or a
      // sample-data change) always ask for fresh numbers.
      load(version === 0 ? undefined : { force: true });
    }
  }, [active, version, load]);

  return { ...state, reload: () => load({ force: true }) };
}

// ---------------------------------------------------------------- shared building blocks

/** Spinner with a short explanation of what we are waiting for. */
const Loading = ({ label }) => (
  <Inline space="space.100" alignBlock="center">
    <Spinner size="medium" label={label} />
    <Text color="color.text.subtle">{label}</Text>
  </Inline>
);

/** Error message with a Retry button. */
const ErrorPanel = ({ title = 'Something went wrong', message, onRetry }) => (
  <SectionMessage appearance="error" title={title}>
    <Stack space="space.150">
      <Text>{message || 'Please try again in a moment.'}</Text>
      {onRetry ? (
        <Inline>
          <Button onClick={onRetry}>Retry</Button>
        </Inline>
      ) : null}
    </Stack>
  </SectionMessage>
);

/** Bordered container used for team cards and Setup sections. */
const Card = ({ children }) => <Box xcss={cardStyle}>{children}</Box>;

/** Big number with a small label, e.g. "Overdue 3". */
const StatTile = ({ label, value, tone = 'neutral' }) => (
  <Box xcss={tileStyles[tone] || tileStyles.neutral}>
    <Stack space="space.050">
      <Text size="small" color="color.text.subtle">
        {label}
      </Text>
      <Heading size="large" as="span">
        {String(value ?? 0)}
      </Heading>
    </Stack>
  </Box>
);

/** Label + value pair used on the Setup tab. */
const Fact = ({ label, children }) => (
  <Stack space="space.025">
    <Text size="small" color="color.text.subtlest">
      {label}
    </Text>
    {typeof children === 'string' || typeof children === 'number' ? <Text weight="semibold">{String(children)}</Text> : children}
  </Stack>
);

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

const PressureLozenge = ({ score }) => {
  const level = pressureLevel(score);
  return level ? <Lozenge appearance={level.appearance}>{level.label}</Lozenge> : null;
};

/** Due date text, plus a red "Overdue" lozenge when it is in the past. */
const DueDate = ({ day }) => {
  if (!day) return <Text color="color.text.subtlest">No due date</Text>;
  return (
    <Inline space="space.075" alignBlock="center">
      <Text>{formatDay(day)}</Text>
      {isOverdue(day) ? <Lozenge appearance="removed">Overdue</Lozenge> : null}
    </Inline>
  );
};

// ---------------------------------------------------------------- Workload tab

/** One row per team, sortable, so people can compare teams at a glance. */
const TeamsOverview = ({ teams }) => {
  const head = {
    cells: [
      { key: 'team', content: 'Team', isSortable: true },
      { key: 'open', content: 'Open', isSortable: true },
      { key: 'overdue', content: 'Overdue', isSortable: true },
      { key: 'unassigned', content: 'Unassigned', isSortable: true },
      { key: 'pressure', content: 'Pressure', isSortable: true },
    ],
  };
  const rows = teams.map((t, i) => ({
    key: `row-${t.id || i}`,
    cells: [
      {
        key: String(t.name || '').toLowerCase(),
        content: (
          <Inline space="space.100" alignBlock="center">
            <Text weight="medium">{t.name || 'Unnamed team'}</Text>
            {t.isMine ? <Lozenge appearance="inprogress">Your team</Lozenge> : null}
          </Inline>
        ),
      },
      { key: Number(t.open) || 0, content: <Count value={t.open} /> },
      { key: Number(t.overdue) || 0, content: <Count value={t.overdue} tone="danger" /> },
      { key: Number(t.unassigned) || 0, content: <Count value={t.unassigned} tone="warning" /> },
      { key: Number(t.pressure) || 0, content: <PressureLozenge score={t.pressure} /> },
    ],
  }));
  return (
    <Card>
      <Stack space="space.150">
        <Heading size="small">All teams at a glance</Heading>
        <DynamicTable head={head} rows={rows} defaultSortKey="pressure" defaultSortOrder="DESC" label="Workload by team" />
        <Text size="small" color="color.text.subtlest">
          Pressure weighs open, overdue and unassigned work against the number of people in the team.
        </Text>
      </Stack>
    </Card>
  );
};

/** Open items per team member as a horizontal bar chart (top 10 people). */
const PeopleLoad = ({ people }) => {
  const top = people.slice(0, 10);
  if (!top.some((p) => Number(p.open) > 0)) {
    return <Text color="color.text.subtle">Nobody on this team has open work assigned right now.</Text>;
  }
  const data = top.map((p) => ({ person: p.name || 'Unknown', open: Number(p.open) || 0 }));
  return (
    <Stack space="space.050">
      <HorizontalBarChart
        data={data}
        xAccessor="person"
        yAccessor="open"
        title="Open items per person"
        height={Math.max(160, 80 + top.length * 36)}
        showBorder={false}
        hideMenu
      />
      {people.length > top.length ? (
        <Text size="small" color="color.text.subtlest">
          {`Showing the 10 busiest of ${people.length} members.`}
        </Text>
      ) : null}
    </Stack>
  );
};

/** JQL for one person's open items inside a team's search. */
function personJql(teamJql, accountId) {
  return `${withoutOrderBy(teamJql)} AND assignee = ${jqlString(accountId)} ORDER BY duedate ASC`;
}

/** The three open items due soonest, so risk is visible without leaving the page. */
const NextDue = ({ items }) => {
  const dated = arr(items).filter((i) => i && i.duedate).slice(0, 3);
  if (!dated.length) return null;
  return (
    <Stack space="space.075">
      <Text weight="semibold">Due soonest</Text>
      {dated.map((item) => (
        <Inline key={item.key} space="space.100" alignBlock="center" shouldWrap>
          <Text>
            <Link href={`/browse/${item.key}`}>{item.key}</Link>
          </Text>
          <Text>{item.summary || 'Untitled work item'}</Text>
          <Text color="color.text.subtle">{`· ${item.assignee || 'Unassigned'} · due ${formatDay(item.duedate)}`}</Text>
          {isOverdue(item.duedate) ? <Lozenge appearance="removed">Overdue</Lozenge> : null}
        </Inline>
      ))}
    </Stack>
  );
};

/** A person as an avatar + name when we have their account id, otherwise just the name. */
const Person = ({ person }) =>
  person && person.accountId ? <User accountId={person.accountId} /> : <Text>{(person && person.name) || 'Unassigned'}</Text>;

/** "+2" / "−2" / "" for the before → after table. */
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '');

/**
 * Before → after open items per person. "After" is worked out live from the moves that are
 * still ticked, so the table always matches what the button will do.
 */
const BeforeAfter = ({ before, moves, checked }) => {
  const people = arr(before).filter((p) => p && p.accountId);
  if (!people.length) return null;
  const delta = {};
  moves.forEach((m) => {
    if (!checked[m.key]) return;
    if (m.from && m.from.accountId) delta[m.from.accountId] = (delta[m.from.accountId] || 0) - 1;
    if (m.to && m.to.accountId) delta[m.to.accountId] = (delta[m.to.accountId] || 0) + 1;
  });
  const head = {
    cells: [
      { key: 'person', content: 'Person' },
      { key: 'before', content: 'Open now' },
      { key: 'after', content: 'After moving' },
    ],
  };
  const rows = people.map((p) => {
    const before = Number(p.open) || 0;
    const change = delta[p.accountId] || 0;
    return {
      key: `ba-${p.accountId}`,
      cells: [
        { key: p.name || '', content: <Text>{p.name || 'Unknown'}</Text> },
        { key: before, content: <Text>{String(before)}</Text> },
        {
          key: before + change,
          content: (
            <Inline space="space.075" alignBlock="center">
              <Text weight={change ? 'bold' : 'regular'}>{String(before + change)}</Text>
              {change ? (
                <Text size="small" color={change < 0 ? 'color.text.success' : 'color.text.subtle'}>
                  {`(${signed(change)})`}
                </Text>
              ) : null}
            </Inline>
          ),
        },
      ],
    };
  });
  return (
    <Stack space="space.100">
      <Text weight="semibold">Open items per person</Text>
      <DynamicTable head={head} rows={rows} label="Open items before and after rebalancing" />
    </Stack>
  );
};

/** One suggested move: checkbox with the summary, then key, due date and from → to. */
const MoveRow = ({ move, isChecked, onToggle, isDisabled }) => (
  <Box xcss={moveRowStyle}>
    <Checkbox
      id={`move-${move.key}`}
      name="moves"
      value={move.key}
      label={move.summary || move.key}
      isChecked={isChecked}
      isDisabled={isDisabled}
      onChange={onToggle}
    />
    <Box xcss={moveDetailStyle}>
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <Text size="small">
          <Link href={`/browse/${move.key}`}>{move.key}</Link>
        </Text>
        {move.duedate ? (
          <Text size="small" color="color.text.subtle">
            {`due ${formatDay(move.duedate)}`}
          </Text>
        ) : null}
        {isOverdue(move.duedate) ? <Lozenge appearance="removed">Overdue</Lozenge> : null}
        <Person person={move.from} />
        <Text color="color.text.subtle">→</Text>
        <Person person={move.to} />
      </Inline>
    </Box>
  </Box>
);

/**
 * "Rebalance <team>" dialog. Loads a suggested plan from the server, lets the user untick moves,
 * then applies only the ticked ones. The server re-checks the plan before assigning anything.
 */
const RebalanceModal = ({ team, onClose, onApplied }) => {
  const [plan, setPlan] = useState({ loading: true, data: null, error: null });
  const [checked, setChecked] = useState({}); // work item key -> ticked?
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState(null);
  const started = useRef(false);

  const loadPlan = useCallback(async () => {
    setPlan({ loading: true, data: null, error: null });
    const res = await callResolver('getRebalancePlan', { teamId: team.id });
    if (res.error) {
      setPlan({ loading: false, data: null, error: res.error });
      return;
    }
    const data = res.data || {};
    setPlan({ loading: false, data, error: null });
    // Every suggested move starts ticked.
    const initial = {};
    arr(data.moves).forEach((m) => {
      if (m && m.key) initial[m.key] = true;
    });
    setChecked(initial);
  }, [team.id]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    loadPlan();
  }, [loadPlan]);

  const moves = arr(plan.data && plan.data.moves).filter((m) => m && m.key);
  const keys = moves.filter((m) => checked[m.key]).map((m) => m.key);
  const teamName = (plan.data && plan.data.teamName) || team.name || 'team';

  const apply = async () => {
    setApplying(true);
    setApplyError(null);
    const res = await callResolver('applyRebalance', { teamId: team.id, keys });
    setApplying(false);
    if (res.error) {
      setApplyError(res.error);
      return;
    }
    onApplied(res.data || {});
  };

  let body;
  if (plan.loading) {
    body = <Loading label="Working out a fair plan…" />;
  } else if (plan.error) {
    body = <ErrorPanel title="Couldn't build a plan" message={plan.error} onRetry={loadPlan} />;
  } else if (!moves.length) {
    body = <Text>This team is already balanced.</Text>;
  } else {
    body = (
      <Stack space="space.300">
        <Text color="color.text.subtle">
          {`We suggest moving ${plural(moves.length, 'work item')} from the busiest people to those with the most room. Untick anything that should stay where it is. Only the assignee changes.`}
        </Text>
        <Stack space="space.0">
          {moves.map((m) => (
            <MoveRow
              key={m.key}
              move={m}
              isChecked={Boolean(checked[m.key])}
              isDisabled={applying}
              onToggle={() => setChecked((c) => ({ ...c, [m.key]: !c[m.key] }))}
            />
          ))}
        </Stack>
        <BeforeAfter before={plan.data && plan.data.before} moves={moves} checked={checked} />
      </Stack>
    );
  }

  return (
    <Modal onClose={() => (applying ? null : onClose())} width="large">
      <ModalHeader>
        <ModalTitle>{`Rebalance ${teamName}`}</ModalTitle>
      </ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          {body}
          {applyError ? <ErrorPanel title="Couldn't move the work items" message={applyError} onRetry={apply} /> : null}
        </Stack>
      </ModalBody>
      <ModalFooter>
        <Button appearance="subtle" isDisabled={applying} onClick={onClose}>
          {moves.length ? 'Cancel' : 'Close'}
        </Button>
        {moves.length ? (
          <LoadingButton appearance="primary" isLoading={applying} isDisabled={!keys.length} onClick={apply}>
            {`Move ${plural(keys.length, 'item')}`}
          </LoadingButton>
        ) : null}
      </ModalFooter>
    </Modal>
  );
};

/** Outcome of a rebalance, shown on the team card after the dialog closes. */
const RebalanceResult = ({ result }) => {
  const applied = arr(result && result.applied);
  const failed = arr(result && result.failed);
  return (
    <Stack space="space.100">
      {applied.length ? <ValidMessage>{`Moved ${plural(applied.length, 'item')}.`}</ValidMessage> : null}
      {!applied.length && !failed.length ? <Text color="color.text.subtle">Nothing was moved.</Text> : null}
      {failed.length ? (
        <SectionMessage appearance="warning" title={`${plural(failed.length, 'item')} couldn't be moved`}>
          <List type="unordered">
            {failed.map((f, i) => (
              <ListItem key={`failed-${f.key || i}`}>
                <Text>
                  {f.key ? <Link href={`/browse/${f.key}`}>{f.key}</Link> : 'Work item'}
                  {`: ${f.error || 'Jira refused the change.'}`}
                </Text>
              </ListItem>
            ))}
          </List>
        </SectionMessage>
      ) : null}
    </Stack>
  );
};

/** Card with everything we know about one team's workload. */
const TeamCard = ({ team, onRebalanced }) => {
  const [planOpen, setPlanOpen] = useState(false);
  const [moved, setMoved] = useState(null); // result of applyRebalance, shown under the hint
  const people = arr(team.people);
  const memberCount = Number(team.memberCount) || people.length;
  const overdue = Number(team.overdue) || 0;
  const unassigned = Number(team.unassigned) || 0;
  const hint = team.hint && team.hint.from && team.hint.to ? team.hint : null;
  const outside = Number(team.assignedOutsideTeam) || 0;

  return (
    <Card>
      <Stack space="space.200">
        {/* Header: name, badges and a link to the same search in Jira */}
        <Inline spread="space-between" alignBlock="center" shouldWrap>
          <Inline space="space.100" alignBlock="center" shouldWrap>
            <Heading size="small">{team.name || 'Unnamed team'}</Heading>
            {team.isMine ? <Lozenge appearance="inprogress">Your team</Lozenge> : null}
            <PressureLozenge score={team.pressure} />
          </Inline>
          <Inline space="space.200" alignBlock="center">
            {team.membersKnown !== false ? (
              <Text size="small" color="color.text.subtle">
                {plural(memberCount, 'member')}
              </Text>
            ) : null}
            {team.jql ? (
              <Text>
                <Link href={jqlUrl(team.jql)}>Open in Jira</Link>
              </Text>
            ) : null}
          </Inline>
        </Inline>

        {/* Headline numbers */}
        <Inline space="space.150" shouldWrap>
          <StatTile label="Open" value={Number(team.open) || 0} />
          <StatTile label="Overdue" value={overdue} tone={overdue > 0 ? 'danger' : 'neutral'} />
          <StatTile label="Unassigned" value={unassigned} tone={unassigned > 0 ? 'warning' : 'neutral'} />
        </Inline>

        {/* Load per person (needs the member list from Teamwork Graph) */}
        {team.membersKnown === false ? (
          <SectionMessage appearance="information">
            <Text>Members not loaded yet — click Sync teams on the Setup tab.</Text>
          </SectionMessage>
        ) : people.length ? (
          <PeopleLoad people={people} />
        ) : (
          <Text color="color.text.subtle">This team has no members listed in Atlassian Teams.</Text>
        )}

        {outside > 0 ? (
          <Text size="small" color="color.text.subtle">
            {`${plural(outside, 'open item')} ${outside === 1 ? 'is' : 'are'} assigned to people outside this team.`}
          </Text>
        ) : null}

        {hint ? (
          <SectionMessage appearance="warning" title="Rebalance?">
            <Stack space="space.100">
              <Text>
                {`${hint.from.name} has ${plural(Number(hint.from.open) || 0, 'open item')}, ${hint.to.name} has ${Number(hint.to.open) || 0}. Moving ${Number(hint.move) || 1} would even it out.`}
              </Text>
              <Inline space="space.200" alignBlock="center" shouldWrap>
                {team.id ? (
                  <Button
                    appearance="primary"
                    onClick={() => {
                      setMoved(null);
                      setPlanOpen(true);
                    }}
                  >
                    Rebalance…
                  </Button>
                ) : null}
                {team.jql && hint.from.accountId ? (
                  <Text>
                    <Link href={jqlUrl(personJql(team.jql, hint.from.accountId))}>{`Review ${hint.from.name}'s items`}</Link>
                  </Text>
                ) : null}
              </Inline>
            </Stack>
          </SectionMessage>
        ) : null}

        {/* Kept outside the hint: after a rebalance the hint usually disappears. */}
        {moved ? <RebalanceResult result={moved} /> : null}

        <NextDue items={team.sample} />
      </Stack>

      <ModalTransition>
        {planOpen ? (
          <RebalanceModal
            team={team}
            onClose={() => setPlanOpen(false)}
            onApplied={(result) => {
              setPlanOpen(false);
              setMoved(result);
              onRebalanced(); // fresh numbers for every card
            }}
          />
        ) : null}
      </ModalTransition>
    </Card>
  );
};

const WorkloadTab = ({ active, version, onOpenSetup }) => {
  const pulse = useTabData('getPulse', active, version);
  const teams = arr(pulse.data && pulse.data.teams);
  const updated = pulse.data && pulse.data.generatedAt;

  let body;
  if (pulse.loading && !pulse.data) {
    body = <Loading label="Counting open work for each team…" />;
  } else if (pulse.error) {
    body = <ErrorPanel title="Couldn't load workload" message={pulse.error} onRetry={pulse.reload} />;
  } else if (!teams.length) {
    body = (
      <EmptyState
        header="No teams to show yet"
        description="Workload shows open, overdue and unassigned work for every team you're in. Open the Setup tab and click Sync teams to load your teams from Atlassian Teams."
        primaryAction={
          <Button appearance="primary" onClick={onOpenSetup}>
            Open Setup
          </Button>
        }
      />
    );
  } else {
    body = (
      <Stack space="space.300">
        {teams.length > 1 ? <TeamsOverview teams={teams} /> : null}
        {teams.map((team, i) => (
          <TeamCard key={team.id || `team-${i}`} team={team} onRebalanced={() => pulse.reload()} />
        ))}
      </Stack>
    );
  }

  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center" shouldWrap>
        <Stack space="space.050">
          <Heading size="medium">Workload</Heading>
          <Text color="color.text.subtle">Workload for your teams, from Jira + Teamwork Graph</Text>
        </Stack>
        <Inline space="space.150" alignBlock="center">
          {updated ? (
            <Text size="small" color="color.text.subtlest">
              {`Updated ${formatTime(updated)}`}
            </Text>
          ) : null}
          <LoadingButton isLoading={pulse.loading} onClick={pulse.reload}>
            Refresh
          </LoadingButton>
        </Inline>
      </Inline>
      {body}
    </Stack>
  );
};

// ---------------------------------------------------------------- My teams' work tab

const MyWorkTab = ({ active, version, onOpenSetup }) => {
  const work = useTabData('getMyTeamsWork', active, version);
  const issues = arr(work.data && work.data.issues);
  const jql = (work.data && work.data.jql) || MY_TEAMS_JQL;

  const head = {
    cells: [
      { key: 'key', content: 'Key', isSortable: true },
      { key: 'summary', content: 'Summary' },
      { key: 'status', content: 'Status', isSortable: true },
      { key: 'assignee', content: 'Assignee', isSortable: true },
      { key: 'due', content: 'Due date', isSortable: true },
    ],
  };
  const rows = issues.map((issue, i) => ({
    key: issue.key || `issue-${i}`,
    cells: [
      {
        key: issue.key || '',
        content: (
          <Text>
            <Link href={`/browse/${issue.key}`}>{issue.key}</Link>
          </Text>
        ),
      },
      { key: issue.summary || '', content: <Text>{issue.summary || 'Untitled work item'}</Text> },
      { key: issue.status || '', content: <Lozenge appearance={statusAppearance(issue.status)}>{issue.status || 'Unknown'}</Lozenge> },
      {
        key: issue.assignee || '~',
        content: issue.assignee ? <Text>{issue.assignee}</Text> : <Text color="color.text.subtlest">Unassigned</Text>,
      },
      // Missing due dates sort last.
      { key: issue.duedate || '9999-12-31', content: <DueDate day={issue.duedate} /> },
    ],
  }));
  const overdueCount = issues.filter((i) => isOverdue(i.duedate)).length;

  let body;
  if (work.loading && !work.data) {
    body = <Loading label="Finding open work for your teams…" />;
  } else if (work.error) {
    body = <ErrorPanel title="Couldn't load your teams' work" message={work.error} onRetry={work.reload} />;
  } else if (!issues.length) {
    body = (
      <EmptyState
        header="Nothing open for your teams"
        description="Work items show up here when Jira's Team field, or the Also involves picker on a work item, names a team you belong to. New here? Load sample work items on the Setup tab."
        primaryAction={
          <Button appearance="primary" onClick={onOpenSetup}>
            Open Setup
          </Button>
        }
      />
    );
  } else {
    body = (
      <DynamicTable
        head={head}
        rows={rows}
        rowsPerPage={20}
        defaultSortKey="due"
        defaultSortOrder="ASC"
        label="Open work items for my teams"
      />
    );
  }

  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center" shouldWrap>
        <Stack space="space.050">
          <Inline space="space.100" alignBlock="center">
            <Heading size="medium">My teams' work</Heading>
            {work.data ? <Text color="color.text.subtle">{`(${issues.length})`}</Text> : null}
            {overdueCount > 0 ? <Lozenge appearance="removed">{`${overdueCount} overdue`}</Lozenge> : null}
          </Inline>
          <Text color="color.text.subtle">
            Open work for every team you're in — whether the team is in Jira's Team field or added under Also involves.
          </Text>
        </Stack>
        <LoadingButton isLoading={work.loading} onClick={work.reload}>
          Refresh
        </LoadingButton>
      </Inline>
      <Card>
        <Stack space="space.100">
          <Text>
            Search used: <Code>{withoutOrderBy(jql)}</Code>
          </Text>
          <Text>
            <Link href={jqlUrl(jql)}>Open this search in Jira</Link> — save it as a filter to use it on boards and dashboards.
          </Text>
        </Stack>
      </Card>
      {body}
    </Stack>
  );
};

// ---------------------------------------------------------------- Setup tab

/** Numbered section on the Setup tab. */
const SetupSection = ({ title, description, children }) => (
  <Card>
    <Stack space="space.200">
      <Stack space="space.050">
        <Heading size="small">{title}</Heading>
        {description ? <Text color="color.text.subtle">{description}</Text> : null}
      </Stack>
      {children}
    </Stack>
  </Card>
);

/** "Teams found" table under Sync teams: every cached team, the user's own teams first. */
const TeamsFoundTable = ({ list }) => {
  const teams = arr(list.data).filter((t) => t && t.id);
  if (list.loading && !list.data) return <Loading label="Loading teams…" />;
  if (list.error) return <ErrorPanel title="Couldn't list teams" message={list.error} onRetry={list.reload} />;
  if (!teams.length) {
    return <Text color="color.text.subtle">No teams found yet. Click Sync teams now to look them up.</Text>;
  }
  const head = {
    cells: [
      { key: 'team', content: 'Team', isSortable: true },
      { key: 'members', content: 'Members', isSortable: true },
      { key: 'refreshed', content: 'Last refreshed', isSortable: true },
    ],
  };
  const rows = teams.map((t) => {
    const count = typeof t.memberCount === 'number' ? t.memberCount : null;
    return {
      key: `found-${t.id}`,
      cells: [
        {
          // Keeps "your teams first" as the default order while staying sortable by name.
          key: `${t.isMine ? 0 : 1}-${String(t.name || '').toLowerCase()}`,
          content: (
            <Inline space="space.100" alignBlock="center">
              <Text>{t.name || 'Unnamed team'}</Text>
              {t.isMine ? <Lozenge appearance="inprogress">Your team</Lozenge> : null}
            </Inline>
          ),
        },
        {
          key: count === null ? -1 : count,
          content: count === null ? <Text color="color.text.subtlest">not loaded</Text> : <Text>{String(count)}</Text>,
        },
        {
          key: t.refreshedAt || '',
          content: t.refreshedAt ? <Text>{formatDateTime(t.refreshedAt)}</Text> : <Text color="color.text.subtlest">Never</Text>,
        },
      ],
    };
  });
  return (
    <Stack space="space.100">
      <Text weight="semibold">{`Teams found (${teams.length})`}</Text>
      <DynamicTable head={head} rows={rows} rowsPerPage={10} label="Teams found" />
    </Stack>
  );
};

/** 1. Sync teams */
const SyncSection = ({ active, sync, onSynced }) => {
  // Bumped after each sync so the "Teams found" table reloads.
  const [teamsVersion, setTeamsVersion] = useState(0);
  const teamsList = useTabData('listTeams', active, teamsVersion);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const current = result || sync || {};
  const changed = arr(current.changedTeams).length;
  const failed = arr(current.failedTeams).length;

  const runSync = async () => {
    setBusy(true);
    setError(null);
    const res = await callResolver('syncTeams', { force: true });
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setResult(res.data || {});
    setTeamsVersion((v) => v + 1);
    onSynced(res.data || {});
  };

  return (
    <SetupSection
      title="1. Sync teams"
      description="Teams, Finally reads who is in each team from Teamwork Graph (as you, so it only sees what you can see) and re-indexes work items when membership changes. It also refreshes automatically, at most every 10 minutes, when someone opens this page."
    >
      <Inline space="space.400" shouldWrap>
        <Fact label="Last sync">
          {current.lastSync ? `${formatDateTime(current.lastSync)} (${timeAgo(current.lastSync)})` : 'Never'}
        </Fact>
        {typeof current.teams === 'number' ? <Fact label="Teams cached">{current.teams}</Fact> : null}
        {typeof current.myTeams === 'number' ? <Fact label="Teams you're in">{current.myTeams}</Fact> : null}
        {Array.isArray(current.changedTeams) ? <Fact label="Teams with member changes">{changed}</Fact> : null}
      </Inline>
      <Inline space="space.200" alignBlock="center" shouldWrap>
        <LoadingButton appearance="primary" isLoading={busy} onClick={runSync}>
          Sync teams now
        </LoadingButton>
        {result ? (
          <ValidMessage>
            {`Synced ${plural(Number(result.teams) || 0, 'team')}${typeof result.reindexed === 'number' ? ` and re-indexed ${plural(result.reindexed, 'work item')}` : ''}.`}
          </ValidMessage>
        ) : null}
      </Inline>
      {current.skipped && !result ? (
        <HelperMessage>Synced recently, so this visit used the cached team list. Click Sync teams now for fresh numbers.</HelperMessage>
      ) : null}
      {error ? <ErrorPanel title="Sync failed" message={error} onRetry={runSync} /> : null}
      {!error && current.error ? (
        <SectionMessage appearance="warning" title="Couldn't read teams from Teamwork Graph">
          <Text>{`${current.error} Make sure an organization admin installed the app and approved access to Atlassian Teams.`}</Text>
        </SectionMessage>
      ) : null}
      {failed > 0 ? (
        <SectionMessage appearance="warning" title={`Couldn't read members of ${plural(failed, 'team')}`}>
          <Text>Those teams keep their previous member list. Try again later, or check that access to Atlassian Teams was approved at install.</Text>
        </SectionMessage>
      ) : null}
      <TeamsFoundTable list={teamsList} />
    </SetupSection>
  );
};

/** Expected results after loading sample data, so anyone can verify the app in Jira. */
const SampleChecks = ({ sample, fresh }) => {
  const expected = (sample && sample.expected) || {};
  const keys = arr(sample && sample.created)
    .map((c) => (typeof c === 'string' ? c : c && c.key))
    .filter(Boolean);
  // Reuse the sample label from the expected JQL so per-team checks only count sample items.
  const labelClause = (String(expected.jql || '').match(/\s+AND labels = \S+/i) || [''])[0];
  const perTeam = arr(expected.perTeam);
  const projectKey = sample && sample.projectKey;
  const title = fresh ? `Created ${plural(keys.length, 'sample work item')}` : 'Sample data is loaded';
  const intro = fresh
    ? `They're in ${projectKey || 'the chosen project'} and labelled so they can be removed later.`
    : `${plural(keys.length, 'work item')} in ${projectKey || 'a project'}${sample && sample.at ? `, loaded ${formatDateTime(sample.at)}` : ''}.`;

  return (
    <SectionMessage appearance="success" title={title}>
      <Stack space="space.150">
        <Text>
          {intro}{' '}
          {keys.length ? <Link href={jqlUrl(`key in (${keys.join(', ')}) ORDER BY key ASC`)}>View them in Jira</Link> : null}
        </Text>
        <Text weight="semibold">Run these searches in Jira — the numbers should match exactly:</Text>
        <List type="unordered">
          {expected.jql ? (
            <ListItem>
              <Text>
                <Code>{expected.jql}</Code>
                {` → you should see exactly ${Number(expected.myTeamsCount) || 0} · `}
                <Link href={jqlUrl(expected.jql)}>Run</Link>
              </Text>
            </ListItem>
          ) : null}
          {expected.multiTeamJql ? (
            <ListItem>
              <Text>
                <Code>{expected.multiTeamJql}</Code>
                {` → ${plural(Number(expected.multiTeamCount) || 0, 'work item')} shared by two teams · `}
                <Link href={jqlUrl(expected.multiTeamJql)}>Run</Link>
              </Text>
            </ListItem>
          ) : null}
          {perTeam.map((t) => {
            const q = `teamName = ${jqlString(t.name)}${labelClause}`;
            return (
              <ListItem key={`team-${t.name}`}>
                <Text>
                  <Code>{q}</Code>
                  {` → ${plural(Number(t.items) || 0, 'work item')} · `}
                  <Link href={jqlUrl(q)}>Run</Link>
                </Text>
              </ListItem>
            );
          })}
          {expected.busiest ? (
            <ListItem>
              <Text>{`The Workload tab should show ${expected.busiest} as the busiest person.`}</Text>
            </ListItem>
          ) : null}
        </List>
      </Stack>
    </SectionMessage>
  );
};

/** 2. Sample data (admins only) */
const SampleSection = ({ active, isAdmin, lastSample, onChanged }) => {
  const projects = useTabData('listProjects', active, 0);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fresh, setFresh] = useState(null); // result of loadSample in this visit
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removed, setRemoved] = useState(null);
  const [lastAction, setLastAction] = useState(null); // 'load' | 'remove', so Retry repeats the right thing

  const options = arr(projects.data).map((p) => ({ label: `${p.name} (${p.key})`, value: p.key }));

  const load = async () => {
    if (!project) return;
    setLastAction('load');
    setLoading(true);
    setError(null);
    setRemoved(null);
    const res = await callResolver('loadSample', { projectKey: project.value });
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    const data = res.data || {};
    setFresh({ ...data, projectKey: project.value });
    onChanged({
      projectKey: project.value,
      created: arr(data.created).map((c) => c && c.key).filter(Boolean),
      expected: data.expected || {},
      at: new Date().toISOString(),
    });
  };

  const remove = async () => {
    setLastAction('remove');
    setRemoving(true);
    setError(null);
    const res = await callResolver('removeSample');
    setRemoving(false);
    setConfirmOpen(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setFresh(null);
    setRemoved(Number(res.data && res.data.removed) || 0);
    onChanged(null);
  };

  const shown = fresh || lastSample;
  const warnings = arr(fresh && fresh.warnings);

  return (
    <SetupSection
      title="2. Sample data (admins)"
      description="Creates 15 work items in a project you choose, spread across up to three of your site's real teams, with uneven workload, overdue and unassigned items, and some work shared by two teams. Every search below then has a known answer."
    >
      {!isAdmin ? (
        <SectionMessage appearance="information">
          <Text>Only Jira admins can load or remove sample data. Ask an admin, or try the searches below on your own work items.</Text>
        </SectionMessage>
      ) : null}
      <Stack space="space.050">
        <Label labelFor="sample-project">Project</Label>
        <Select
          inputId="sample-project"
          options={options}
          value={project}
          onChange={(option) => setProject(option || null)}
          placeholder={projects.loading ? 'Loading projects…' : 'Choose a project'}
          isLoading={projects.loading}
          isDisabled={!isAdmin || loading}
          isClearable
        />
        {projects.error ? <HelperMessage>{`Couldn't list projects: ${projects.error}`}</HelperMessage> : null}
        {!projects.loading && !projects.error && projects.data && !options.length ? (
          <HelperMessage>No projects where you can create work items.</HelperMessage>
        ) : null}
      </Stack>
      <Inline space="space.150" alignBlock="center" shouldWrap>
        <LoadingButton appearance="primary" isLoading={loading} isDisabled={!isAdmin || !project} onClick={load}>
          Load sample work items
        </LoadingButton>
        <Button appearance="subtle" isDisabled={!isAdmin || loading || removing} onClick={() => setConfirmOpen(true)}>
          Remove sample work items
        </Button>
      </Inline>
      {loading ? <HelperMessage>Creating and indexing work items. This takes about 15 seconds…</HelperMessage> : null}
      {removed !== null ? <ValidMessage>{`Removed ${plural(removed, 'sample work item')}.`}</ValidMessage> : null}
      {error ? <ErrorPanel title="That didn't work" message={error} onRetry={lastAction === 'remove' ? remove : project ? load : undefined} /> : null}
      {shown && !loading ? <SampleChecks sample={shown} fresh={Boolean(fresh)} /> : null}
      {warnings.length ? (
        <SectionMessage appearance="warning" title="Heads up">
          <List type="unordered">
            {warnings.map((w, i) => (
              <ListItem key={`warning-${i}`}>
                <Text>{String(w)}</Text>
              </ListItem>
            ))}
          </List>
        </SectionMessage>
      ) : null}

      {/* Confirmation before deleting anything */}
      <ModalTransition>
        {confirmOpen ? (
          <Modal onClose={() => !removing && setConfirmOpen(false)}>
            <ModalHeader>
              <ModalTitle appearance="danger">Remove sample work items?</ModalTitle>
            </ModalHeader>
            <ModalBody>
              <Text>
                This permanently deletes the work items Teams, Finally created as sample data. Only items with the sample label are touched. This can't be undone.
              </Text>
            </ModalBody>
            <ModalFooter>
              <Button appearance="subtle" isDisabled={removing} onClick={() => setConfirmOpen(false)}>
                Cancel
              </Button>
              <LoadingButton appearance="danger" isLoading={removing} onClick={remove}>
                Remove
              </LoadingButton>
            </ModalFooter>
          </Modal>
        ) : null}
      </ModalTransition>
    </SetupSection>
  );
};

/** 3. Notifications */
const NotifySection = ({ isAdmin, initial }) => {
  const [notify, setNotify] = useState(initial !== false);
  const [status, setStatus] = useState(null); // null | 'saving' | 'saved' | { error }

  const toggle = async () => {
    const next = !notify;
    setNotify(next); // optimistic: flip now, undo if saving fails
    setStatus('saving');
    const res = await callResolver('saveSettings', { notify: next });
    if (res.error) {
      setNotify(!next);
      setStatus({ error: res.error });
      return;
    }
    setNotify(res.data && typeof res.data.notify === 'boolean' ? res.data.notify : next);
    setStatus('saved');
  };

  return (
    <SetupSection
      title="3. Notifications"
      description="Jira can't notify a whole team. With this on, everyone in a team gets an email when that team is added to a work item (as the Team or under Also involves)."
    >
      <Inline space="space.100" alignBlock="center">
        <Toggle id="notify-toggle" isChecked={notify} isDisabled={!isAdmin || status === 'saving'} onChange={toggle} />
        <Label labelFor="notify-toggle">Email team members when their team is added to a work item</Label>
      </Inline>
      {!isAdmin ? <HelperMessage>Only Jira admins can change this setting.</HelperMessage> : null}
      {status === 'saving' ? <HelperMessage>Saving…</HelperMessage> : null}
      {status === 'saved' ? <ValidMessage>{notify ? 'Team emails are on.' : 'Team emails are off.'}</ValidMessage> : null}
      {status && status.error ? <ErrorPanel title="Couldn't save the setting" message={status.error} onRetry={toggle} /> : null}
    </SetupSection>
  );
};

/** 4. Search cheatsheet */
const CHEATSHEET = [
  { jql: 'teamMember = currentUser()', what: "Work for every team you're in, as the Team or under Also involves.", runnable: true },
  { jql: 'teamName = "Legal"', what: 'Work that involves a team, by its name.', runnable: true },
  { jql: 'teamCount > 1', what: 'Work shared by two or more teams.', runnable: true },
  { jql: 'teamId = "<team id>"', what: "Work for one exact team, using the ID from Jira's Team field.", runnable: false },
  { jql: 'ORDER BY teamSort ASC', what: 'Add to any search to sort work items by team name.', runnable: false },
];

const CheatsheetSection = () => {
  const head = {
    cells: [
      { key: 'jql', content: 'Search' },
      { key: 'what', content: 'What it finds' },
      { key: 'run', content: '' },
    ],
  };
  const rows = CHEATSHEET.map((row) => ({
    key: row.jql,
    cells: [
      {
        key: 'jql',
        content: (
          <Text>
            <Code>{row.jql}</Code>
          </Text>
        ),
      },
      { key: 'what', content: <Text>{row.what}</Text> },
      {
        key: 'run',
        content: row.runnable ? (
          <Text>
            <Link href={jqlUrl(row.jql)}>Try it</Link>
          </Text>
        ) : null,
      },
    ],
  }));
  return (
    <SetupSection
      title="4. Search cheatsheet"
      description="These work anywhere Jira takes JQL: the search page, filters, boards and dashboards. Combine them freely, for example project = OPS AND teamCount > 1."
    >
      <DynamicTable head={head} rows={rows} label="Team search cheatsheet" />
    </SetupSection>
  );
};

/** Status: what the background jobs have been doing. */
const StatusSection = ({ boot }) => {
  const sweep = boot.lastSweep;
  return (
    <SetupSection title="Status" description="Work items are re-indexed every 5 minutes in the background, and straight away when their Team changes.">
      <Inline space="space.400" shouldWrap>
        <Fact label="Signed in as">{boot.accountId ? <User accountId={boot.accountId} /> : <Text>Unknown</Text>}</Fact>
        <Fact label="Role">
          <Inline>
            <Lozenge appearance={boot.isAdmin ? 'success' : 'default'}>{boot.isAdmin ? 'Jira admin' : 'Member'}</Lozenge>
          </Inline>
        </Fact>
        <Fact label="Jira Team field">
          {boot.teamFieldId ? (
            <Text>
              <Code>{boot.teamFieldId}</Code>
            </Text>
          ) : (
            <Text color="color.text.warning">Not found on this site</Text>
          )}
        </Fact>
        <Fact label="Last background sweep">
          {sweep && sweep.at ? `${formatDateTime(sweep.at)} (${timeAgo(sweep.at)})` : 'Not run yet'}
        </Fact>
      </Inline>
      {sweep && sweep.at ? (
        <Text color="color.text.subtle">
          {`Last sweep indexed ${plural(Number(sweep.membershipReindexed) || 0, 'work item')} after team changes, back-filled ${Number(sweep.backfilled) || 0} and caught up on ${Number(sweep.caughtUp) || 0} recent updates.`}
        </Text>
      ) : null}
    </SetupSection>
  );
};

const SetupTab = ({ active, boot, onBootChange, onDataChanged }) => (
  <Stack space="space.300">
    <Stack space="space.050">
      <Heading size="medium">Setup</Heading>
      <Text color="color.text.subtle">Get your teams in, try it with sample data and learn the new searches.</Text>
    </Stack>
    <SyncSection
      active={active}
      sync={boot.sync}
      onSynced={(sync) => {
        onBootChange({ sync });
        onDataChanged();
      }}
    />
    <SampleSection
      active={active}
      isAdmin={Boolean(boot.isAdmin)}
      lastSample={boot.sample}
      onChanged={(sample) => {
        onBootChange({ sample });
        onDataChanged();
      }}
    />
    <NotifySection isAdmin={Boolean(boot.isAdmin)} initial={boot.settings && boot.settings.notify} />
    <CheatsheetSection />
    <StatusSection boot={boot} />
  </Stack>
);

// ---------------------------------------------------------------- page

const App = () => {
  const [boot, setBoot] = useState({ loading: true, data: null, error: null });
  const [tab, setTab] = useState(0);
  // Bumped after a sync or sample change so the other tabs reload their data.
  const [version, setVersion] = useState(0);
  const started = useRef(false);

  // Background team refresh state: null | 'running' | 'done'.
  const [bgSync, setBgSync] = useState(null);

  // bootstrap() returns instantly from the cache (it only waits for a sync on the very first visit).
  // If the cached team list is older than 10 minutes, we refresh it in the background afterwards.
  const loadBoot = useCallback(async () => {
    setBoot({ loading: true, data: null, error: null });
    const res = await callResolver('bootstrap');
    const data = res.error ? null : res.data || {};
    setBoot({ loading: false, data, error: res.error || null });
    if (data && data.syncDue) {
      setBgSync('running');
      const refreshed = await callResolver('refreshTeamsIfDue');
      if (!refreshed.error && refreshed.data && !refreshed.data.skipped) {
        setBoot((b) => ({ ...b, data: { ...(b.data || {}), sync: refreshed.data } }));
        if ((refreshed.data.changedTeams || []).length) setVersion((v) => v + 1);
      }
      setBgSync('done');
    }
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    loadBoot();
  }, [loadBoot]);

  const data = boot.data || {};
  const syncError = data.sync && data.sync.error;

  return (
    <Stack space="space.300">
      {/* Jira already shows the page title from the manifest, so we only add the tagline here. */}
      <Text color="color.text.subtle">Search, notify and balance Jira work by team: the parts Jira's Team field leaves out.</Text>

      {boot.loading ? <Loading label="Loading your teams… (the first visit reads them from Atlassian Teams and takes about 15 seconds)" /> : null}
      {bgSync === 'running' ? (
        <Inline space="space.100" alignBlock="center">
          <Spinner size="small" label="Refreshing teams" />
          <Text color="color.text.subtlest">Refreshing team membership in the background…</Text>
        </Inline>
      ) : null}
      {boot.error ? <ErrorPanel title="Couldn't start Teams, Finally" message={boot.error} onRetry={loadBoot} /> : null}

      {boot.data ? (
        <Stack space="space.200">
          {syncError ? (
            <SectionMessage appearance="warning" title="Team membership couldn't be refreshed">
              <Text>{`${syncError} Numbers below may be out of date. Make sure an organization admin installed the app and approved access to Atlassian Teams.`}</Text>
            </SectionMessage>
          ) : null}
          <Tabs id="teams-finally-tabs" selected={tab} onChange={(index) => setTab(index)}>
            <TabList>
              <Tab>Workload</Tab>
              <Tab>My teams' work</Tab>
              <Tab>Setup</Tab>
            </TabList>
            <TabPanel>
              <Box xcss={tabBodyStyle}>
                <WorkloadTab active={tab === 0} version={version} onOpenSetup={() => setTab(2)} />
              </Box>
            </TabPanel>
            <TabPanel>
              <Box xcss={tabBodyStyle}>
                <MyWorkTab active={tab === 1} version={version} onOpenSetup={() => setTab(2)} />
              </Box>
            </TabPanel>
            <TabPanel>
              <Box xcss={tabBodyStyle}>
                <SetupTab
                  active={tab === 2}
                  boot={data}
                  onBootChange={(patch) => setBoot((b) => ({ ...b, data: { ...(b.data || {}), ...patch } }))}
                  onDataChanged={() => setVersion((v) => v + 1)}
                />
              </Box>
            </TabPanel>
          </Tabs>
        </Stack>
      ) : null}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
