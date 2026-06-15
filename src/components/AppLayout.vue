<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Collection, Dish, House, User } from '@element-plus/icons-vue'
import { useAppStore } from '../stores/app'

const route = useRoute()
const router = useRouter()
const store = useAppStore()
const activeTab = computed(() => String(route.meta.tab ?? ''))

const tabs = [
  { id: 'home', label: '首页', path: '/', icon: House },
  { id: 'categories', label: '分类', path: '/categories', icon: Collection },
  { id: 'planner', label: '点菜区', path: '/planner', icon: Dish },
  { id: 'profile', label: '我的', path: '/profile', icon: User },
]
</script>

<template>
  <div class="app-shell">
    <header class="desktop-header">
      <button class="brand" type="button" @click="router.push('/')">
        <span class="brand-mark">家</span>
        <span><strong>家宴</strong><small>今天，好好吃饭</small></span>
      </button>
      <nav>
        <button
          v-for="tab in tabs"
          :key="tab.id"
          :class="{ active: activeTab === tab.id }"
          type="button"
          @click="router.push(tab.path)"
        >
          {{ tab.label }}
          <span v-if="tab.id === 'planner' && store.plannerCount" class="count">{{ store.plannerCount }}</span>
        </button>
      </nav>
    </header>

    <main>
      <RouterView />
    </main>

    <nav class="tabbar" aria-label="主导航">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        :class="{ active: activeTab === tab.id }"
        type="button"
        @click="router.push(tab.path)"
      >
        <span class="tab-icon">
          <el-icon :size="21"><component :is="tab.icon" /></el-icon>
          <i v-if="tab.id === 'planner' && store.plannerCount">{{ store.plannerCount }}</i>
        </span>
        {{ tab.label }}
      </button>
    </nav>
  </div>
</template>
