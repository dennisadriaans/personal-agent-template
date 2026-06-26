<script setup lang="ts">
import { useThreadList } from "~/composables/chat/useThreads";

type RunStatus = "Completed" | "Awaiting approval" | "Failed" | "Running";
type StageState = "success" | "warning" | "failed" | "pending" | "active";

interface ToolCall {
  name: string;
  input: string;
  output?: string;
  duration?: string;
}

interface StepDetail {
  id: string;
  label: string;
  state: StageState;
  duration?: string;
  model?: string;
  tokens?: number;
  toolCalls?: ToolCall[];
  output?: string;
  codeBlocks?: { lang: string; code: string }[];
}

interface AgentRun {
  id: number;
  title: string;
  trigger: string;
  agent: string;
  model: string;
  status: RunStatus;
  stages: StageState[];
  started: string;
  date: string;
  duration: string;
  steps: StepDetail[];
}

const route = useRoute();
const { threads } = useThreadList();

const selectedStepId = ref<string | null>(null);
const expandedTools = ref<Set<string>>(new Set());

const breadcrumbItems = [
  { label: "V" },
  { label: "Operations" },
  { label: "Agents" },
  { label: "Multi-agent runs", to: "/agents/runs" },
  { label: "Run detail" },
];

const detailTabs = [
  { label: "Steps", value: "Steps", icon: "i-lucide-list-ordered" },
  { label: "Inputs / Outputs", value: "Inputs / Outputs", icon: "i-lucide-arrow-left-right" },
  { label: "Logs", value: "Logs", icon: "i-lucide-scroll-text" },
];
const activeDetailTab = ref("Steps");

function makeSteps(runId: number): StepDetail[] {
  const stageLabels = ["Triage & classify", "Gather context", "Draft response", "QA review", "Send & log"];
  const statesMap: Record<number, StageState[]> = {
    1527: ["success", "success", "success", "success", "active"],
    1526: ["success", "success", "success", "warning", "pending"],
    1523: ["success", "success", "success", "failed", "pending"],
  };
  const states: StageState[] = statesMap[runId] ?? ["success", "success", "success", "success", "success"];

  return stageLabels.map((label, i) => ({
    id: `step-${runId}-${i + 1}`,
    label,
    state: states[i] ?? "pending",
    duration: states[i] !== "pending" ? `${[12, 24, 38, 18, 9][i]}s` : undefined,
    model: "claude-sonnet-4-6",
    tokens: states[i] !== "pending" ? [840, 1240, 2100, 680, 320][i] : undefined,
    toolCalls: i === 1
      ? [
          {
            name: "search_knowledge_base",
            input: JSON.stringify({ query: label, limit: 5 }, null, 2),
            output: JSON.stringify({ results: [{ id: "KB-441", title: "Billing FAQ", score: 0.94 }] }, null, 2),
            duration: "340ms",
          },
          {
            name: "get_account_details",
            input: JSON.stringify({ account_id: "ACC-8821" }, null, 2),
            output: JSON.stringify({ plan: "Pro", status: "active", balance: -42.0 }, null, 2),
            duration: "210ms",
          },
        ]
      : i === 2
        ? [
            {
              name: "generate_draft",
              input: JSON.stringify({ template: "billing_resolution", tone: "empathetic" }, null, 2),
              duration: "1.8s",
            },
          ]
        : undefined,
    output: (states[i] === "success" || states[i] === "active")
      ? i === 2
        ? "Draft email generated and stored for QA review."
        : i === 4
          ? "Response sent via email. Ticket #T-9931 closed."
          : "Step completed successfully."
      : states[i] === "failed"
        ? "Tool call timed out after 30s. Retry limit exceeded."
        : states[i] === "warning"
          ? "Awaiting human approval before proceeding."
          : undefined,
    codeBlocks: i === 2 && (states[i] === "success" || states[i] === "active")
      ? [
          {
            lang: "markdown",
            code: `Hi Jane,

Thank you for reaching out about your billing inquiry.

I've reviewed your account (ACC-8821) and can confirm that a credit of $42.00 has been applied. You'll see this reflected on your next statement within 2–3 business days.

If you have any further questions, please don't hesitate to reply.

Best regards,
Support Team`,
          },
        ]
      : undefined,
  }));
}

