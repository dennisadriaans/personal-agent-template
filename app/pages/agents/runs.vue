<script setup lang="ts">
import { useThreadList } from "~/composables/chat/useThreads";

type RunStatus = "Completed" | "Awaiting approval" | "Failed";
type StageState = "success" | "warning" | "failed" | "pending" | "active";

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
}

const { threads } = useThreadList();

const searchQuery = ref("");
const statusFilter = ref("All statuses");
const agentFilter = ref("All agents");
const dateFilter = ref("Last 7 days");

const breadcrumbItems = [
  { label: "V" },
  { label: "Operations" },
  { label: "Agents" },
  { label: "Multi-agent runs" },
];

const tabs = [
  { label: "Runs" },
  { label: "Branches" },
  { label: "Analytics" },
];

const statusOptions = ["All statuses", "Completed", "Awaiting approval", "Failed"];
const agentOptions = ["All agents", "Internal Support Agent", "Social Campaign Agent"];
const dateOptions = ["Last 7 days", "Last 24 hours", "Last 30 days"];

const fallbackRuns: AgentRun[] = [
  {
    id: 1527,
    title: "Resolve billing inquiry",
    trigger: "Jane Doe",
    agent: "Internal Support Agent",
    model: "gpt-4o (Azure OpenAI)",
    status: "Completed",
    stages: ["success", "success", "success", "success", "active"],
    started: "Today at 10:24 AM",
    date: "May 27, 2025",
    duration: "3m 42s",
  },
  {
    id: 1526,
    title: "Refund request",
    trigger: "Alex Smith",
    agent: "Internal Support Agent",
    model: "gpt-4o (Azure OpenAI)",
    status: "Awaiting approval",
    stages: ["success", "success", "success", "warning", "pending"],
    started: "Today at 9:41 AM",
    date: "May 27, 2025",
    duration: "2m 18s",
  },
  {
    id: 1525,
    title: "Access issue",
    trigger: "Maria Garcia",
    agent: "Internal Support Agent",
    model: "gpt-4o (Azure OpenAI)",
    status: "Completed",
    stages: ["success", "success", "success", "success", "success"],
    started: "Today at 8:15 AM",
    date: "May 27, 2025",
    duration: "1m 53s",
  },
  {
    id: 1524,
    title: "Policy clarification",
    trigger: "John Lee",
    agent: "Internal Support Agent",
    model: "gpt-4o (Azure OpenAI)",
    status: "Completed",
    stages: ["success", "success", "success", "success", "active"],
    started: "Yesterday at 4:32 PM",
    date: "May 26, 2025",
    duration: "2m 07s",
  },
  {
    id: 1523,
    title: "Data export request",
    trigger: "Priya Patel",
    agent: "Internal Support Agent",
    model: "gpt-4o (Azure OpenAI)",
    status: "Failed",
    stages: ["success", "success", "success", "failed", "pending"],
    started: "Yesterday at 3:11 PM",
    date: "May 26, 2025",
    duration: "1m 21s",
  },
  {
    id: 1522,
    title: "Account locked",
    trigger: "Chris Nguyen",
    agent: "Internal Support Agent",
    model: "gpt-4o (Azure OpenAI)",
    status: "Completed",
    stages: ["success", "success", "success", "success", "success"],
    started: "Yesterday at 1:05 PM",
    date: "May 26, 2025",
    duration: "1m 46s",
  },
  {
    id: 1521,
    title: "Subscription change",
    trigger: "Taylor Wilson",
    agent: "Internal Support Agent",
    model: "gpt-4o (Azure OpenAI)",
    status: "Awaiting approval",
    stages: ["success", "warning", "pending", "pending", "pending"],
    started: "Yesterday at 10:18 AM",
    date: "May 26, 2025",
    duration: "3m 08s",
  },
];

const statusMeta: Record<RunStatus, { color: "success" | "warning" | "error"; icon: string }> = {
  Completed: { color: "success", icon: "i-lucide-circle" },
  "Awaiting approval": { color: "warning", icon: "i-lucide-circle" },
  Failed: { color: "error", icon: "i-lucide-circle" },
};

const stageIcon: Record<StageState, string> = {
  success: "i-lucide-check",
  warning: "i-lucide-clock-3",
  failed: "i-lucide-x",
  pending: "",
  active: "i-lucide-check",
};

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(timestamp));
}

function formatStarted(timestamp: number) {
  const date = new Date(timestamp);
  const time = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return `Today at ${time}`;
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return `Yesterday at ${time}`;
  }
  return time;
}

