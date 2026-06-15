<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, Collection, Dish, Search, User } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import RecipeCard from '../components/RecipeCard.vue'
import { categories, recipes } from '../data/recipes'
import { useAppStore } from '../stores/app'

const router = useRouter()
const store = useAppStore()
const keyword = ref('')
const recommendations = computed(() => {
  const dateKey = new Date().toISOString().slice(0, 10)
  let seed = [...dateKey].reduce((total, character) => total + character.charCodeAt(0), 0)
  return [...recipes]
    .map((recipe) => {
      seed = (seed * 9301 + 49297) % 233280
      return { recipe, order: seed / 233280 }
    })
    .sort((left, right) => left.order - right.order)
    .slice(0, 4)
    .map(({ recipe }) => recipe)
})
const results = computed(() => {
  const value = keyword.value.trim().toLowerCase()
  return value ? recipes.filter((recipe) => recipe.name.toLowerCase().includes(value)) : []
})
const recentRecipes = computed(() => store.recent.map((id) => recipes.find((recipe) => recipe.id === id)).filter(Boolean))
</script>

<template>
  <div class="page home-page">
    <section class="hero">
      <div class="hero-copy">
        <p class="date-label">今日家宴 · 认真吃饭</p>
        <h1>今晚，<br /><em>想吃点什么？</em></h1>
        <p>从家常味里找灵感，按人数备好每一份食材。</p>
        <label class="search-box">
          <el-icon><Search /></el-icon>
          <input v-model="keyword" type="search" placeholder="搜索菜名，比如番茄炒蛋" />
        </label>
      </div>
      <div class="hero-art" aria-hidden="true">
        <span class="steam one"></span><span class="steam two"></span>
        <div class="plate"><div class="food"></div></div>
        <small>一家人的<br />晚餐计划</small>
      </div>
    </section>

    <section v-if="keyword" class="section-block">
      <div class="section-heading"><div><span>搜索结果</span><h2>找到 {{ results.length }} 道菜</h2></div></div>
      <div v-if="results.length" class="recipe-grid">
        <RecipeCard v-for="recipe in results" :key="recipe.id" :recipe="recipe" />
      </div>
      <p v-else class="inline-empty">没有找到相关菜品，换个关键词试试。</p>
    </section>

    <template v-else>
      <section class="quick-links" aria-label="快捷入口">
        <button type="button" @click="router.push('/categories')">
          <el-icon><Collection /></el-icon><span><small>浏览全部</small><strong>按分类找菜</strong></span><b>→</b>
        </button>
        <button type="button" @click="router.push('/planner')">
          <el-icon><Dish /></el-icon><span><small>{{ store.plannerCount }} 道已选</small><strong>查看点菜区</strong></span><b>→</b>
        </button>
        <button type="button" @click="router.push('/profile')">
          <el-icon><User /></el-icon><span><small>{{ store.favorites.length }} 个收藏</small><strong>进入我的厨房</strong></span><b>→</b>
        </button>
      </section>

      <section class="section-block">
        <div class="section-heading">
          <div><span>今日推荐</span><h2>不费心，也能吃得好</h2></div>
          <button type="button" @click="router.push('/categories')">全部菜谱 <el-icon><ArrowRight /></el-icon></button>
        </div>
        <div class="recipe-grid featured-grid">
          <RecipeCard v-for="recipe in recommendations" :key="recipe.id" :recipe="recipe" />
        </div>
      </section>

      <section class="section-block">
        <div class="section-heading"><div><span>按口味找</span><h2>今天想吃哪一类？</h2></div></div>
        <div class="category-strip">
          <button v-for="category in categories.slice(0, 6)" :key="category.id" type="button" @click="router.push(`/category/${category.id}`)">
            <i :style="{ background: category.color }">{{ category.icon }}</i>
            <strong>{{ category.name }}</strong>
            <small>{{ category.subtitle }}</small>
          </button>
        </div>
      </section>

      <section v-if="recentRecipes.length" class="section-block">
        <div class="section-heading"><div><span>最近看过</span><h2>接着上次的灵感</h2></div></div>
        <div class="recipe-grid compact-grid">
          <RecipeCard v-for="recipe in recentRecipes" :key="recipe!.id" :recipe="recipe!" compact />
        </div>
      </section>
    </template>
  </div>
</template>
