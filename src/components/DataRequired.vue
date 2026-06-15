<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Document, Download, Picture, Refresh } from '@element-plus/icons-vue'
import { recipeDataState, recipes } from '../data/recipes'
import { syncOpenRecipes } from '../services/openDataSync'

const syncing = ref(false)
const progress = ref(0)
const progressText = ref('')
const syncError = ref('')

async function syncRecipes() {
  if (syncing.value) return
  syncing.value = true
  syncError.value = ''
  try {
    const synced = await syncOpenRecipes(({ current, total, message }) => {
      progress.value = Math.round(current / total * 100)
      progressText.value = message
    })
    recipes.splice(0, recipes.length, ...synced)
    recipeDataState.status = 'ready'
    recipeDataState.message = `已加载 ${synced.length} 道开源菜谱`
  } catch (error) {
    syncError.value = error instanceof Error ? error.message : '同步失败，请检查网络后重试'
  } finally {
    syncing.value = false
  }
}

onMounted(() => {
  if (recipeDataState.status !== 'loading') void syncRecipes()
})
</script>

<template>
  <section class="data-required">
    <div class="data-required-art">
      <el-icon><Picture /></el-icon>
      <span></span>
    </div>
    <p>OPEN SOURCE RECIPE DATA</p>
    <h1>{{ recipeDataState.message }}</h1>
    <p class="data-required-copy">本项目不使用 mock 菜品。正在同步 HowToCook 中包含真实成品图的开源菜谱。</p>
    <button class="primary-button data-sync-button" type="button" :disabled="syncing" @click="syncRecipes">
      <el-icon><Refresh v-if="syncing" /><Download v-else /></el-icon>
      {{ syncing ? '正在同步开源菜谱' : '在线同步开源菜谱' }}
    </button>
    <el-progress v-if="syncing" class="data-sync-progress" :percentage="progress" :stroke-width="8" />
    <p v-if="progressText" class="data-sync-message">{{ progressText }}</p>
    <p v-if="syncError" class="data-sync-error">{{ syncError }}</p>
    <code>也可运行：npm run data:sync</code>
    <a href="https://howtocook.aiursoft.com/Recipes/Index" target="_blank" rel="noreferrer">
      <el-icon><Document /></el-icon> 查看 HowToCook 数据源
    </a>
  </section>
</template>