function durationForIndex(index: number) {
  const minutes = [3, 2, 1, 2, 1, 1, 3][index % 7] ?? 2;
  const seconds = [42, 18, 53, 7, 21, 46, 8][index % 7] ?? 14;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

function stagesFromSubagents(names: string[]): StageState[] {
  const expected = ["strategy", "copywriter", "media", "qa", "community"];
  return expected.map(name => names.includes(name) ? "success" : "pending");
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

function stageLineClass(previous: StageState) {
  if (previous === "failed") return "bg-error/30";
  if (previous === "warning") return "bg-warning/30";
  if (previous === "pending") return "bg-accented";
  return "bg-success/40";
}

const threadRuns = computed<AgentRun[]>(() =>
  threads.value
    .filter(thread => thread.hasSubagentFlow)
    .map((thread, index) => ({
      id: 2000 - index,
      title: thread.title,
      trigger: "You",
      agent: "Social Campaign Agent",
      model: "configured model",
      status: "Completed",
      stages: stagesFromSubagents(thread.subagentNames),
      started: formatStarted(thread.updatedAt),
      date: formatDate(thread.updatedAt),
      duration: durationForIndex(index),
    })),
);

const runs = computed(() => threadRuns.value.length ? threadRuns.value : fallbackRuns);

const filteredRuns = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();

  return runs.value.filter((run) => {
    const matchesQuery = !query
      || run.title.toLowerCase().includes(query)
      || run.trigger.toLowerCase().includes(query)
      || String(run.id).includes(query);
    const matchesStatus = statusFilter.value === "All statuses" || run.status === statusFilter.value;
    const matchesAgent = agentFilter.value === "All agents" || run.agent === agentFilter.value;

    return matchesQuery && matchesStatus && matchesAgent;
  });
});

const visibleRuns = computed(() => filteredRuns.value.slice(0, 7));
const resultCountLabel = computed(() => {
  const total = threadRuns.value.length ? filteredRuns.value.length : 142;
  const visible = visibleRuns.value.length;
  return `${visible ? 1 : 0}-${visible} of ${total} runs`;
});
</script>

