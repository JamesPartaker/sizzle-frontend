<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { MenuPreview } from "@sizzle/ui";
import { stationeryLabel, type TemplateSetSummary } from "@sizzle/schemas";
import { apiOrigin } from "../api-origin";
import { useWorkspaceStore } from "../stores/workspace";
const props = defineProps<{
  set: TemplateSetSummary;
  stationeryType?: string;
}>();
const ui = useWorkspaceStore();
const coverUrl = computed(() =>
  props.set.displayImageUrl.startsWith("/")
    ? new URL(props.set.displayImageUrl, apiOrigin).href
    : props.set.displayImageUrl,
);
const index = ref(0),
  failedCover = ref(false);
watch(
  () => [props.set.id, props.stationeryType],
  () => {
    index.value = 0;
    failedCover.value = false;
  },
);
const current = computed(() =>
  index.value ? props.set.previews[index.value - 1] : undefined,
);
function step(delta: number) {
  index.value =
    (index.value + delta + props.set.previews.length + 1) %
    (props.set.previews.length + 1);
}
function open() {
  ui.previewSet = {
    id: props.set.id,
    templateId: current.value?.id,
    stationeryType: props.stationeryType,
  };
}
const touchX = ref(0);
</script>
<template>
  <article class="template-set-card">
    <div
      class="set-card-stage"
      @touchstart.passive="touchX = $event.changedTouches[0]!.clientX"
      @touchend.passive="
        Math.abs($event.changedTouches[0]!.clientX - touchX) > 45 &&
        step($event.changedTouches[0]!.clientX < touchX ? 1 : -1)
      "
    >
      <button
        class="set-card-image"
        :aria-label="`Explore ${set.name}${current ? ` — ${current.type}` : ''}`"
        @click="open"
        @keydown.left.prevent="step(-1)"
        @keydown.right.prevent="step(1)"
      >
        <MenuPreview v-if="current" :template="current" />
        <img
          v-else-if="set.displayImageUrl && !failedCover"
          :src="coverUrl"
          :alt="`${set.name} collection overview`"
          loading="lazy"
          @error="failedCover = true"
        />
        <div
          v-else
          class="set-overview"
          :class="{ 'single-preview': set.previews.length === 1 }"
        >
          <MenuPreview
            v-for="t in set.previews.slice(0, 3)"
            :key="t.id"
            :template="t"
          />
          <span class="set-overview-brand"
            >{{ set.name }}<small>THE COLLECTION</small></span
          >
        </div>
      </button>
      <button
        class="set-arrow previous"
        :aria-label="`Previous preview for ${set.name}`"
        @click="step(-1)"
      >
        ‹
      </button>
      <button
        class="set-arrow next"
        :aria-label="`Next preview for ${set.name}`"
        @click="step(1)"
      >
        ›
      </button>
      <span class="set-image-label" aria-live="polite"
        >{{ current?.type || "Collection overview" }} · {{ index + 1 }}/{{
          set.previews.length + 1
        }}</span
      >
    </div>
    <div class="set-thumbnails" :aria-label="`Previews for ${set.name}`">
      <button
        :aria-pressed="index === 0"
        :aria-label="`${set.name} collection overview`"
        @click="index = 0"
      >
        <img
          v-if="set.displayImageUrl && !failedCover"
          :src="coverUrl"
          alt=""
          loading="lazy"
        /><span v-else class="overview-icon">▦</span>
      </button>
      <button
        v-for="(t, i) in set.previews"
        :key="t.id"
        :aria-pressed="index === i + 1"
        :aria-label="`Show ${t.name}`"
        @click="index = i + 1"
      >
        <MenuPreview :template="t" />
      </button>
    </div>
    <div class="set-card-copy">
      <div class="eyebrow">
        {{ set.category || set.style || "RESTAURANT COLLECTION" }}
      </div>
      <h2>{{ set.name }}</h2>
      <p>{{ set.description }}</p>
      <span class="set-count"
        >{{ set.templateCount }} templates<span v-if="stationeryType">
          · {{ set.matchingTemplateCount }}
          {{ stationeryLabel(stationeryType).toLowerCase() }}
          {{ set.matchingTemplateCount === 1 ? "template" : "templates" }}</span
        ></span
      >
      <p class="set-types">
        {{ set.stationeryTypes.map(stationeryLabel).join(" · ") }}
      </p>
      <button class="btn" @click="open">
        Explore set <span aria-hidden="true">↗</span>
      </button>
    </div>
  </article>
</template>
