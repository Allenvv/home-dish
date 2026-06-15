import { reactive } from 'vue'
import type { Category, Recipe } from '../types'
import { readCachedRecipes } from '../services/openDataSync'

export const categories: Category[] = [
  { id: 'vegetable', name: '清爽素菜', subtitle: '时蔬好味', icon: '叶', color: '#dce8cf' },
  { id: 'meat', name: '家常荤菜', subtitle: '下饭硬菜', icon: '肉', color: '#f2c9b8' },
  { id: 'aquatic', name: '水产鲜味', subtitle: '江河湖海', icon: '鲜', color: '#c9e2e5' },
  { id: 'breakfast', name: '元气早餐', subtitle: '开启一天', icon: '早', color: '#f6dfad' },
  { id: 'staple', name: '主食面点', subtitle: '饱腹满足', icon: '面', color: '#ead5b8' },
  { id: 'soup', name: '汤汤水水', subtitle: '温暖一碗', icon: '汤', color: '#d7dfc7' },
  { id: 'drink', name: '自制饮品', subtitle: '清润解渴', icon: '饮', color: '#d8d8eb' },
  { id: 'condiment', name: '万能酱料', subtitle: '点睛之味', icon: '酱', color: '#eac9a6' },
  { id: 'dessert', name: '甜品小食', subtitle: '一点甜蜜', icon: '甜', color: '#f0cfda' },
  { id: 'semi-finished', name: '备餐半成品', subtitle: '省时省心', icon: '备', color: '#cddfd8' },
]

export const recipes = reactive<Recipe[]>([])
export const recipeDataState = reactive({
  status: 'loading' as 'loading' | 'ready' | 'missing' | 'invalid',
  message: '正在加载开源菜谱数据',
})

function isRecipe(value: unknown): value is Recipe {
  if (!value || typeof value !== 'object') return false
  const recipe = value as Partial<Recipe>
  return Boolean(
    recipe.id
      && recipe.name
      && recipe.category
      && recipe.coverImage
      && recipe.sourceUrl
      && recipe.imageSourceUrl
      && recipe.imageLicense
      && Array.isArray(recipe.ingredients)
      && recipe.ingredients.length
      && Array.isArray(recipe.steps)
      && recipe.steps.length,
  )
}

export async function loadRecipes() {
  try {
    const cachedRecipes = await readCachedRecipes().catch(() => [])
    if (cachedRecipes.length) {
      recipes.splice(0, recipes.length, ...cachedRecipes)
      recipeDataState.status = 'ready'
      recipeDataState.message = `已加载 ${recipes.length} 道开源菜谱`
      return
    }
    const response = await fetch(`${import.meta.env.BASE_URL}data/recipes.json`, { cache: 'no-cache' })
    if (!response.ok) {
      recipeDataState.status = 'missing'
      recipeDataState.message = '尚未生成 HowToCook 开源菜谱数据'
      return
    }
    const generatedRecipes = await response.json() as unknown
    if (!Array.isArray(generatedRecipes)) throw new Error('Recipe payload is not an array')
    const validRecipes = generatedRecipes.filter(isRecipe)
    if (validRecipes.length === 0 || validRecipes.length !== generatedRecipes.length) {
      recipeDataState.status = 'invalid'
      recipeDataState.message = `开源菜谱数据不完整：当前 ${validRecipes.length} 道，请重新同步`
      return
    }
    recipes.splice(0, recipes.length, ...validRecipes)
    recipeDataState.status = 'ready'
    recipeDataState.message = `已加载 ${recipes.length} 道开源菜谱`
  } catch {
    recipeDataState.status = 'missing'
    recipeDataState.message = '尚未同步开源菜谱数据'
  }
}

export const categoryMap = Object.fromEntries(
  categories.map((category) => [category.id, category]),
) as Record<string, Category>
