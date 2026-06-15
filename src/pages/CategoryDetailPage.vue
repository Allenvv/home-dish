<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeft } from '@element-plus/icons-vue'
import { useRoute, useRouter } from 'vue-router'
import RecipeCard from '../components/RecipeCard.vue'
import { categoryMap, recipes } from '../data/recipes'

const route = useRoute()
const router = useRouter()
const category = computed(() => categoryMap[String(route.params.id)])
const filteredRecipes = computed(() => recipes.filter((recipe) => recipe.category === route.params.id))
</script>

<template>
  <div v-if="category" class="page">
    <button class="back-button" type="button" @click="router.back()"><el-icon><ArrowLeft /></el-icon> 返回</button>
    <header class="category-hero" :style="{ background: category.color }">
      <span>{{ category.icon }}</span>
      <div><small>{{ category.subtitle }}</small><h1>{{ category.name }}</h1><p>共 {{ filteredRecipes.length }} 道家庭菜谱</p></div>
    </header>
    <div class="recipe-grid">
      <RecipeCard v-for="recipe in filteredRecipes" :key="recipe.id" :recipe="recipe" />
    </div>
  </div>
</template>
