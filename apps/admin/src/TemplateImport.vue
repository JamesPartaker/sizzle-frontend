<script setup lang="ts">
import { ref } from "vue";
import { useQueryClient } from "@tanstack/vue-query";
import { AppIcon } from "@sizzle/ui";
import { adminRepository, type TemplateImportResult } from "./data";
const queryClient = useQueryClient();
const input = ref<HTMLInputElement>();
const busy = ref(false);
const total = ref(0);
const currentFile = ref("");
const outcomes = ref<Array<{
  fileName: string;
  result?: TemplateImportResult;
  error?: string;
}>>([]);
async function upload(event: Event) {
  const target = event.target as HTMLInputElement;
  const files = Array.from(target.files ?? []);
  target.value = "";
  if (!files.length || busy.value) return;
  busy.value = true;
  total.value = files.length;
  outcomes.value = [];
  try {
    for (const file of files) {
      currentFile.value = file.name;
      try {
        const result = await adminRepository.importTemplate(file);
        outcomes.value.push({ fileName: file.name, result });
      } catch (e) {
        outcomes.value.push({
          fileName: file.name,
          error: e instanceof Error ? e.message : "Please try again.",
        });
      }
    }
    if (outcomes.value.some(outcome => outcome.result)) {
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    }
  } finally {
    busy.value = false;
    currentFile.value = "";
  }
}
</script>
<template>
  <div class="admin-template-import">
    <input
      ref="input"
      type="file"
      multiple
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
      <AppIcon name="upload" />{{ busy ? "Importing…" : "Import templates" }}
    </button>
  </div>
  <div v-if="busy" class="admin-notice" role="status">
    Importing {{ Math.min(outcomes.length + 1, total) }} of {{ total }}:
    {{ currentFile }}. Publishing images and compiling the template. Large
    packages can take a minute.
  </div>
  <div v-else-if="outcomes.length" class="admin-notice" role="status">
    Import complete: {{ outcomes.filter(outcome => outcome.result).length }}
    succeeded, {{ outcomes.filter(outcome => outcome.error).length }} failed.
  </div>
  <template v-for="(outcome, index) in outcomes" :key="index">
    <div v-if="outcome.result" class="admin-notice admin-import-result" role="status">
      <span>
        <strong>{{ outcome.fileName }}</strong>
        {{ outcome.result.created ? "Imported" : "Updated" }} “{{ outcome.result.name }}”{{
          outcome.result.created ? " as a draft" : ` to revision ${outcome.result.revision}`
        }}.
      </span>
      <RouterLink
        v-if="outcome.result.setId"
        class="btn admin-edit"
        :to="`/template-sets/${outcome.result.setId}`"
        >View template set<AppIcon name="chevron"
      /></RouterLink>
      <RouterLink class="btn admin-edit" :to="`/templates/${outcome.result.id}`"
        >View template<AppIcon name="chevron"
      /></RouterLink>
    </div>
    <div v-else class="page-error admin-import-result" role="alert">
      <strong>{{ outcome.fileName }}</strong>
      Couldn’t import that package. {{ outcome.error }}
    </div>
  </template>
</template>
