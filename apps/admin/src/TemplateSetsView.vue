<script setup lang="ts">
import { AppAutocomplete } from "@sizzle/ui";
import { templateSetSuggestions } from "./templateSetSuggestions";
import { computed, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { stationeryLabel, type TemplateSet } from "@sizzle/schemas";
import PageHeading from "../../restaurant/src/components/PageHeading.vue";
import { templateSetAdmin, templateSetDisplayUrl } from "./data";
const route = useRoute(),
  router = useRouter(),
  cache = useQueryClient();
const id = computed(() => String(route.params.id || ""));
const editing = computed(() => !!id.value);
const search = ref(""),
  page = ref(1),
  status = ref("");
watch([search, status], () => {
  page.value = 1;
});
const list = useQuery({
  queryKey: computed(() => [
    "admin",
    "template-sets",
    search.value,
    status.value,
    page.value,
  ]),
  enabled: computed(() => !editing.value),
  queryFn: () =>
    templateSetAdmin.list({
      q: search.value,
      status: status.value,
      page: page.value,
      limit: 25,
    }),
});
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
watch(
  detail.data,
  (value) => {
    if (value) {
      const { id: _id, templates: _templates, ...metadata } = value;
      Object.assign(form, metadata);
      tags.value = value.tags.join(", ");
    }
  },
  { immediate: true },
);
async function save() {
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
    await cache.invalidateQueries({ queryKey: ["admin", "template-sets"] });
    await cache.invalidateQueries({
      queryKey: ["admin", "template-set", result.id],
    });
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
    eyebrow="THE SIZZLE LIBRARY"
    :title="
      editing
        ? id === 'new'
          ? 'New template set.'
          : form.name || 'Template set.'
        : 'Restaurant template sets.'
    "
    description="Manage coordinated restaurant collections, their display images and publication."
  />
  <template v-if="!editing"
    ><div class="toolbar">
      <label class="search"
        ><input
          v-model="search"
          type="search"
          aria-label="Search template sets"
          placeholder="Search template sets…" /></label
      ><select v-model="status" aria-label="Set status">
        <option value="">All statuses</option>
        <option>DRAFT</option>
        <option>PUBLISHED</option>
        <option>ARCHIVED</option></select
      ><RouterLink class="btn primary" to="/template-sets/new"
        >New template set</RouterLink
      >
    </div>
    <p v-if="list.isPending.value" role="status">Loading sets…</p>
    <p v-else-if="list.error.value" role="alert">
      {{ list.error.value.message }}
      <button class="btn" @click="list.refetch()">Retry</button>
    </p>
    <div v-else class="panel">
      <p>{{ list.data.value?.totalItems }} template sets</p>
      <table class="admin-table">
        <thead>
          <tr>
            <th>Restaurant</th>
            <th>Templates</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="set in list.data.value?.items" :key="set.id">
            <td>
              {{ set.name }}<small>{{ set.key }}</small>
            </td>
            <td>{{ set.templateCount }}</td>
            <td>{{ set.status }}</td>
            <td>
              <RouterLink class="btn" :to="`/template-sets/${set.id}`"
                >Manage set</RouterLink
              >
            </td>
          </tr>
        </tbody>
      </table>
      <div class="set-pagination">
        <button class="btn" :disabled="page === 1" @click="page--">
          Previous</button
        ><span>Page {{ page }}</span
        ><button
          class="btn"
          :disabled="page * 25 >= (list.data.value?.totalItems || 0)"
          @click="page++"
        >
          Next
        </button>
      </div>
    </div></template
  >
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
          Open a template to change its stationery type, status, set or display
          order.
        </p>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Template</th>
              <th>Stationery</th>
              <th>Status / order</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in detail.data.value.templates" :key="t.id">
              <td>{{ t.name }}</td>
              <td>{{ stationeryLabel(t.stationeryType || "") }}</td>
              <td>{{ t.catalogueStatus }} · {{ t.displayOrder }}</td>
              <td>
                <RouterLink class="btn" :to="`/templates/${t.id}`"
                  >Manage template</RouterLink
                >
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="!detail.data.value.templates.length">
          Import templates to this set using its concept key.
        </p>
      </section></template
    ></template
  >
</template>
<style scoped>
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
.admin-table small {
  display: block;
}
@media (max-width: 650px) {
  .set-admin-fields {
    grid-template-columns: 1fr;
  }
}
</style>
