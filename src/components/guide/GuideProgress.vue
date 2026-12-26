<script setup lang="ts">
/**
 * Remembers which steps are ticked, on this device only, and shows how far along the reader is.
 * The tick boxes are plain HTML in the page, so they work before this loads.
 */
import { ProgressIndicator, ProgressRoot } from 'reka-ui';
import { computed, onMounted, onUnmounted, ref } from 'vue';

const props = defineProps<{ slug: string; steps: string[] }>();

const key = `field-guides:${props.slug}:done`;
const done = ref<string[]>([]);
const next = computed(() => props.steps.find((id) => !done.value.includes(id)));
const boxes = () => document.querySelectorAll<HTMLInputElement>('input[data-step]');

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(done.value));
  } catch {
    // Storage is blocked or full: the ticks still work until the page closes
  }
}

function read() {
  done.value = [...boxes()].filter((box) => box.checked).map((box) => box.dataset.step!);
  save();
}

function clear() {
  for (const box of boxes()) box.checked = false;
  read();
}

function onChange(event: Event) {
  if (event.target instanceof HTMLInputElement && event.target.dataset.step) read();
}

onMounted(() => {
  let saved: unknown;
  try {
    saved = JSON.parse(localStorage.getItem(key) ?? '[]');
  } catch {
    saved = [];
  }
  // Keep boxes ticked before this script loaded
  if (Array.isArray(saved)) for (const box of boxes()) box.checked ||= saved.includes(box.dataset.step);
  read();
  document.addEventListener('change', onChange);
});
onUnmounted(() => document.removeEventListener('change', onChange));
</script>

<template>
  <section aria-label="Your progress" class="progress">
    <p class="progress__count">
      <strong>{{ done.length }}</strong> of {{ steps.length }} steps done
    </p>
    <ProgressRoot :model-value="done.length" :max="steps.length" aria-label="Steps done" class="progress__bar">
      <ProgressIndicator class="progress__fill" :style="{ width: `${(100 * done.length) / steps.length}%` }" />
    </ProgressRoot>
    <p class="progress__actions">
      <a v-if="next" :href="`#${next}`">{{ done.length ? 'Next' : 'Start' }}: step {{ next.slice(1) }}</a>
      <span v-else>All done</span>
      <button v-if="done.length" type="button" @click="clear">Clear<span class="sr-only"> all ticks</span></button>
    </p>
  </section>
</template>

<style scoped>
.progress {
  color: var(--gx-fg-meta);
  font-size: var(--gx-text-meta);
  line-height: 1.25rem;
}

.progress__bar {
  height: 0.375rem;
  overflow: hidden;
  border-radius: 999px;
  background: var(--gx-line-strong);
}

.progress__fill {
  height: 100%;
  border-radius: inherit;
  background: var(--gx-selected);
  transition: width 0.2s ease;
}

.progress__actions {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

.progress a,
.progress button {
  color: var(--gx-link);
  text-decoration: underline;
  text-decoration-color: var(--gx-link-line);
  text-underline-offset: 2px;
  cursor: pointer;
}

.progress a:hover,
.progress button:hover {
  color: var(--gx-link-hover);
  text-decoration-color: var(--gx-link-hover-line);
}

/* A thin bar that stays in view while there is no side column */
@media (max-width: 79.99rem) {
  .progress {
    display: flex;
    align-items: center;
    gap: 0.5rem 1rem;
  }

  .progress__bar {
    flex: 1;
    min-width: 1rem;
  }

  .progress__count {
    white-space: nowrap;
  }

  .progress__actions {
    white-space: nowrap;
  }
}

@media (min-width: 80rem) {
  .progress > * + * {
    margin-top: 0.5rem;
  }
}

@media (max-width: 30rem) {
  .progress {
    column-gap: 0.625rem;
  }
}
</style>