const fallbackRuns: AgentRun[] = [
  { id: 1527, title: "Resolve billing inquiry", trigger: "Jane Doe", agent: "Internal Support Agent", model: "claude-sonnet-4-6", status: "Completed", stages: ["success", "success", "success", "success", "active"], started: "Today at 10:24 AM", date: "May 27, 2025", duration: "3m 42s", steps: makeSteps(1527) },
  { id: 1526, title: "Refund request", trigger: "Alex Smith", agent: "Internal Support Agent", model: "claude-sonnet-4-6", status: "Awaiting approval", stages: ["success", "success", "success", "warning", "pending"], started: "Today at 9:41 AM", date: "May 27, 2025", duration: "2m 18s", steps: makeSteps(1526) },
  { id: 1525, title: "Access issue", trigger: "Maria Garcia", agent: "Internal Support Agent", model: "claude-sonnet-4-6", status: "Completed", stages: ["success", "success", "success", "success", "success"], started: "Today at 8:15 AM", date: "May 27, 2025", duration: "1m 53s", steps: makeSteps(1525) },
  { id: 1524, title: "Policy clarification", trigger: "John Lee", agent: "Internal Support Agent", model: "claude-sonnet-4-6", status: "Completed", stages: ["success", "success", "success", "success", "active"], started: "Yesterday at 4:32 PM", date: "May 26, 2025", duration: "2m 07s", steps: makeSteps(1524) },
  { id: 1523, title: "Data export request", trigger: "Priya Patel", agent: "Internal Support Agent", model: "claude-sonnet-4-6", status: "Failed", stages: ["success", "success", "success", "failed", "pending"], started: "Yesterday at 3:11 PM", date: "May 26, 2025", duration: "1m 21s", steps: makeSteps(1523) },
  { id: 1522, title: "Account locked", trigger: "Chris Nguyen", agent: "Internal Support Agent", model: "claude-sonnet-4-6", status: "Completed", stages: ["success", "success", "success", "success", "success"], started: "Yesterday at 1:05 PM", date: "May 26, 2025", duration: "1m 46s", steps: makeSteps(1522) },
  { id: 1521, title: "Subscription change", trigger: "Taylor Wilson", agent: "Internal Support Agent", model: "claude-sonnet-4-6", status: "Awaiting approval", stages: ["success", "warning", "pending", "pending", "pending"], started: "Yesterday at 10:18 AM", date: "May 26, 2025", duration: "3m 08s", steps: makeSteps(1521) },
];

const statusMeta: Record<RunStatus, { color: "success" | "warning" | "error" | "info"; icon: string }> = {
  Completed: { color: "success", icon: "i-lucide-check-circle" },
  "Awaiting approval": { color: "warning", icon: "i-lucide-clock" },
  Failed: { color: "error", icon: "i-lucide-x-circle" },
  Running: { color: "info", icon: "i-lucide-loader" },
};

const stageMeta: Record<StageState, { bg: string; ring: string; text: string }> = {
  success: { bg: "bg-success/15", ring: "ring-success/40", text: "text-success" },
  warning: { bg: "bg-warning/15", ring: "ring-warning/40", text: "text-warning" },
  failed: { bg: "bg-error/15", ring: "ring-error/40", text: "text-error" },
  pending: { bg: "bg-muted", ring: "ring-accented/30", text: "text-muted" },
  active: { bg: "bg-info/10", ring: "ring-info/40", text: "text-info" },
};

const stageIcon: Record<StageState, string> = {
  success: "i-lucide-check",
  warning: "i-lucide-clock",
  failed: "i-lucide-x",
  pending: "",
  active: "i-lucide-loader",
};

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(timestamp));
}

function formatStarted(timestamp: number) {
  const date = new Date(timestamp);
  const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return `Today at ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday at ${time}`;
  return time;
}

