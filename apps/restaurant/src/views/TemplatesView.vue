<script setup lang="ts">
import { computed, ref, watch, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuery } from "@tanstack/vue-query";
import { stationeryTypes } from "@sizzle/schemas";
import { AppIcon } from "@sizzle/ui";
import { api } from "../api";
import PageHeading from "../components/PageHeading.vue";
import PageFooter from "../components/PageFooter.vue";
import TemplateSetCard from "../components/TemplateSetCard.vue";
import QueryState from "../components/QueryState.vue";
const route = useRoute(),
  router = useRouter();
const search = ref(String(route.query.q || ""));
const kind = ref(String(route.query.stationeryType || ""));
const page = ref(Math.max(1, Number(route.query.page) || 1));
const debounced = ref(search.value);
let timer: ReturnType<typeof setTimeout>;
onUnmounted(() => clearTimeout(timer));
watch(search, (value) => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    debounced.value = value.trim();
  }, 250);
});
watch([debounced, kind], () => {
  page.value = 1;
});
const filters = computed(() => ({
  q: debounced.value,
  stationeryType: kind.value,
  page: page.value,
  limit: 12,
}));
const sets = useQuery({
  queryKey: computed(() => ["template-sets", filters.value]),
  queryFn: () => api.templateSets.list(filters.value),
  staleTime: 30_000,
});
watch(filters, (f) => {
  void router.replace({
    query: {
      ...route.query,
      q: f.q || undefined,
      stationeryType: f.stationeryType || undefined,
      page: f.page > 1 ? String(f.page) : undefined,
    },
  });
});
watch(
  () => route.query,
  (q) => {
    if (String(q.q || "") !== debounced.value) {
      search.value = String(q.q || "");
      debounced.value = search.value;
    }
    kind.value = String(q.stationeryType || "");
    page.value = Math.max(1, Number(q.page) || 1);
  },
);
const groups = [
  ["menus", "Menus"],
  ["table", "Table"],
  ["signage", "Signage"],
  ["packaging", "Packaging"],
  ["marketing", "Marketing"],
  ["digital", "Digital"],
  ["stationery", "Stationery"],
];
function reset() {
  search.value = "";
  debounced.value = "";
  kind.value = "";
  page.value = 1;
}
</script>
<template>
  <PageHeading
    eyebrow="FIND YOUR FLAVOUR"
    title="A whole world of possibilities."
    description="Find a restaurant collection that feels like you. Explore matching menus, cards, signs and more."
  />
  <div class="library set-library">
    <div class="toolbar">
      <label class="search"
        ><AppIcon name="search" /><input
          v-model="search"
          type="search"
          placeholder="Search template sets…"
          aria-label="Search template sets" /></label
      ><select v-model="kind" aria-label="Stationery type">
        <option value="">All stationery</option>
        <optgroup v-for="[id, label] in groups" :key="id" :label="label">
          <option
            v-for="type in stationeryTypes.filter((t) => t.group === id)"
            :key="type.id"
            :value="type.id"
          >
            {{ type.name }}
          </option>
        </optgroup></select
      ><button v-if="search || kind" class="btn" @click="reset">
        Reset filters
      </button>
    </div>
    <QueryState
      :loading="sets.isPending.value"
      :error="sets.error.value"
      @retry="sets.refetch()"
      ><div class="results-meta" aria-live="polite">
        {{ sets.data.value?.totalItems || 0 }} thoughtfully designed
        {{
          sets.data.value?.totalItems === 1 ? "template set" : "template sets"
        }}
        · All included with your workspace
      </div>
      <div class="template-set-grid">
        <TemplateSetCard
          v-for="set in sets.data.value?.items"
          :key="set.id"
          :set="set"
          :stationery-type="kind"
        />
        <div v-if="!sets.data.value?.items.length" class="empty">
          No template sets found. Try another search or stationery type.<br /><button
            class="btn"
            @click="reset"
          >
            Reset filters
          </button>
        </div>
      </div>
      <nav
        v-if="(sets.data.value?.totalItems || 0) > 12"
        class="set-pagination"
        aria-label="Template set pages"
      >
        <button class="btn" :disabled="page === 1" @click="page--">
          Previous</button
        ><span
          >Page {{ page }} of
          {{ Math.ceil((sets.data.value?.totalItems || 0) / 12) }}</span
        ><button
          class="btn"
          :disabled="page * 12 >= (sets.data.value?.totalItems || 0)"
          @click="page++"
        >
          Next
        </button>
      </nav>
    </QueryState>
  </div>
  <PageFooter />
</template>
