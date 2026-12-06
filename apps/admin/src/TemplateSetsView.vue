<script setup lang="ts">
import RecordThumbnail from "./RecordThumbnail.vue";
import { AppAutocomplete, AppIcon } from "@sizzle/ui";
import { templateSetSuggestions } from "./templateSetSuggestions";
import { computed, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { stationeryLabel, type Template, type TemplateSet, type TemplateSetPage } from "@sizzle/schemas";
import PageFooter from "../../restaurant/src/components/PageFooter.vue";
import { paginationPages } from "./pagination";
import PageHeading from "../../restaurant/src/components/PageHeading.vue";
import { templateSetAdmin, templateSetDisplayUrl } from "./data";
const route = useRoute(),
  router = useRouter(),
  cache = useQueryClient();
const id = computed(() => String(route.params.id || ""));
const editing = computed(() => !!id.value);
const search = ref(""),
  page = ref(1),
  limit = ref(25),
  status = ref("");
watch([search, status, limit], () => {
  page.value = 1;
});
const list = useQuery({
  queryKey: computed(() => [
    "admin",
    "template-sets",
    search.value,
    status.value,
    page.value,
    limit.value,
  ]),
  enabled: computed(() => !editing.value),
  queryFn: () =>
    templateSetAdmin.list({
      q: search.value,
      status: status.value,
      page: page.value,
      limit: limit.value,
    }),
});
const rows = computed(() => list.data.value?.items || []);
const totalPages = computed(() => Math.max(1, Math.ceil((list.data.value?.totalItems || 0) / limit.value)));
const pageNumbers = computed(() => paginationPages(page.value, totalPages.value));
const detail = useQuery({
  queryKey: computed(() => ["admin", "template-set", id.value]),
  enabled: computed(() => editing.value && id.value !== "new"),
  queryFn: () => templateSetAdmin.get(id.value),
});
const form = reactive<Omit<TemplateSet, "id">>({
  key: "",
  name: "",
  description: "",
  category: "",
  cuisine: "",
  style: "",
  tags: [],
  status: "DRAFT",
  displayImageUrl: "",
  featuredTemplateId: "",
});
const tags = ref(""),
  error = ref(""),
  saving = ref(false),
  saved = ref(false);
const templates = ref<Template[]>([]);
const orderChanged = ref(false);
const changedStatuses = ref(new Set<string>());
const templatesChanged = computed(() => orderChanged.value || changedStatuses.value.size > 0);
const draggedId = ref<string | null>(null);
const dropIndex = ref<number | null>(null);
function endDrag() {
  draggedId.value = null;
  dropIndex.value = null;
}
watch(id, () => {
  templates.value = [];
  orderChanged.value = false;
  changedStatuses.value.clear();
  endDrag();
  saved.value = false;
});
watch(
  detail.data,
  (value) => {
    if (value) {
      if (!templatesChanged.value) templates.value = value.templates.map(t => ({ ...t }));
      const { id: _id, templates: _templates, ...metadata } = value;
      Object.assign(form, metadata);
      tags.value = value.tags.join(", ");
    }
  },
  { immediate: true },
);
function changeTemplateStatus(template: Template) {
  const original = detail.data.value?.templates.find(t => t.id === template.id);
  if (template.catalogueStatus === original?.catalogueStatus) changedStatuses.value.delete(template.id);
  else changedStatuses.value.add(template.id);
  saved.value = false;
}
function moveTemplate(from: number, to: number) {
  if (saving.value || from === to || from < 0 || to < 0 || to >= templates.value.length) return;
  const [template] = templates.value.splice(from, 1);
  templates.value.splice(to, 0, template!);
  templates.value.forEach((t, index) => { t.displayOrder = index; });
  orderChanged.value = true;
  saved.value = false;
}
function startDrag(event: DragEvent, templateId: string) {
  if (saving.value || !event.dataTransfer) {
    event.preventDefault();
    return;
  }
  draggedId.value = templateId;
  dropIndex.value = null;
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", templateId);
}
function showDropPosition(event: DragEvent, index: number) {
  if (!draggedId.value || saving.value) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  const row = (event.currentTarget as HTMLTableRowElement).getBoundingClientRect();
  const boundary = index + (event.clientY >= row.top + row.height / 2 ? 1 : 0);
  const from = templates.value.findIndex(t => t.id === draggedId.value);
  dropIndex.value = boundary === from || boundary === from + 1 ? null : boundary;
}
function leaveTemplateList(event: DragEvent) {
  if (!(event.relatedTarget instanceof Node) || !(event.currentTarget as HTMLElement).contains(event.relatedTarget)) {
    dropIndex.value = null;
  }
}
function dropTemplate(event: DragEvent, index: number) {
  showDropPosition(event, index);
  if (draggedId.value && dropIndex.value !== null) {
    const from = templates.value.findIndex(t => t.id === draggedId.value);
    moveTemplate(from, dropIndex.value > from ? dropIndex.value - 1 : dropIndex.value);
  }
  endDrag();
}
async function changeStatus(event: Event, set: TemplateSet) {
  const input = event.target as HTMLSelectElement;
  const nextStatus = input.value as TemplateSet["status"];
  input.value = set.status;
  if (saving.value || list.isFetching.value) return;
  saving.value = true;
  error.value = "";
  try {
    await templateSetAdmin.updateStatus(set.id, nextStatus);
    cache.setQueriesData<TemplateSetPage>({ queryKey: ["admin", "template-sets"] }, data => data && ({
      ...data,
      items: data.items.map(row => row.id === set.id ? { ...row, status: nextStatus } : row),
    }));
    await cache.invalidateQueries({ queryKey: ["admin"], refetchType: "none" });
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    saving.value = false;
  }
}
async function save() {
  if (saving.value) return;
  saving.value = true;
  error.value = "";
  saved.value = false;
  try {
    const result = await templateSetAdmin.save(
      id.value === "new" ? undefined : id.value,
      {
        ...form,
        tags: tags.value
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      },
    );
    if (templatesChanged.value) {
      for (const template of templates.value) {
        if (!orderChanged.value && !changedStatuses.value.has(template.id)) continue;
        await templateSetAdmin.updateTemplate(template.id, {
          setId: result.id,
          stationeryType: template.stationeryType || "",
          status: template.catalogueStatus || "DRAFT",
          displayOrder: template.displayOrder!,
        });
      }
      orderChanged.value = false;
      changedStatuses.value.clear();
    }
    await cache.invalidateQueries({ queryKey: ["admin"] });
    saved.value = true;
    if (id.value === "new") await router.replace(`/template-sets/${result.id}`);
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    saving.value = false;
  }
}
</script>
<template>
  <PageHeading
    eyebrow="THE SIZZLE ADMINISTRATION"
    :title="
      editing
        ? id === 'new'
          ? 'New template set.'
          : form.name || 'Template set.'
        : 'Restaurant template sets.'
    "
    description="Manage coordinated restaurant collections, their display images and publication."
  />
  <template v-if="!editing">
    <div class="admin-template-import">
      <RouterLink class="btn primary" to="/template-sets/new">New template set</RouterLink>
    </div>
    <div class="toolbar admin-toolbar">
      <label class="search">
        <AppIcon name="search" />
        <input v-model="search" type="search" aria-label="Search template sets" placeholder="Search template sets…" />
      </label>
      <select v-model="status" aria-label="Set status">
        <option value="">All statuses</option>
        <option>DRAFT</option>
        <option>PUBLISHED</option>
        <option>ARCHIVED</option>
      </select>
      <button v-if="search || status" class="btn" @click="search = ''; status = ''">Clear filters</button>
    </div>
    <div class="admin-results-meta">
      <span role="status">{{ list.isFetching.value ? 'Searching…' : `${rows.length} results on this page` }}</span>
      <label>Rows per page <select v-model="limit" aria-label="Rows per page"><option :value="25">25</option><option :value="50">50</option><option :value="100">100</option></select></label>
    </div>
    <p v-if="error" class="page-error" role="alert">{{ error }}</p>
    <p v-if="list.error.value" class="page-error" role="alert">
      {{ list.error.value.message }}
      <button class="btn" @click="list.refetch()">Retry</button>
    </p>
    <div v-else class="admin-table-wrap" :aria-busy="list.isFetching.value">
      <table class="admin-table">
        <caption class="sr-only">Template sets search results</caption>
        <thead><tr><th>Restaurant</th><th>Templates</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>
          <tr v-for="set in rows" :key="set.id">
            <td><div class="admin-record"><span class="admin-thumb"><AppIcon name="grid" /></span><div><strong><RouterLink :to="`/template-sets/${set.id}`">{{ set.name }}</RouterLink></strong><small>{{ set.key }}</small></div></div></td>
            <td>{{ set.templateCount }}</td>
            <td><select :value="set.status" :aria-label="`Status for ${set.name}`" :disabled="saving || list.isFetching.value" @change="changeStatus($event, set)"><option>DRAFT</option><option>PUBLISHED</option><option>ARCHIVED</option></select></td>
            <td><RouterLink class="btn admin-edit" :to="`/template-sets/${set.id}`">Manage set<AppIcon name="chevron" /></RouterLink></td>
          </tr>
          <tr v-if="!rows.length"><td colspan="4" class="empty">{{ list.isFetching.value ? 'Loading results…' : 'No matching records. Try another search or clear your filters.' }}</td></tr>
        </tbody>
      </table>
    </div>
    <nav class="admin-pagination" aria-label="Results pagination">
      <span class="sr-only" role="status">Page {{ page }}</span>
      <button class="btn" :disabled="page === 1 || list.isFetching.value || list.isError.value" @click="page--">Prev</button>
      <template v-for="(number, index) in pageNumbers" :key="`${index}-${number}`">
        <span v-if="number === 'ellipsis'" class="pagination-ellipsis" aria-hidden="true">…</span>
        <button v-else :class="['btn', { 'current-page': number === page }]" :aria-label="`Go to page ${number}`" :aria-current="number === page ? 'page' : undefined" :disabled="list.isFetching.value || list.isError.value" @click="page = number">{{ number }}</button>
      </template>
      <button class="btn" :disabled="page >= totalPages || list.isFetching.value || list.isError.value" @click="page++">Next</button>
    </nav>
    <PageFooter />
  </template>
  <template v-else
    ><RouterLink class="back" to="/template-sets"
      >← All template sets</RouterLink
    >
    <p v-if="detail.isPending.value && id !== 'new'" role="status">
      Loading set…
    </p>
    <p v-else-if="detail.error.value" role="alert">
      {{ detail.error.value.message }}
      <button class="btn" @click="detail.refetch()">Retry</button>
    </p>
    <template v-else
      ><form class="panel set-admin-form" @submit.prevent="save">
        <h2>Restaurant details</h2>
        <p class="muted">
          Choose a suggested restaurant type, cuisine, visual style, or enter
          your own. Cuisine is optional.
        </p>
        <div class="set-admin-fields">
          <label
            >Set key<input
              v-model="form.key"
              required
              maxlength="100"
              pattern="[a-z0-9][a-z0-9-]*" /></label
          ><label
            >Restaurant name<input v-model="form.name" required maxlength="256"
          /></label>
          <AppAutocomplete
            v-model="form.category"
            label="Restaurant type"
            :suggestions="templateSetSuggestions.category"
          />
          <AppAutocomplete
            v-model="form.cuisine"
            label="Cuisine"
            :suggestions="templateSetSuggestions.cuisine"
          />
          <AppAutocomplete
            v-model="form.style"
            label="Style"
            :suggestions="templateSetSuggestions.style"
          />
        </div>
        <label
          >Description<textarea
            v-model="form.description"
            maxlength="4000"
            rows="4"
          /></label
        ><label>Tags (comma separated)<input v-model="tags" /></label
        ><label
          >Display image URL<input
            v-model="form.displayImageUrl"
            placeholder="https://… or /api/v1/document-library/…"
        /></label>
        <p class="muted">
          Use a collection image URL. When empty, the restaurant browser
          displays an overview made from this set’s templates.
        </p>
        <img
          v-if="form.displayImageUrl"
          :src="templateSetDisplayUrl(form.displayImageUrl)"
          alt="Set display image"
          style="max-width: 320px; max-height: 180px; object-fit: contain"
        />
        <div class="set-admin-fields">
          <label
            >Status<select v-model="form.status" aria-label="Status">
              <option>DRAFT</option>
              <option>PUBLISHED</option>
              <option>ARCHIVED</option>
            </select></label
          ><label
            >Featured template<select v-model="form.featuredTemplateId">
              <option value="">First available template</option>
              <option
                v-for="t in detail.data.value?.templates"
                :key="t.id"
                :value="t.id"
              >
                {{ t.name }}
              </option>
            </select></label
          >
        </div>
        <p>
          Customers see published sets containing at least one published, saved
          template.
        </p>
        <p v-if="error" role="alert">{{ error }}</p>
        <p v-if="saved" role="status">Template set saved.</p>
        <button class="btn primary" :disabled="saving">
          {{ saving ? "Saving…" : "Save template set" }}
        </button>
      </form>
      <section v-if="detail.data.value" class="panel">
        <h2>Templates in this set</h2>
        <p>
          Drag templates using the handles. The line shows where the template will be placed.
          Choose each template’s status below. Order and status changes are saved when you click Save template set.
        </p>
        <p v-if="templatesChanged" role="status">Template order or status has unsaved changes.</p>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Reorder</th>
              <th>Template</th>
              <th>Stationery</th>
              <th>Status</th>
              <th>Order</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody @dragleave="leaveTemplateList">
            <tr v-for="(t, index) in templates" :key="t.id" :class="{ 'dragging-template': draggedId === t.id, 'drop-before': dropIndex === index, 'drop-after': index === templates.length - 1 && dropIndex === templates.length }" @dragover="showDropPosition($event, index)" @drop.prevent="dropTemplate($event, index)">
              <td>
                <button type="button" class="btn drag-handle" :draggable="!saving" :disabled="saving" :aria-label="`Drag ${t.name} to reorder`" @dragstart="startDrag($event, t.id)" @dragend="endDrag">⠿</button>
              </td>
              <td><div class="admin-record"><RecordThumbnail kind="templates" :id="t.id" :revision="t.revision" :name="t.name" /><RouterLink :to="`/templates/${t.id}`">{{ t.name }}</RouterLink></div></td>
              <td>{{ stationeryLabel(t.stationeryType || "") }}</td>
              <td><select v-model="t.catalogueStatus" :aria-label="`Status for ${t.name}`" :disabled="saving" @change="changeTemplateStatus(t)"><option>DRAFT</option><option>PUBLISHED</option><option>ARCHIVED</option></select></td>
              <td>{{ t.displayOrder }}</td>
              <td>
                <RouterLink class="btn" :to="`/templates/${t.id}`"
                  >Manage template</RouterLink
                >
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="!templates.length">
          Import templates to this set using its concept key.
        </p>
      </section></template
    ></template
  >
</template>
<style scoped>
.drop-before > td,
.drop-after > td {
  position: relative;
}
.drop-before > td::after,
.drop-after > td::after {
  content: "";
  position: absolute;
  z-index: 1;
  left: 0;
  right: 0;
  height: 3px;
  background: #b54a2a;
  pointer-events: none;
}
.drop-before > td::after {
  top: -2px;
}
.drop-after > td::after {
  bottom: -2px;
}
.drag-handle {
  cursor: grab;
}
.drag-handle:active {
  cursor: grabbing;
}
.dragging-template {
  opacity: 0.5;
}
.set-admin-form {
  margin: 20px 0;
}
.set-admin-form label {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 14px 0;
  font-size: 12px;
}
.set-admin-form input,
.set-admin-form textarea,
.set-admin-form select {
  padding: 10px;
  border: 1px solid #ded9d0;
  border-radius: 5px;
  font: inherit;
  width: 100%;
  background: #fff;
}
.set-admin-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}
.set-admin-form p {
  font-size: 12px;
  line-height: 1.6;
}
@media (max-width: 650px) {
  .set-admin-fields {
    grid-template-columns: 1fr;
  }
}
</style>
