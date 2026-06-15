<script setup lang="ts">
import { computed } from 'vue'
import { Calendar, Delete, Refresh, Setting, Star } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import RecipeCard from '../components/RecipeCard.vue'
import EmptyState from '../components/EmptyState.vue'
import { recipes } from '../data/recipes'
import { useAppStore } from '../stores/app'
import type { MealHistory } from '../types'

const store = useAppStore()
const historyGroups = computed(() => {
  const groups = new Map<string, MealHistory[]>()
  store.history.forEach((record) => {
    const date = new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(record.createdAt))
    groups.set(date, [...(groups.get(date) ?? []), record])
  })
  return [...groups.entries()]
})

function recipeName(recipeId: string) {
  return recipes.find((recipe) => recipe.id === recipeId)?.name ?? '未知菜品'
}

function restoreMenu(historyId: string) {
  store.restoreHistory(historyId)
  ElMessage.success('菜单已恢复到点菜区')
}

async function clearData() {
  try {
    await ElMessageBox.confirm('将清除收藏、点菜区、点菜历史和浏览记录，是否继续？', '清除本地数据', { type: 'warning' })
    store.clearAll()
    ElMessage.success('本地数据已清除')
  } catch {
    // Closing the confirmation keeps local data unchanged.
  }
}
</script>

<template>
  <div class="page profile-page">
    <section class="profile-hero">
      <div class="profile-mark">家</div>
      <div><span>我的厨房</span><h1>把喜欢的味道留在这里</h1><p>所有数据只保存在这台设备上。</p></div>
    </section>

    <section class="settings-card">
      <div><el-icon><Setting /></el-icon><span><strong>默认用餐人数</strong><small>新加入菜品时自动使用</small></span></div>
      <el-select v-model="store.defaultServings" aria-label="默认用餐人数">
        <el-option v-for="count in 10" :key="count" :label="`${count} 人`" :value="count" />
      </el-select>
    </section>

    <section class="section-block">
      <div class="section-heading"><div><span>我的收藏</span><h2><el-icon><Star /></el-icon> {{ store.favoriteRecipes.length }} 道常做菜</h2></div></div>
      <div v-if="store.favoriteRecipes.length" class="recipe-grid compact-grid">
        <RecipeCard v-for="recipe in store.favoriteRecipes" :key="recipe.id" :recipe="recipe" compact />
      </div>
      <EmptyState v-else title="还没有收藏" description="在菜谱卡片上点亮星标，常做菜就会出现在这里。" />
    </section>

    <section class="section-block">
      <div class="section-heading">
        <div><span>点菜记录</span><h2><el-icon><Calendar /></el-icon> 最近的家庭菜单</h2></div>
      </div>
      <div v-if="historyGroups.length" class="history-groups">
        <div v-for="[date, records] in historyGroups" :key="date" class="history-group">
          <h3>{{ date }}</h3>
          <article v-for="record in records" :key="record.id">
            <div>
              <strong>{{ new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' }).format(new Date(record.createdAt)) }}</strong>
              <p>{{ record.items.map((item) => `${recipeName(item.recipeId)} · ${item.servings}人`).join(' / ') }}</p>
            </div>
            <div class="history-actions">
              <button type="button" @click="restoreMenu(record.id)"><el-icon><Refresh /></el-icon> 再吃一次</button>
              <button type="button" aria-label="删除历史记录" @click="store.removeHistory(record.id)"><el-icon><Delete /></el-icon></button>
            </div>
          </article>
        </div>
      </div>
      <EmptyState v-else title="还没有点菜记录" description="在点菜区完成一桌菜单后点击“存档”，记录会按日期保存在这里。" />
    </section>

    <section class="data-card">
      <div><strong>本地数据</strong><p>{{ store.favorites.length }} 个收藏 · {{ store.history.length }} 次点菜 · {{ store.planner.length }} 道已选菜</p></div>
      <button type="button" @click="clearData"><el-icon><Delete /></el-icon> 清除数据</button>
    </section>
  </div>
</template>
