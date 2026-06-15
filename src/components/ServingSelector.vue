<script setup lang="ts">
const model = defineModel<number>({ required: true })

function change(delta: number) {
  model.value = Math.min(10, Math.max(1, model.value + delta))
}
</script>

<template>
  <div class="serving-selector" aria-label="用餐人数">
    <button type="button" :disabled="model <= 1" @click="change(-1)">−</button>
    <strong>{{ model }}<small> 人份</small></strong>
    <button type="button" :disabled="model >= 10" @click="change(1)">+</button>
  </div>
</template>
