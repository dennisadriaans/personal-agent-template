import type { MaybeRefOrGetter } from "vue";
import { toValue } from "vue";
import { resetAllEveAgents, removeEveAgent } from "~/composables/chat/providers/eve/init";
import { resetStreamLog } from "~/composables/chat/providers/eve/stream-log";
import { truncateThreadTitle } from "#shared/types/thread";

type PendingMessage = {
  chatId: string;
  text: string;
};

let pendingMessage: PendingMessage | null = null;

export const THREAD_LIST_KEY = "thread-list";

export async function refreshThreadList() {
  await refreshNuxtData(THREAD_LIST_KEY);
}

export async function startChat(message: string, chatId = crypto.randomUUID()) {
  const text = message.trim();
  if (!text) return;

  await $fetch("/api/threads", {
    method: "POST",
    body: {
      id: chatId,
      title: truncateThreadTitle(text),
    },
  });

  pendingMessage = { chatId, text };
  await refreshThreadList();
  await navigateTo(`/chat/${chatId}`);
}

export function consumePendingMessage(chatId: string) {
  if (pendingMessage?.chatId !== chatId) return null;

  const text = pendingMessage.text;
  pendingMessage = null;
  return text;
}

export async function startNewChat() {
  pendingMessage = null;
  resetStreamLog();
  resetAllEveAgents();
  await navigateTo("/");
}

export function useChatNavigation(chatId: MaybeRefOrGetter<string>) {
  function consumePendingOnMount(sendMessage: (text: string) => Promise<void>) {
    const id = toValue(chatId);
    const pending = consumePendingMessage(id);
    if (pending) {
      void sendMessage(pending);
      return true;
    }
    return false;
  }

  return {
    consumePendingOnMount,
  };
}

export async function deleteThread(id: string) {
  await $fetch(`/api/threads/${id}`, { method: "DELETE" });
  removeEveAgent(id);
  await refreshThreadList();

  const route = useRoute();
  if (route.params.id === id) {
    await startNewChat();
  }
}