function durationForIndex(index: number) {
  const mins = [3, 2, 1, 2, 1, 1, 3][index % 7] ?? 2;
  const secs = [42, 18, 53, 7, 21, 46, 8][index % 7] ?? 14;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

function stagesFromSubagents(names: string[]): StageState[] {
  return ["strategy", "copywriter", "media", "qa", "community"].map(n => names.includes(n) ? "success" : "pending");
}

const threadRuns = computed<AgentRun[]>(() =>
  threads.value
    .filter(t => t.hasSubagentFlow)
    .map((t, i) => ({
      id: 2000 - i,
      title: t.title,
      trigger: "You",
      agent: "Social Campaign Agent",
      model: "configured model",
      status: "Completed" as RunStatus,
      stages: stagesFromSubagents(t.subagentNames),
      started: formatStarted(t.updatedAt),
      date: formatDate(t.updatedAt),
      duration: durationForIndex(i),
      steps: makeSteps(2000 - i),
    })),
);

const runs = computed(() => threadRuns.value.length ? threadRuns.value : fallbackRuns);

const routeId = computed(() => Number(route.params.id));

const selectedRun = computed(() => runs.value.find(r => r.id === routeId.value) ?? null);

const stepperItems = computed(() =>
  selectedRun.value?.steps.map(step => ({
    value: step.id,
    title: step.label,
    icon: stageIcon[step.state] || "i-lucide-circle",
    _state: step.state,
  })) ?? [],
);

const selectedStep = computed(() =>
  selectedRun.value && selectedStepId.value
    ? selectedRun.value.steps.find(s => s.id === selectedStepId.value) ?? null
    : null,
);

watch(selectedRun, (run) => {
  if (run && !selectedStepId.value) {
    const first = run.steps.find(s => s.state !== "pending");
    selectedStepId.value = first?.id ?? run.steps[0]?.id ?? null;
  }
}, { immediate: true });

function selectStep(step: StepDetail) {
  selectedStepId.value = step.id;
}

function toggleTool(key: string) {
  if (expandedTools.value.has(key)) {
    expandedTools.value.delete(key);
  }
  else {
    expandedTools.value.add(key);
  }
  expandedTools.value = new Set(expandedTools.value);
}

function stageNodeClass(state: StageState) {
  const base = "flex size-[18px] shrink-0 items-center justify-center rounded-full ring-2 ring-inset";
  const variants: Record<StageState, string> = {
    success: "bg-success text-inverted ring-success",
    warning: "bg-warning text-inverted ring-warning",
    failed: "bg-error text-inverted ring-error",
    pending: "bg-default text-transparent ring-accented",
    active: "bg-default text-info ring-info",
  };
  return `${base} ${variants[state]}`;
}

function stageLineClass(prev: StageState) {
  if (prev === "failed") return "bg-error/30";
  if (prev === "warning") return "bg-warning/30";
  if (prev === "pending") return "bg-accented";
  return "bg-success/40";
}

function stepCheckClass(state: StageState) {
  const m = stageMeta[state];
  return `flex size-5 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${m.bg} ${m.ring} ${m.text}`;
}

</script>

<template>
  <UDashboardPanel
    id="agent-run-detail"
    class="min-h-0 bg-default"
    :ui="{ body: 'p-0 sm:p-0', root: 'bg-transparent' }"
  >
    <template #header>
      <div class="flex min-h-14 items-center justify-between gap-4 border-b border-default px-4 py-3 sm:px-6">
        <UBreadcrumb
          :items="breadcrumbItems"
          class="min-w-0"
          :ui="{ list: 'gap-2', item: 'text-sm font-medium text-muted', link: 'text-muted hover:text-highlighted' }"
        />
        <div class="flex shrink-0 items-center gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-list-checks"
            aria-label="Runs"
            to="/agents/runs"
          />
          <UAvatar
            text="JD"
            size="sm"
            class="bg-info/20 text-highlighted"
          />
        </div>
      </div>
    </template>

    <template #body>
      <div class="hero-glow flex min-h-full flex-col px-4 py-6 sm:px-6 lg:px-8">
        <template v-if="selectedRun">
          <!-- Run header -->
          <header class="flex flex-col gap-5 border-b border-default pb-0">
            <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div class="flex min-w-0 items-center gap-3">
                <UButton
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-arrow-left"
                  aria-label="Back to runs"
                  class="shrink-0"
                  to="/agents/runs"
                />
                <span class="font-mono text-muted">#{{ selectedRun.id }}</span>
                <h1 class="truncate text-3xl font-semibold text-highlighted">
                  {{ selectedRun.title }}
                </h1>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <UBadge
                  :color="statusMeta[selectedRun.status].color"
                  variant="soft"
                  size="lg"
                  class="rounded-full"
                  :icon="statusMeta[selectedRun.status].icon"
                  :label="selectedRun.status"
                />
                <UButton
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-ellipsis"
                  aria-label="More actions"
                />
              </div>
            </div>

            <!-- meta row -->
            <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-muted">
              <span class="flex items-center gap-2">
                <UIcon name="i-lucide-user" class="size-4" />{{ selectedRun.trigger }}
              </span>
              <span class="flex items-center gap-2">
                <UIcon name="i-lucide-sparkles" class="size-4" />{{ selectedRun.agent }}
              </span>
              <span class="flex items-center gap-2">
                <UIcon name="i-lucide-cpu" class="size-4" />{{ selectedRun.model }}
              </span>
              <span class="flex items-center gap-2">
                <UIcon name="i-lucide-clock" class="size-4" />{{ selectedRun.started }} · {{ selectedRun.duration }}
              </span>
            </div>

            <!-- pipeline strip -->
            <!-- <UStepper
              :items="stepperItems"
              :model-value="selectedStepId ?? undefined"
              color="neutral"
              size="xs"
              :linear="false"
              :ui="{
                trigger: 'bg-transparent ring-0 group-data-[state=completed]:bg-transparent group-data-[state=active]:bg-transparent',
                separator: 'bg-accented/60 group-data-[state=completed]:bg-success',
              }"
              class="my-6"
              @update:model-value="(val) => { const step = selectedRun?.steps.find(s => s.id === String(val)); if (step) selectStep(step); }"
            >
              <template #indicator="{ item }">
                <span :class="stageNodeClass((item as any)._state as StageState)">
                  <UIcon
                    v-if="stageIcon[(item as any)._state as StageState]"
                    :name="stageIcon[(item as any)._state as StageState]"
                    class="size-3"
                  />
                </span>
              </template>
            </UStepper> -->

            <!-- sub-tabs -->
            <div class="flex gap-8">
              <button
                v-for="tab in detailTabs"
                :key="tab.value"
                type="button"
                class="relative flex items-center gap-2 pb-4 text-sm font-medium transition-colors"
                :class="activeDetailTab === tab.value ? 'text-highlighted' : 'text-muted hover:text-default'"
                @click="activeDetailTab = tab.value"
              >
                <UIcon :name="tab.icon" class="size-4" />
                {{ tab.label }}
                <span
                  v-if="activeDetailTab === tab.value"
                  class="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-info"
                />
              </button>
            </div>
          </header>

          <!-- STEPS tab: left nav + right detail -->
          <section
            v-if="activeDetailTab === 'Steps'"
            class="grid flex-1 grid-cols-1 gap-6 py-6 lg:grid-cols-[18rem_1fr]"
          >
            <!-- step nav column -->
            <div class="overflow-hidden rounded-lg border border-default bg-default">
              <div
                v-for="(step, si) in selectedRun.steps"
                :key="step.id"
                class="group relative flex cursor-pointer items-stretch gap-3 border-b border-default px-4 py-3 transition-colors last:border-b-0 hover:bg-elevated/40"
                :class="[step.state === 'pending' ? 'opacity-50' : '', selectedStepId === step.id ? 'bg-elevated' : '']"
                @click="selectStep(step)"
              >
                <div class="flex flex-col items-center">
                  <div class="w-px flex-1" :class="si === 0 ? 'bg-transparent' : 'bg-accented'" />
                  <span :class="stepCheckClass(step.state)">
                    <UIcon v-if="stageIcon[step.state]" :name="stageIcon[step.state]" class="size-3" />
                  </span>
                  <div class="w-px flex-1" :class="si === selectedRun.steps.length - 1 ? 'bg-transparent' : 'bg-accented'" />
                </div>
                <div class="min-w-0 flex-1 py-0.5">
                  <p
                    class="truncate font-medium"
                    :class="selectedStepId === step.id ? 'text-highlighted' : 'text-default'"
                  >
                    {{ step.label }}
                  </p>
                  <p v-if="step.duration" class="font-mono text-muted">
                    {{ step.duration }}
                  </p>
                </div>
              </div>
            </div>

            <!-- step detail pane -->
            <div class="min-w-0">
              <template v-if="selectedStep">
                <!-- step header -->
                <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div class="flex items-center gap-3">
                    <span :class="stageNodeClass(selectedStep.state)">
                      <UIcon v-if="stageIcon[selectedStep.state]" :name="stageIcon[selectedStep.state]" class="size-3" />
                    </span>
                    <h2 class="text-xl font-semibold text-highlighted">
                      {{ selectedStep.label }}
                    </h2>
                  </div>
                  <div class="flex shrink-0 flex-wrap items-center gap-2">
                    <UBadge
                      v-if="selectedStep.model"
                      color="neutral"
                      variant="outline"
                      class="rounded-full"
                      icon="i-lucide-cpu"
                      :label="selectedStep.model"
                    />
                    <UBadge
                      v-if="selectedStep.duration"
                      color="neutral"
                      variant="soft"
                      class="rounded-full font-mono"
                      :label="selectedStep.duration"
                    />
                    <UBadge
                      v-if="selectedStep.tokens"
                      color="neutral"
                      variant="soft"
                      class="rounded-full"
                      :label="`${selectedStep.tokens.toLocaleString()} tok`"
                    />
                  </div>
                </div>

                <!-- tool calls -->
                <div v-if="selectedStep.toolCalls?.length" class="mb-6 flex flex-col gap-3">
                  <p class="text-sm font-semibold uppercase tracking-wide text-muted">
                    Tool calls
                  </p>
                  <UCard
                    v-for="(call, ci) in selectedStep.toolCalls"
                    :key="ci"
                    variant="outline"
                    :ui="{ body: 'p-0 sm:p-0' }"
                  >
                    <div
                      class="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-elevated/40"
                      @click="toggleTool(`${selectedStep.id}-${ci}`)"
                    >
                      <div class="flex min-w-0 items-center gap-2">
                        <UIcon name="i-lucide-wrench" class="size-4 shrink-0 text-info" />
                        <code class="truncate font-mono font-semibold text-highlighted">{{ call.name }}</code>
                      </div>
                      <div class="flex shrink-0 items-center gap-2">
                        <span v-if="call.duration" class="font-mono text-muted">{{ call.duration }}</span>
                        <UBadge
                          :color="call.output ? 'success' : 'info'"
                          variant="soft"
                          class="rounded-full"
                          :label="call.output ? 'returned' : 'called'"
                        />
                        <UIcon
                          :name="expandedTools.has(`${selectedStep.id}-${ci}`) ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                          class="size-4 text-muted"
                        />
                      </div>
                    </div>
                    <div v-if="expandedTools.has(`${selectedStep.id}-${ci}`)" class="border-t border-default">
                      <div class="px-4 py-3">
                        <p class="mb-2 font-semibold text-muted">
                          Input
                        </p>
                        <pre class="overflow-x-auto rounded-lg bg-muted px-3 py-2.5 font-mono leading-relaxed text-default ring-1 ring-inset ring-accented/40"><code>{{ call.input }}</code></pre>
                      </div>
                      <div v-if="call.output" class="border-t border-default px-4 py-3">
                        <p class="mb-2 font-semibold text-muted">
                          Output
                        </p>
                        <pre class="overflow-x-auto rounded-lg bg-muted px-3 py-2.5 font-mono leading-relaxed text-default ring-1 ring-inset ring-accented/40"><code>{{ call.output }}</code></pre>
                      </div>
                    </div>
                  </UCard>
                </div>

                <!-- generated content blocks -->
                <div v-if="selectedStep.codeBlocks?.length" class="mb-6 flex flex-col gap-3">
                  <p class="text-sm font-semibold uppercase tracking-wide text-muted">
                    Generated output
                  </p>
                  <UCard
                    v-for="(block, bi) in selectedStep.codeBlocks"
                    :key="bi"
                    variant="outline"
                    :ui="{ body: 'p-0 sm:p-0' }"
                  >
                    <div class="flex items-center justify-between border-b border-default bg-muted/40 px-4 py-2">
                      <span class="font-mono font-medium text-muted">{{ block.lang }}</span>
                      <UButton
                        color="neutral"
                        variant="ghost"
                        icon="i-lucide-copy"
                        aria-label="Copy"
                      />
                    </div>
                    <pre class="overflow-x-auto px-4 py-3 font-mono leading-relaxed text-default"><code>{{ block.code }}</code></pre>
                  </UCard>
                </div>

                <!-- result banner -->
                <div v-if="selectedStep.output" class="flex flex-col gap-2">
                  <p class="text-sm font-semibold uppercase tracking-wide text-muted">
                    Result
                  </p>
                  <UAlert
                    :color="selectedStep.state === 'failed' ? 'error' : selectedStep.state === 'warning' ? 'warning' : 'success'"
                    variant="soft"
                    :icon="selectedStep.state === 'failed' ? 'i-lucide-x-circle' : selectedStep.state === 'warning' ? 'i-lucide-alert-triangle' : 'i-lucide-check-circle'"
                    :description="selectedStep.output"
                  />
                </div>

                <div
                  v-if="selectedStep.state === 'pending' && !selectedStep.output"
                  class="flex flex-col items-center gap-2 py-12 text-muted"
                >
                  <UIcon name="i-lucide-clock" class="size-8 opacity-30" />
                  <p>Waiting to run</p>
                </div>
              </template>
              <div v-else class="flex flex-col items-center gap-2 py-16 text-muted">
                <UIcon name="i-lucide-mouse-pointer-click" class="size-8 opacity-30" />
                <p>Select a step</p>
              </div>
            </div>
          </section>

          <!-- INPUTS / OUTPUTS tab -->
          <section v-else-if="activeDetailTab === 'Inputs / Outputs'" class="py-6">
            <div class="flex max-w-3xl flex-col gap-6">
              <div>
                <p class="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
                  Run input
                </p>
                <pre class="overflow-x-auto rounded-lg border border-default bg-elevated px-4 py-3 font-mono text-default"><code>Triggered by {{ selectedRun.trigger }} — "{{ selectedRun.title }}"</code></pre>
              </div>
              <div>
                <p class="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
                  Final output
                </p>
                <pre class="overflow-x-auto rounded-lg border border-default bg-elevated px-4 py-3 font-mono text-default"><code>{{ selectedRun.status === 'Completed' ? 'Run completed successfully. All steps passed.' : selectedRun.status === 'Failed' ? 'Run failed at step: ' + (selectedRun.steps.find(s => s.state === "failed")?.label ?? "unknown") : 'Run is awaiting approval.' }}</code></pre>
              </div>
            </div>
          </section>

          <!-- LOGS tab -->
          <section v-else-if="activeDetailTab === 'Logs'" class="py-6">
            <pre class="overflow-x-auto rounded-lg border border-default bg-elevated px-4 py-3 font-mono leading-loose text-muted"><code v-for="(step, si) in selectedRun.steps.filter(s => s.state !== 'pending')" :key="si">[{{ step.duration ?? '—' }}] {{ step.label }} → {{ step.state.toUpperCase() }}{{ step.toolCalls?.length ? ` (${step.toolCalls.length} tool call${step.toolCalls.length > 1 ? 's' : ''})` : '' }}
</code></pre>
          </section>
        </template>

        <!-- Run not found -->
        <div v-else class="flex flex-1 flex-col items-center justify-center gap-3 py-20 text-muted">
          <UIcon name="i-lucide-search-x" class="size-10 opacity-20" />
          <p>Run #{{ routeId }} not found</p>
          <UButton
            color="neutral"
            variant="outline"
            label="Back to runs"
            to="/agents/runs"
          />
        </div>
      </div>
    </template>
  </UDashboardPanel>
</template>
