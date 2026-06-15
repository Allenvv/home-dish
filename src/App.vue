<script setup lang="ts">
import AppLayout from './components/AppLayout.vue'
import DataRequired from './components/DataRequired.vue'
import { recipeDataState } from './data/recipes'
</script>

<template>
  <AppLayout v-if="recipeDataState.status === 'ready'" />
  <DataRequired v-else />
</template>
