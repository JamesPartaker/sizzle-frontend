<script setup lang="ts">
import { computed, ref } from "vue";
import { AppIcon } from "@sizzle/ui";
import { recordThumbnailUrl } from "./data";

const props = defineProps<{ kind: "templates" | "designs"; id: string; revision?: number; name: string }>();
const source = computed(() => props.revision && props.revision > 0
  ? recordThumbnailUrl(props.kind, props.id, props.revision)
  : "");
const failedSource = ref("");
</script>

<template>
  <RouterLink class="admin-record-thumbnail" :to="`/${kind}/${id}`" :aria-label="`View ${kind === 'templates' ? 'template' : 'design'} ${name}`">
    <img v-if="source && source !== failedSource" :key="source" :src="source" :alt="`Preview of ${name}`" loading="lazy" decoding="async" @error="failedSource = source" />
    <AppIcon v-else :name="kind === 'templates' ? 'grid' : 'file'" aria-label="Preview unavailable" />
  </RouterLink>
</template>

<style scoped>
.admin-record-thumbnail { display: grid; place-items: center; flex: 0 0 64px; width: 64px; height: 80px; overflow: hidden; background: #f7f5f4; color: #aa7256; border: 1px solid var(--line); border-radius: 4px; }
.admin-record-thumbnail img { display: block; width: 100%; height: 100%; object-fit: contain; }
.admin-record-thumbnail svg { width: 20px; height: 20px; }
</style>
