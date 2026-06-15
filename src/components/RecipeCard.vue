<script setup lang="ts">
import { Clock, Star, StarFilled } from '@element-plus/icons-vue'
import { categoryMap } from '../data/recipes'
import { useAppStore } from '../stores/app'
import type { Recipe } from '../types'

defineProps<{ recipe: Recipe; compact?: boolean }>()
const store = useAppStore()
</script>

<template>
  <article class="recipe-card" :class="{ compact }" @click="$router.push(`/recipe/${recipe.id}`)">
    <div class="recipe-visual">
      <img :src="recipe.coverImage" :alt="`${recipe.name}成品图`" loading="lazy" />
      <button
        class="favorite-button"
        type="button"
        :aria-label="store.favorites.includes(recipe.id) ? '取消收藏' : '收藏'"
        @click.stop="store.toggleFavorite(recipe.id)"
      >
        <el-icon><StarFilled v-if="store.favorites.includes(recipe.id)" /><Star v-else /></el-icon>
      </button>
    </div>
    <div class="recipe-copy">
      <div class="eyebrow">{{ categoryMap[recipe.category].name }}</div>
      <h3>{{ recipe.name }}</h3>
      <p v-if="!compact">{{ recipe.description }}</p>
      <div class="recipe-meta">
        <span><el-icon><Clock /></el-icon>{{ recipe.duration }} 分钟</span>
        <span>{{ recipe.difficulty }}</span>
      </div>
    </div>
  </article>
</template>
