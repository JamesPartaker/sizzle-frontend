<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import { AppIcon } from "@sizzle/ui";
import { recordThumbnailUrl } from "./data";

const props = defineProps<{ kind: "templates" | "designs"; id: string; revision?: number; name: string; preview?: boolean }>();
const source = computed(() => props.revision && props.revision > 0
  ? recordThumbnailUrl(props.kind, props.id, props.revision, props.preview ? 640 : 160)
  : "");
const failedSource = ref("");
</script>

<template>
  <component :is="preview ? 'div' : RouterLink" class="admin-record-thumbnail" :class="{ 'admin-record-preview': preview }" :to="preview ? undefined : `/${kind}/${id}`" :aria-label="preview ? `${name} preview` : `View ${kind === 'templates' ? 'template' : 'design'} ${name}`">
    <img v-if="source && source !== failedSource" :key="source" :src="source" :alt="`Preview of ${name}`" loading="lazy" decoding="async" @error="failedSource = source" />
    <template v-else><AppIcon :name="kind === 'templates' ? 'grid' : 'file'" aria-label="Preview unavailable" /><p v-if="preview">{{ source ? 'Preview unavailable' : 'No saved revision to preview' }}</p></template>
  </component>
</template>

<style scoped>
.admin-record-thumbnail { display: grid; place-items: center; flex: 0 0 64px; width: 64px; height: 80px; overflow: hidden; background: #f7f5f4; color: #aa7256; border: 1px solid var(--line); border-radius: 4px; }
.admin-record-thumbnail img { display: block; width: 100%; height: 100%; object-fit: contain; }
.admin-record-thumbnail svg { width: 20px; height: 20px; }
.admin-record-preview { width: 100%; height: 360px; padding: 16px; box-sizing: border-box; align-content: center; gap: 12px; }
.admin-record-preview img { max-height: 328px; }
.admin-record-preview p { margin: 0; font-size: 14px; }
</style>
