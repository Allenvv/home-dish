import type { CategoryId, Ingredient, Recipe } from '../types'

const viewerOrigin = 'https://howtocook.aiursoft.com'
const viewerRoot = import.meta.env.DEV ? '/open-data/viewer' : viewerOrigin
const cacheDatabase = 'meal-planner-open-data'
const cacheStore = 'recipes'
const minimumRecipeCount = 150

interface SyncProgress {
  current: number
  total: number
  message: string
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(cacheDatabase, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(cacheStore)) {
        request.result.createObjectStore(cacheStore)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function readCachedRecipes() {
  const database = await openDatabase()
  return new Promise<Recipe[]>((resolve, reject) => {
    const request = database.transaction(cacheStore).objectStore(cacheStore).get('current')
    request.onsuccess = () => resolve((request.result as Recipe[] | undefined) ?? [])
    request.onerror = () => reject(request.error)
  })
}

async function writeCachedRecipes(recipes: Recipe[]) {
  const database = await openDatabase()
  return new Promise<void>((resolve, reject) => {
    const request = database.transaction(cacheStore, 'readwrite').objectStore(cacheStore).put(recipes, 'current')
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

function parseDocument(html: string) {
  return new DOMParser().parseFromString(html, 'text/html')
}

function sectionItems(document: Document, headingPatterns: RegExp[]) {
  const heading = [...document.querySelectorAll('h2')]
    .find((item) => headingPatterns.some((pattern) => pattern.test(item.textContent ?? '')))
  if (!heading) return []
  const items: string[] = []
  let node = heading.nextElementSibling
  while (node && node.tagName !== 'H2') {
    if (node.matches('li')) items.push(node.textContent?.trim() ?? '')
    node.querySelectorAll('li').forEach((item) => items.push(item.textContent?.trim() ?? ''))
    node = node.nextElementSibling
  }
  return items.filter(Boolean)
}

function normalizeUnit(unit = '适量') {
  return ({
    克: 'g',
    千克: 'kg',
    公斤: 'kg',
    毫升: 'ml',
    升: 'L',
    l: 'L',
  } as Record<string, string>)[unit.toLowerCase()] ?? unit
}

function parseIngredient(line: string): Ingredient | undefined {
  const clean = line.replace(/^[•·\-]\s*/, '').trim()
  if (!clean || /^(必需|进阶|可选|required|advanced|optional)/i.test(clean)) return
  const formula = clean.split(/\s*[=＝]\s*/, 2)
  const amountSource = formula.length > 1 ? formula[1] : clean
  const amount = amountSource.match(/(\d+(?:\.\d+)?)\s*(克|千克|公斤|毫升|升|g|kg|ml|l|个|只|颗|瓣|根|片|勺|茶匙|汤匙|张|块|条|斤|两|piece|pieces|stalk)?/i)
  const nameSource = formula.length > 1 ? formula[0] : clean.slice(0, amount?.index)
  const name = nameSource.replace(/[（(].*?[）)]/g, '').replace(/[：:,，]+$/, '').trim()
  if (!name || !amount) return
  return {
    name,
    baseAmount: Number(amount[1]),
    unit: normalizeUnit(amount[2]),
    type: /盐|糖|生抽|老抽|醋|酱|油|料酒|胡椒|味精|鸡精|淀粉|香料/.test(name)
      ? 'seasoning'
      : /可选|optional/i.test(clean)
        ? 'auxiliary'
        : 'main',
  }
}

function categoryFrom(document: Document): CategoryId | undefined {
  const href = document.querySelector<HTMLAnchorElement>('.breadcrumb a[href*="/Recipes/Index?category="]')?.getAttribute('href') ?? ''
  const value = new URLSearchParams(href.split('?')[1] ?? '').get('category')
  return ({
    vegetable_dish: 'vegetable',
    meat_dish: 'meat',
    aquatic: 'aquatic',
    breakfast: 'breakfast',
    staple: 'staple',
    soup: 'soup',
    drink: 'drink',
    condiment: 'condiment',
    dessert: 'dessert',
    'semi-finished': 'semi-finished',
  } as Record<string, CategoryId>)[value ?? '']
}

function absoluteViewerUrl(path: string) {
  return path.startsWith('http') ? path : `${viewerRoot}${path}`
}

async function fetchText(path: string) {
  let lastError: unknown
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const response = await fetch(`${viewerRoot}${path}`, { credentials: 'include' })
      if (response.ok) return response.text()
      lastError = new Error(`HowToCook Viewer 请求失败：${response.status}`)
    } catch (error) {
      lastError = error
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 800))
  }
  throw lastError
}

function photoRecipeIdsFrom(html: string) {
  const document = parseDocument(html)
  return [...document.querySelectorAll<HTMLAnchorElement>('a[href*="/Recipes/Detail/"]')]
    .filter((link) => link.querySelector('img[src*="/download/recipe-images/"]'))
    .map((link) => Number(link.getAttribute('href')?.match(/\/Recipes\/Detail\/(\d+)/)?.[1]))
    .filter(Number.isFinite)
}

async function parseRecipe(recipeId: number): Promise<Recipe | undefined> {
  const document = parseDocument(await fetchText(`/Recipes/Detail/${recipeId}`))
  const name = document.querySelector('main h1, .content h1, h1')?.textContent?.trim()
  const category = categoryFrom(document)
  const imagePath = document.querySelector<HTMLImageElement>('img[src*="/download/recipe-images/"]')?.getAttribute('src')
  if (!name || !category || !imagePath) return

  const ingredients = sectionItems(document, [/计算/, /calculation/i])
    .map(parseIngredient)
    .filter((item): item is Ingredient => Boolean(item))
  const steps = sectionItems(document, [/步骤/, /steps/i])
  if (!ingredients.length || !steps.length) return

  const difficultyValue = Number(document.querySelector('[data-difficulty]')?.getAttribute('data-difficulty') ?? 2)
  const difficulty = difficultyValue <= 2 ? '简单' : difficultyValue <= 4 ? '适中' : '进阶'
  const description = [...document.querySelectorAll('h1 ~ p')]
    .map((item) => item.textContent?.trim() ?? '')
    .find((text) => text.length > 20 && !text.includes('图片')) ?? `${name}的 HowToCook 开源做法。`

  return {
    id: `howtocook-${recipeId}`,
    name,
    category,
    description,
    duration: Math.min(120, Math.max(10, steps.length * 5)),
    difficulty,
    coverImage: absoluteViewerUrl(imagePath),
    sourceUrl: `${viewerOrigin}/Recipes/Detail/${recipeId}`,
    imageSourceUrl: `${viewerOrigin}${imagePath.split('?')[0]}`,
    imageLicense: 'Unlicense · HowToCook',
    ingredients,
    steps,
    tips: sectionItems(document, [/附加内容/, /注意事项/, /additional notes/i]).slice(0, 5),
  }
}

export async function syncOpenRecipes(onProgress: (progress: SyncProgress) => void) {
  onProgress({ current: 0, total: 1, message: '正在切换 HowToCook 中文数据' })
  await fetch(
    `${viewerRoot}/Culture/Set?culture=zh-CN&returnUrl=${encodeURIComponent('/Dashboard')}`,
    { credentials: 'include' },
  ).catch(() => undefined)

  const listPages = [await fetchText('/Recipes/Index')]
  for (let page = 2; page <= 16; page += 1) {
    listPages.push(await fetchText(`/Recipes/LoadMore?page=${page}`))
  }
  const recipeIds = [...new Set(listPages.flatMap(photoRecipeIdsFrom))]
  if (recipeIds.length < minimumRecipeCount) {
    throw new Error(`官方数据列表不完整：仅发现 ${recipeIds.length} 道菜`)
  }

  const recipes: Recipe[] = []
  for (let start = 0; start < recipeIds.length; start += 2) {
    const batch = recipeIds.slice(start, start + 2)
    const parsed = await Promise.all(batch.map((id) => parseRecipe(id).catch(() => undefined)))
    recipes.push(...parsed.filter((recipe): recipe is Recipe => Boolean(recipe)))
    onProgress({
      current: Math.min(start + batch.length, recipeIds.length),
      total: recipeIds.length,
      message: `已同步 ${recipes.length} 道官方开源菜谱`,
    })
  }

  if (recipes.length < minimumRecipeCount) {
    throw new Error(`完整菜谱不足：成功解析 ${recipes.length} 道，需要至少 ${minimumRecipeCount} 道`)
  }
  await writeCachedRecipes(recipes)
  return recipes
}
