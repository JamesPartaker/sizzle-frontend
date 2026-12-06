<script setup lang="ts">
import { ref } from "vue";
import { useQueryClient } from "@tanstack/vue-query";
import { AppIcon } from "@sizzle/ui";
import { adminRepository, type TemplateImportResult } from "./data";
const queryClient = useQueryClient();
const input = ref<HTMLInputElement>();
const busy = ref(false);
const error = ref("");
const result = ref<TemplateImportResult | null>(null);
async function upload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  (event.target as HTMLInputElement).value = "";
  if (!file || busy.value) return;
  busy.value = true;
  error.value = "";
  result.value = null;
  try {
    result.value = await adminRepository.importTemplate(file);
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="admin-template-import">
    <input
      ref="input"
      type="file"
      accept=".zip,application/zip"
      class="sr-only"
      tabindex="-1"
      aria-hidden="true"
      @change="upload"
    />
    <button
      class="btn primary"
      :disabled="busy"
      :aria-busy="busy"
      @click="input?.click()"
    >
      <AppIcon name="upload" />{{ busy ? "Importing…" : "Import template" }}
    </button>
  </div>
  <div v-if="busy" class="admin-notice" role="status">
    Publishing images and compiling the template. Large packages can take a
    minute.
  </div>
  <div v-else-if="result" class="admin-notice" role="status">
    <span
      >{{ result.created ? "Imported" : "Updated" }} “{{ result.name }}”{{
        result.created ? " as a draft" : ` to revision ${result.revision}`
      }}.</span
    >
    <RouterLink
      v-if="result.setId"
      class="btn admin-edit"
      :to="`/template-sets/${result.setId}`"
      >View template set<AppIcon name="chevron"
    /></RouterLink>
    <RouterLink class="btn admin-edit" :to="`/templates/${result.id}`"
      >View template<AppIcon name="chevron"
    /></RouterLink>
  </div>
  <div v-else-if="error" class="page-error" role="alert">
    Couldn’t import that package. {{ error }}
  </div>
</template>
