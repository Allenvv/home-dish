<script setup lang="ts">
import { computed } from 'vue'
import { Check, Delete, DocumentCopy } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import EmptyState from '../components/EmptyState.vue'
import ServingSelector from '../components/ServingSelector.vue'
import { recipes } from '../data/recipes'
import { useAppStore } from '../stores/app'

const router = useRouter()
const store = useAppStore()
const selectedRecipes = computed(() => store.planner.map((item) => ({
  item,
  recipe: recipes.find((recipe) => recipe.id === item.recipeId)!,
})).filter((entry) => entry.recipe))

const mergedIngredients = computed(() => {
  const merged = new Map<string, { name: string; amount: number; unit: string }>()
  selectedRecipes.value.forEach(({ item, recipe }) => {
    recipe.ingredients.forEach((ingredient) => {
      const key = `${ingredient.name}-${ingredient.unit}`
      const amount = ingredient.baseAmount * item.servings / 2
      const current = merged.get(key)
      merged.set(key, {
        name: ingredient.name,
        unit: ingredient.unit,
        amount: (current?.amount ?? 0) + amount,
      })
    })
  })
  return [...merged.values()]
})

async function copyList() {
  const text = ['今日买菜清单', ...mergedIngredients.value.map((item) => `- ${item.name} ${Number(item.amount.toFixed(1))}${item.unit}`)].join('\n')
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('买菜清单已复制')
  } catch {
    ElMessage.error('浏览器未允许复制，请稍后重试')
  }
}

function saveMenu() {
  if (store.saveCurrentMenu()) ElMessage.success('本次菜单已保存到历史记录')
}

async function clearMenu() {
  try {
    await ElMessageBox.confirm('确定清空当前点菜区吗？已保存的历史记录不会受到影响。', '清空菜单', { type: 'warning' })
    store.clearPlanner()
    ElMessage.success('点菜区已清空')
  } catch {
    // Closing the confirmation keeps the current menu unchanged.
  }
}
</script>

<template>
  <div class="page planner-page">
    <header class="page-title">
      <span>今日菜单</span>
      <h1>一家人的点菜区</h1>
      <p>每道菜可以单独调整人数，采购量会自动合并计算。</p>
    </header>

    <EmptyState
      v-if="!selectedRecipes.length"
      title="今天还没点菜"
      description="去逛逛分类，把想吃的菜加进来。"
      action="去选菜"
      @action="router.push('/categories')"
    />

    <div v-else class="planner-layout">
      <section class="selected-list">
        <div class="section-heading">
          <div><span>已选菜品</span><h2>{{ selectedRecipes.length }} 道菜</h2></div>
          <button type="button" @click="clearMenu"><el-icon><Delete /></el-icon> 清空</button>
        </div>
        <article v-for="{ item, recipe } in selectedRecipes" :key="recipe.id">
          <button class="mini-visual" type="button" @click="router.push(`/recipe/${recipe.id}`)">
            <img :src="recipe.coverImage" :alt="`${recipe.name}成品图`" />
          </button>
          <div><h3>{{ recipe.name }}</h3><p>{{ recipe.duration }} 分钟 · {{ recipe.difficulty }}</p></div>
          <ServingSelector :model-value="item.servings" @update:model-value="store.updateServings(recipe.id, $event)" />
          <button class="delete-button" type="button" aria-label="移除菜品" @click="store.removeFromPlanner(recipe.id)"><el-icon><Delete /></el-icon></button>
        </article>
      </section>

      <aside class="shopping-list">
        <div class="list-top">
          <div><span>SHOPPING LIST</span><h2>买菜清单</h2></div>
          <div class="list-actions">
            <button type="button" @click="saveMenu"><el-icon><Check /></el-icon> 存档</button>
            <button type="button" @click="copyList"><el-icon><DocumentCopy /></el-icon> 复制</button>
          </div>
        </div>
        <div class="list-lines">
          <label v-for="item in mergedIngredients" :key="`${item.name}-${item.unit}`">
            <input type="checkbox" />
            <span>{{ item.name }}</span>
            <b>{{ Number(item.amount.toFixed(1)) }}{{ item.unit }}</b>
          </label>
        </div>
        <p>共 {{ mergedIngredients.length }} 种食材 · 按当前人数计算</p>
      </aside>
    </div>
  </div>
</template>
