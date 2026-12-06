<script setup lang="ts">
import { ref, watch } from "vue";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { stationeryTypes } from "@sizzle/schemas";
import { templateSetAdmin, type TemplateDetails } from "./data";
const props = defineProps<{ template: TemplateDetails }>();
const cache = useQueryClient(),
  search = ref("");
const setId = ref(props.template.setId),
  stationeryType = ref(props.template.stationeryType),
  status = ref(props.template.status.toUpperCase()),
  displayOrder = ref(props.template.displayOrder || 0),
  error = ref(""),
  saving = ref(false),
  saved = ref(false);
const sets = useQuery({
  queryKey: ["admin", "set-options", search],
  queryFn: () => templateSetAdmin.list({ q: search.value, limit: 100 }),
});
watch(
  () => props.template,
  (t) => {
    setId.value = t.setId;
    stationeryType.value = t.stationeryType;
    status.value = t.status.toUpperCase();
    displayOrder.value = t.displayOrder || 0;
  },
);
async function save() {
  saving.value = true;
  error.value = "";
  saved.value = false;
  try {
    await templateSetAdmin.updateTemplate(props.template.id, {
      setId: setId.value,
      stationeryType: stationeryType.value,
      status: status.value,
      displayOrder: displayOrder.value,
    });
    await cache.invalidateQueries({ queryKey: ["admin"] });
    saved.value = true;
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    saving.value = false;
  }
}
</script>
<template>
  <form class="panel catalogue-settings" @submit.prevent="save">
    <h2>Collection and publication</h2>
    <RouterLink v-if="template.setId" :to="`/template-sets/${template.setId}`"
      >View restaurant template set →</RouterLink
    ><label
      >Find a set<input
        v-model="search"
        type="search"
        placeholder="Search restaurant names" /></label
    ><label
      >Template set<select v-model="setId" aria-label="Template set" required>
        <option
          v-if="!sets.data.value?.items.some((s) => s.id === setId)"
          :value="setId"
        >
          {{ template.setName || setId }}
        </option>
        <option
          v-for="set in sets.data.value?.items"
          :key="set.id"
          :value="set.id"
        >
          {{ set.name }}
        </option>
      </select></label
    ><label
      >Stationery type<select
        v-model="stationeryType"
        aria-label="Stationery type"
        required
      >
        <option v-for="type in stationeryTypes" :key="type.id" :value="type.id">
          {{ type.name }}
        </option>
      </select></label
    ><label
      >Status<select v-model="status" aria-label="Status">
        <option>DRAFT</option>
        <option>PUBLISHED</option>
        <option>ARCHIVED</option>
      </select></label
    ><label
      >Display order<input
        v-model.number="displayOrder"
        type="number"
        min="0"
        max="100000"
        required
    /></label>
    <p v-if="error || sets.error.value" role="alert">
      {{ error || sets.error.value?.message }}
    </p>
    <p v-if="saved" role="status">Catalogue details saved.</p>
    <button class="btn primary" :disabled="saving">
      Save catalogue details
    </button>
  </form>
</template>
<style scoped>
.catalogue-settings label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 14px 0;
  font-size: 12px;
}
.catalogue-settings input,
.catalogue-settings select {
  padding: 9px;
  border: 1px solid #ded9d0;
  border-radius: 4px;
  background: #fff;
}
</style>
