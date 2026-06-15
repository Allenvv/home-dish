import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { recipes } from '../data/recipes'
import type { MealHistory, PlannerItem } from '../types'
import { loadStored, saveStored } from '../utils/storage'

export const useAppStore = defineStore('app', () => {
  const planner = ref<PlannerItem[]>(loadStored('meal-planner:planner', []))
  const favorites = ref<string[]>(loadStored('meal-planner:favorites', []))
  const recent = ref<string[]>(loadStored('meal-planner:recent', []))
  const history = ref<MealHistory[]>(loadStored('meal-planner:history', []))
  const defaultServings = ref(loadStored('meal-planner:servings', 2))

  watch(planner, (value) => saveStored('meal-planner:planner', value), { deep: true })
  watch(favorites, (value) => saveStored('meal-planner:favorites', value), { deep: true })
  watch(recent, (value) => saveStored('meal-planner:recent', value), { deep: true })
  watch(history, (value) => saveStored('meal-planner:history', value), { deep: true })
  watch(defaultServings, (value) => saveStored('meal-planner:servings', value))

  const plannerCount = computed(() => planner.value.length)
  const favoriteRecipes = computed(() => recipes.filter((recipe) => favorites.value.includes(recipe.id)))

  function toggleFavorite(recipeId: string) {
    favorites.value = favorites.value.includes(recipeId)
      ? favorites.value.filter((id) => id !== recipeId)
      : [recipeId, ...favorites.value]
  }

  function addToPlanner(recipeId: string, servings = defaultServings.value) {
    const existing = planner.value.find((item) => item.recipeId === recipeId)
    if (existing) {
      existing.servings = servings
      return
    }
    planner.value.push({ recipeId, servings })
  }

  function removeFromPlanner(recipeId: string) {
    planner.value = planner.value.filter((item) => item.recipeId !== recipeId)
  }

  function clearPlanner() {
    planner.value = []
  }

  function updateServings(recipeId: string, servings: number) {
    const item = planner.value.find((entry) => entry.recipeId === recipeId)
    if (item) item.servings = servings
  }

  function addRecent(recipeId: string) {
    recent.value = [recipeId, ...recent.value.filter((id) => id !== recipeId)].slice(0, 6)
  }

  function saveCurrentMenu() {
    if (!planner.value.length) return false
    history.value.unshift({
      id: `${Date.now()}`,
      createdAt: new Date().toISOString(),
      items: planner.value.map((item) => ({ ...item })),
    })
    history.value = history.value.slice(0, 30)
    return true
  }

  function restoreHistory(historyId: string) {
    const record = history.value.find((item) => item.id === historyId)
    if (record) planner.value = record.items.map((item) => ({ ...item }))
  }

  function removeHistory(historyId: string) {
    history.value = history.value.filter((item) => item.id !== historyId)
  }

  function clearAll() {
    planner.value = []
    favorites.value = []
    recent.value = []
    history.value = []
    defaultServings.value = 2
  }

  return {
    planner,
    favorites,
    recent,
    history,
    defaultServings,
    plannerCount,
    favoriteRecipes,
    toggleFavorite,
    addToPlanner,
    removeFromPlanner,
    clearPlanner,
    updateServings,
    addRecent,
    saveCurrentMenu,
    restoreHistory,
    removeHistory,
    clearAll,
  }
})
