<script setup lang="ts">
import { computed, ref, watch, nextTick } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { AppDialog, MenuPreview } from "@sizzle/ui";
import { stationeryLabel } from "@sizzle/schemas";
import { api } from "../api";
import { useDesignActions } from "../composables/useDesignActions";
import QueryState from "./QueryState.vue";
const { ui, data, useTemplate } = useDesignActions();
const selectedId = ref(""),
  pageId = ref(""),
  failedImage = ref(false);
const query = useQuery({
  queryKey: computed(() => ["template-set", ui.previewSet?.id]),
  enabled: computed(() => !!ui.previewSet),
  queryFn: ({ queryKey }) => api.templateSets.get(String(queryKey[1])),
  staleTime: 60_000,
});
const set = query.data;
const siblingList = ref<HTMLElement>();
const templates = computed(() =>
  [...(set.value?.templates || [])].sort(
    (a, b) =>
      Number(b.stationeryType === ui.previewSet?.stationeryType) -
      Number(a.stationeryType === ui.previewSet?.stationeryType),
  ),
);
watch(
  [() => ui.previewSet, set],
  () => {
    const request = ui.previewSet,
      group = set.value;
    if (!request || !group || group.id !== request.id) return;
    selectedId.value =
      group.templates.find((t) => t.id === request.templateId)?.id ||
      group.templates.find(
        (t) =>
          !!request.stationeryType &&
          t.stationeryType === request.stationeryType,
      )?.id ||
      group.templates.find((t) => t.id === group.featuredTemplateId)?.id ||
      group.templates[0]?.id ||
      "";
  },
  { immediate: true },
);
const selected = computed(() =>
  set.value?.templates.find((t) => t.id === selectedId.value),
);
watch(selectedId, async () => {
  pageId.value = "";
  failedImage.value = false;
  await nextTick();
  const list = siblingList.value;
  const item = list?.querySelector<HTMLElement>("[aria-pressed=true]");
  if (list && item && window.matchMedia("(min-width:701px)").matches) {
    list.scrollTop = Math.max(
      0,
      item.getBoundingClientRect().top -
        list.getBoundingClientRect().top +
        list.scrollTop -
        75,
    );
  } else {
    list?.closest(".set-modal-body")?.scrollTo({ top: 0 });
  }
});
const pages = useQuery({
  queryKey: computed(() => [
    "template-pages",
    selected.value?.id,
    selected.value?.revision,
  ]),
  enabled: computed(() => !!ui.previewSet && !!selected.value),
  queryFn: () => api.templates.pages(selected.value!.id),
  staleTime: 60_000,
});
const featured = computed(() => {
  const t = selected.value;
  if (!t?.thumbnailUrl) return t;
  const url = new URL(t.thumbnailUrl, window.location.origin);
  url.searchParams.set("width", "1200");
  if (pageId.value) url.searchParams.set("pageId", pageId.value);
  return { ...t, thumbnailUrl: url.href };
});
function close() {
  ui.previewSet = null;
}
</script>
<template>
  <AppDialog
    :open="!!ui.previewSet"
    :title="set?.name || 'Template collection'"
    :description="
      set?.description ||
      'Explore a coordinated collection for your restaurant.'
    "
    set-preview
    @update:open="!$event && close()"
  >
    <template #eyebrow
      ><div class="eyebrow">THE COMPLETE COLLECTION</div></template
    >
    <QueryState
      :loading="query.isPending.value"
      :error="query.error.value"
      @retry="query.refetch()"
    >
      <template v-if="set">
        <div class="set-modal-meta">
          <span
            v-for="label in [
              ...new Set(
                [set.category, set.cuisine, set.style].filter(Boolean),
              ),
            ]"
            :key="label"
            class="chip"
            >{{ label }}</span
          ><span>{{ set.templates.length }} templates</span
          ><span
            v-for="tag in set.tags.filter(
              (t) => ![set.category, set.cuisine, set.style].includes(t),
            )"
            :key="tag"
            class="chip"
            >{{ tag }}</span
          >
        </div>
        <div class="set-modal-body">
          <section class="set-featured" aria-label="Selected template">
            <div class="set-featured-stage">
              <p v-if="failedImage" role="alert">
                Couldn’t load this preview.
                <button class="btn" @click="failedImage = false">
                  Try again
                </button>
              </p>
              <img
                v-else-if="featured?.thumbnailUrl"
                :key="featured.thumbnailUrl"
                :src="featured.thumbnailUrl"
                :alt="`${featured.name} preview`"
                @error="failedImage = true"
              />
              <MenuPreview v-else-if="featured" :template="featured" />
              <p v-else>No published templates are available in this set.</p>
            </div>
            <div
              v-if="selected"
              class="set-selected-details"
              aria-live="polite"
            >
              <h3>{{ selected.name }}</h3>
              <p>
                {{ selected.type }} · {{ selected.pages || 1 }}
                {{ selected.pages === 1 ? "page" : "pages"
                }}<span v-if="selected.widthMm">
                  · {{ selected.widthMm }} × {{ selected.heightMm }} mm ·
                  Print</span
                ><span v-else-if="selected.widthPx">
                  · {{ selected.widthPx }} × {{ selected.heightPx }} px ·
                  Digital</span
                >
              </p>
              <p v-if="selected.tag">{{ selected.tag }}</p>
              <label v-if="(pages.data.value?.length || 0) > 1"
                >Page / side
                <select v-model="pageId" @change="failedImage = false">
                  <option
                    v-for="(p, i) in pages.data.value"
                    :key="p.id"
                    :value="i === 0 ? '' : p.id"
                  >
                    {{ p.name }}
                  </option>
                </select></label
              >
              <p v-if="pages.isError.value" role="alert">
                Couldn’t load page controls.
                <button class="btn" @click="pages.refetch()">Retry</button>
              </p>
            </div>
          </section>
          <aside
            ref="siblingList"
            class="set-siblings"
            aria-label="Templates in this set"
          >
            <div class="set-siblings-heading">
              <h3>In this collection</h3>
              <p v-if="ui.previewSet?.stationeryType">
                {{ stationeryLabel(ui.previewSet.stationeryType) }} matches
                shown first. Explore the whole set below.
              </p>
            </div>
            <button
              v-for="t in templates"
              :key="t.id"
              :aria-pressed="selectedId === t.id"
              class="set-sibling"
              @click="selectedId = t.id"
            >
              <span class="set-sibling-image"
                ><MenuPreview :template="t" /></span
              ><span
                ><strong>{{ t.name }}</strong
                ><small>{{ t.type }}</small
                ><small
                  v-if="t.stationeryType === ui.previewSet?.stationeryType"
                  class="set-match"
                  >Matches your filter</small
                ></span
              ><span v-if="selectedId === t.id" aria-label="Selected">✓</span>
            </button>
          </aside>
        </div>
      </template>
    </QueryState>
    <div class="set-modal-footer">
      <span>One collection. A consistent look, everywhere.</span>
      <div class="modal-actions">
        <button class="btn" @click="close">Keep exploring</button
        ><button
          class="btn primary"
          aria-label="Use this template"
          :disabled="!selected || data.create.isPending.value"
          @click="selected && useTemplate(selected)"
        >
          Use this template ↗
        </button>
      </div>
    </div>
  </AppDialog>
</template>
