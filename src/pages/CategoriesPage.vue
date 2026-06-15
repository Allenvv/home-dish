<script setup lang="ts">
import { useRouter } from 'vue-router'
import { categories, recipes } from '../data/recipes'

const router = useRouter()
</script>

<template>
  <div class="page">
    <header class="page-title">
      <span>所有风味</span>
      <h1>按分类找菜</h1>
      <p>从十种常用餐桌场景里，快速找到今天的那道菜。</p>
    </header>
    <div class="categories-grid">
      <button
        v-for="(category, index) in categories"
        :key="category.id"
        type="button"
        :style="{ '--category-color': category.color }"
        @click="router.push(`/category/${category.id}`)"
      >
        <span class="category-index">{{ String(index + 1).padStart(2, '0') }}</span>
        <i>{{ category.icon }}</i>
        <div><h2>{{ category.name }}</h2><p>{{ category.subtitle }} · {{ recipes.filter((recipe) => recipe.category === category.id).length }} 道</p></div>
        <b>→</b>
      </button>
    </div>
  </div>
</template>
