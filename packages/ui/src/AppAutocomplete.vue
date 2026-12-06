<script setup lang="ts">
import { computed, useId } from "vue";
import {
  AutocompleteRoot,
  AutocompleteAnchor,
  AutocompleteInput,
  AutocompleteTrigger,
  AutocompleteContent,
  AutocompletePortal,
  AutocompleteViewport,
  AutocompleteItem,
} from "reka-ui";
const props = defineProps<{
  modelValue: string;
  label: string;
  suggestions: string[];
  placeholder?: string;
}>();
const emit = defineEmits<{ "update:modelValue": [value: string] }>();
const id = useId();
const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
const custom = computed(
  () =>
    props.modelValue.trim() &&
    !props.suggestions.some((v) =>
      normalize(v).includes(normalize(props.modelValue.trim())),
    ),
);
</script>
<template>
  <div class="autocomplete-field">
    <label :for="id">{{ label }}</label>
    <AutocompleteRoot
      :model-value="modelValue"
      open-on-focus
      open-on-click
      @update:model-value="emit('update:modelValue', $event)"
    >
      <AutocompleteAnchor class="autocomplete-anchor">
        <AutocompleteInput
          :id="id"
          :aria-label="label"
          :placeholder="placeholder || 'Search or enter your own…'"
          maxlength="256"
          autocomplete="off"
          class="autocomplete-input"
        />
        <AutocompleteTrigger
          class="autocomplete-trigger"
          :aria-label="`Show suggestions for ${label.toLowerCase()}`"
          ><span aria-hidden="true">⌄</span></AutocompleteTrigger
        >
      </AutocompleteAnchor>
      <AutocompletePortal>
        <AutocompleteContent
          class="autocomplete-content"
          position="popper"
          align="start"
          :side-offset="5"
          :collision-padding="12"
        >
          <div class="autocomplete-heading">{{ label }} suggestions</div>
          <AutocompleteViewport class="autocomplete-options">
            <AutocompleteItem
              v-for="value in suggestions"
              :key="value"
              :value="value"
              class="autocomplete-option"
              ><span>{{ value }}</span
              ><span v-if="value === modelValue" aria-hidden="true"
                >✓</span
              ></AutocompleteItem
            >
            <AutocompleteItem
              v-if="custom"
              :value="modelValue.trim()"
              class="autocomplete-option autocomplete-custom"
              >Use “{{ modelValue.trim() }}”</AutocompleteItem
            >
          </AutocompleteViewport>
          <div class="autocomplete-hint">
            Type a custom value or choose a suggestion.
          </div>
        </AutocompleteContent>
      </AutocompletePortal>
    </AutocompleteRoot>
  </div>
</template>
<!-- Portal content does not retain the parent SFC scope attribute through
     Reka’s rendering wrappers. These component-prefixed styles must be global. -->
<style>
.autocomplete-field {
  min-width: 0;
  margin: 14px 0;
}
.autocomplete-field > label {
  display: block;
  margin: 0 0 7px;
  font-size: 12px;
}
.autocomplete-anchor {
  position: relative;
  display: flex;
  align-items: center;
  border: 1px solid #ded9d0;
  border-radius: 5px;
  background: #fff;
}
.autocomplete-anchor:focus-within {
  outline: 2px solid #795345;
  outline-offset: 2px;
}
.autocomplete-anchor .autocomplete-input {
  width: 100%;
  min-width: 0;
  border: 0;
  padding: 10px 38px 10px 10px;
  background: transparent;
  font: inherit;
  font-size: 12px;
  outline: none;
  border-radius: 5px;
}
.autocomplete-trigger {
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  width: 34px;
  border: 0;
  background: transparent;
  color: #736859;
  cursor: pointer;
  font-size: 20px;
}
.autocomplete-trigger:focus-visible {
  outline: 2px solid #795345;
  border-radius: 4px;
}
.autocomplete-content {
  z-index: 150;
  width: var(--reka-combobox-trigger-width);
  max-height: var(--reka-combobox-content-available-height);
  overflow: hidden;
  border: 1px solid #ded9d0;
  border-radius: 8px;
  background: #fffdf9;
  box-shadow: 0 8px 28px #36291c20;
  font:
    12px/1.5 Arial,
    sans-serif;
  color: #38271c;
}
.autocomplete-heading {
  padding: 10px 12px 6px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.05em;
  color: #736859;
}
.autocomplete-options {
  max-height: 240px;
  overflow-y: auto;
  padding: 4px;
  scrollbar-width: thin;
}
.autocomplete-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 4px;
  cursor: pointer;
  outline: none;
  overflow-wrap: anywhere;
}
.autocomplete-option[data-highlighted] {
  background: #f2e5d9;
  color: #4f3528;
}
.autocomplete-option[data-state="checked"] {
  font-weight: 600;
}
.autocomplete-custom {
  border-top: 1px solid #ded9d0;
  color: #795345;
}
.autocomplete-hint {
  padding: 8px 12px;
  border-top: 1px solid #eee8df;
  font-size: 10px;
  color: #736859;
}
</style>