<template>
  <UDashboardPanel id="agent-runs" class="min-h-0 bg-default" :ui="{ body: 'p-0 sm:p-0', root: 'bg-transparent' }">
    <template #header>
      <div class="flex min-h-14 items-center justify-between gap-4 border-b border-default px-4 py-3 sm:px-6">
        <UBreadcrumb :items="breadcrumbItems" class="min-w-0"
          :ui="{ list: 'gap-2', item: 'text-sm font-medium text-muted', link: 'text-muted hover:text-highlighted' }" />

        <div class="flex shrink-0 items-center gap-2">
          <UButton color="neutral" variant="outline" icon="i-lucide-search"
            class="hidden rounded-full px-3 md:inline-flex">
            <span class="sr-only">Search</span>
            <UKbd value="meta" size="sm" variant="soft" class="ms-9" />
            <UKbd value="K" size="sm" variant="soft" />
          </UButton>
          <UButton color="neutral" variant="ghost" icon="i-lucide-list-checks" aria-label="Runs" />
          <UButton color="neutral" variant="ghost" icon="i-lucide-calendar-days" aria-label="Calendar" />
          <UAvatar text="JD" size="sm" class="bg-info/20 text-highlighted" />
        </div>
      </div>
    </template>

    <template #body>
      <div class="hero-glow flex min-h-full flex-col px-4 py-6 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto w-full">
        <header class="flex flex-col gap-5 border-b border-default pb-0">
          <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div class="flex min-w-0 items-center gap-3">
              <UButton color="neutral" variant="ghost" icon="i-lucide-arrow-left" aria-label="Back" class="shrink-0" />
              <h1 class="truncate text-3xl font-semibold text-highlighted">
                Multi-agent runs
              </h1>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <UButton color="neutral" variant="outline" label="Edit" />
              <UButton color="neutral" variant="solid" label="Run agent"
                class="bg-inverted text-inverted hover:bg-inverted/90" />
              <UButton color="neutral" variant="outline" icon="i-lucide-ellipsis" aria-label="More actions" />
            </div>
          </div>

          <div class="flex gap-8">
            <button v-for="(tab, index) in tabs" :key="tab.label" type="button"
              class="relative pb-4 text-sm font-medium transition-colors"
              :class="index === 0 ? 'text-highlighted' : 'text-muted hover:text-default'">
              {{ tab.label }}
              <span v-if="index === 0" class="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-info" />
            </button>
          </div>
        </header>

        <section class="flex flex-col gap-5 py-6">
          <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div class="flex flex-1 flex-col gap-3 md:flex-row md:items-center">
              <UInput v-model="searchQuery" icon="i-lucide-search" placeholder="Search runs..." size="lg"
                class="w-full md:max-w-sm">
                <template #trailing>
                  <div class="hidden items-center gap-px md:flex">
                    <UKbd value="meta" size="sm" variant="soft" />
                    <UKbd value="K" size="sm" variant="soft" />
                  </div>
                </template>
              </UInput>

              <USelect v-model="statusFilter" :items="statusOptions" size="lg" class="w-full md:w-44" />
              <USelect v-model="agentFilter" :items="agentOptions" size="lg" class="w-full md:w-52" />
              <USelect v-model="dateFilter" :items="dateOptions" icon="i-lucide-calendar-days" size="lg"
                class="w-full md:w-52" />
            </div>

            <div class="flex items-center gap-3">
              <UButton color="neutral" variant="outline" icon="i-lucide-funnel" aria-label="Filters" size="lg" />
              <div class="flex overflow-hidden rounded-lg ring ring-accented">
                <UButton color="info" variant="soft" icon="i-lucide-list" aria-label="List view" size="lg"
                  class="rounded-none" />
                <UButton color="neutral" variant="ghost" icon="i-lucide-layout-grid" aria-label="Grid view" size="lg"
                  class="rounded-none" />
              </div>
            </div>
          </div>

          <div class="overflow-hidden rounded-lg border border-default bg-default">
            <div class="overflow-x-auto">
              <table class="w-full min-w-[1120px] border-separate border-spacing-0 text-left">
                <thead>
                  <tr class="text-sm text-muted">
                    <th class="w-16 border-b border-default px-5 py-4 font-medium" />
                    <th class="border-b border-default px-3 py-4 font-medium">
                      Run
                    </th>
                    <th class="border-b border-default px-3 py-4 font-medium">
                      Agent
                    </th>
                    <th class="border-b border-default px-3 py-4 font-medium">
                      Status
                    </th>
                    <th class="border-b border-default px-3 py-4 font-medium">
                      Stages
                    </th>
                    <th class="border-b border-default px-3 py-4 font-medium">
                      Started
                    </th>
                    <th class="border-b border-default px-3 py-4 font-medium">
                      Duration
                    </th>
                    <th class="border-b border-default px-4 py-4 font-medium" />
                  </tr>
                </thead>

                <tbody>
                  <tr v-for="run in visibleRuns" :key="run.id"
                    class="group cursor-pointer text-sm transition-colors hover:bg-elevated/40"
                    @click="$router.push(`/agents/${run.id}`)">
                    <td class="border-b border-default px-5 py-4 align-middle last:border-b-0">
                      <UButton color="info" variant="outline" icon="i-lucide-play" aria-label="Open run" size="sm"
                        class="rounded-full bg-info/5" @click.stop="$router.push(`/agents/${run.id}`)" />
                    </td>
                    <td class="border-b border-default px-3 py-4 align-middle last:border-b-0">
                      <div class="min-w-0">
                        <p class="truncate font-semibold text-highlighted">
                          #{{ run.id }} {{ run.title }}
                        </p>
                        <div class="mt-1 flex items-center gap-2">
                          <p class="text-muted">
                            Triggered by <span class="font-medium text-info">{{ run.trigger }}</span>
                          </p>

                          <span class="text-muted">&middot;</span>

                          <div>
                            <p class="flex items-center gap-2 truncate font-medium text-default">
                              <UIcon name="i-lucide-sparkles" class="size-4 shrink-0 text-muted" />
                              <span class="truncate">{{ run.agent }}</span>
                            </p>
                          </div>

                          <span class="text-muted">&middot;</span>

                          <p class="text-muted">{{ run.model }}</p>
                        </div>
                      </div>
                    </td>
                    <td class="border-b border-default px-3 py-4 align-middle last:border-b-0">
                      <UBadge :color="statusMeta[run.status].color" variant="soft" size="lg" class="rounded-full">
                        <UIcon :name="statusMeta[run.status].icon" class="size-2 fill-current" />
                        {{ run.status }}
                      </UBadge>
                    </td>
                    <td class="border-b border-default px-3 py-4 align-middle last:border-b-0">
                      <div class="flex items-center">
                        <template v-for="(stage, index) in run.stages" :key="`${run.id}-${index}`">
                          <span v-if="index > 0" class="h-px w-7"
                            :class="stageLineClass(run.stages[index - 1] ?? 'pending')" />
                          <span :class="stageNodeClass(stage)">
                            <UIcon v-if="stageIcon[stage]" :name="stageIcon[stage]" class="size-3" />
                          </span>
                        </template>
                      </div>
                    </td>
                    <td class="border-b border-default px-3 py-4 align-middle last:border-b-0">
                      <p class="font-medium text-default">
                        {{ run.started }}
                      </p>
                      <p class="mt-1 text-muted">
                        {{ run.date }}
                      </p>
                    </td>
                    <td class="border-b border-default px-3 py-4 align-middle last:border-b-0">
                      <span class="text-muted">{{ run.duration }}</span>
                    </td>
                    <td class="border-b border-default px-4 py-4 text-right align-middle last:border-b-0">
                      <UButton color="neutral" variant="ghost" icon="i-lucide-ellipsis" aria-label="Run actions" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="flex flex-col gap-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p class="font-medium text-default">
              {{ resultCountLabel }}
            </p>

            <div class="flex items-center justify-end gap-2">
              <UButton color="neutral" variant="outline" icon="i-lucide-chevron-left" aria-label="Previous page" />
              <UButton color="neutral" variant="soft" label="1" class="min-w-10 justify-center" />
              <UButton color="neutral" variant="ghost" label="2" class="min-w-10 justify-center" />
              <UButton color="neutral" variant="ghost" label="3" class="min-w-10 justify-center" />
              <span class="px-2 text-muted">...</span>
              <UButton color="neutral" variant="ghost" label="20" class="min-w-10 justify-center" />
              <UButton color="neutral" variant="outline" icon="i-lucide-chevron-right" aria-label="Next page" />
            </div>
          </div>
        </section>
      </div>
    </template>
  </UDashboardPanel>
</template>
