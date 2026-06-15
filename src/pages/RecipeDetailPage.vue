<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ArrowLeft, Check, Dish, Star, StarFilled } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'
import ServingSelector from '../components/ServingSelector.vue'
import { categoryMap, recipes } from '../data/recipes'
import { useAppStore } from '../stores/app'

const route = useRoute()
const router = useRouter()
const store = useAppStore()
const recipe = computed(() => recipes.find((item) => item.id === route.params.id))
const servings = ref(store.defaultServings)
const completedSteps = ref<number[]>([])

onMounted(() => {
  if (recipe.value) store.addRecent(recipe.value.id)
})

function scaled(amount: number) {
  const value = amount * servings.value / 2
  return Number.isInteger(value) ? value : Number(value.toFixed(1))
}

function toggleStep(index: number) {
  completedSteps.value = completedSteps.value.includes(index)
    ? completedSteps.value.filter((step) => step !== index)
    : [...completedSteps.value, index]
}

function addToPlanner() {
  if (!recipe.value) return
  store.addToPlanner(recipe.value.id, servings.value)
  ElMessage.success(`已将 ${recipe.value.name} 加入点菜区`)
}
</script>

<template>
  <div v-if="recipe" class="recipe-detail">
    <div class="detail-cover">
      <img class="detail-cover-image" :src="recipe.coverImage" :alt="`${recipe.name}成品图`" />
      <div class="detail-cover-shade"></div>
      <button class="cover-back" type="button" @click="router.back()"><el-icon><ArrowLeft /></el-icon></button>
      <button class="cover-favorite" type="button" @click="store.toggleFavorite(recipe.id)">
        <el-icon><StarFilled v-if="store.favorites.includes(recipe.id)" /><Star v-else /></el-icon>
      </button>
      <div class="cover-copy">
        <span>{{ categoryMap[recipe.category].name }}</span>
        <h1>{{ recipe.name }}</h1>
        <p>{{ recipe.description }}</p>
        <div><b>{{ recipe.duration }}</b> 分钟 <i></i> {{ recipe.difficulty }}</div>
      </div>
    </div>

    <div class="detail-body">
      <section class="ingredients-panel">
        <div class="panel-heading">
          <div><span>备料清单</span><h2>按人数准备食材</h2></div>
          <ServingSelector v-model="servings" />
        </div>
        <div class="ingredients-grid">
          <div v-for="ingredient in recipe.ingredients" :key="`${ingredient.name}-${ingredient.unit}`">
            <span>{{ ingredient.type === 'main' ? '主' : ingredient.type === 'auxiliary' ? '辅' : '味' }}</span>
            <strong>{{ ingredient.name }}</strong>
            <b>{{ scaled(ingredient.baseAmount) }} <small>{{ ingredient.unit }}</small></b>
          </div>
        </div>
      </section>

      <section class="steps-panel">
        <div class="panel-heading"><div><span>开始下厨</span><h2>跟着步骤慢慢来</h2></div><small>{{ completedSteps.length }}/{{ recipe.steps.length }} 已完成</small></div>
        <button
          v-for="(step, index) in recipe.steps"
          :key="step"
          class="step-row"
          :class="{ complete: completedSteps.includes(index) }"
          type="button"
          @click="toggleStep(index)"
        >
          <i><el-icon v-if="completedSteps.includes(index)"><Check /></el-icon><template v-else>{{ String(index + 1).padStart(2, '0') }}</template></i>
          <p>{{ step }}</p>
        </button>
      </section>

      <aside class="tips-panel"><strong>厨房小贴士</strong><p v-for="tip in recipe.tips" :key="tip">{{ tip }}</p></aside>
      <aside class="source-panel">
        <strong>开源数据出处</strong>
        <a :href="recipe.sourceUrl" target="_blank" rel="noreferrer">菜谱：HowToCook</a>
        <a :href="recipe.imageSourceUrl" target="_blank" rel="noreferrer">
          图片来源 · {{ recipe.imageLicense }}<template v-if="recipe.imageAuthor"> · {{ recipe.imageAuthor }}</template>
        </a>
      </aside>
    </div>

    <div class="detail-action">
      <button class="primary-button" type="button" @click="addToPlanner"><el-icon><Dish /></el-icon> 加入点菜区 · {{ servings }} 人份</button>
    </div>
  </div>
</template>
