import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const proxyRoot = process.env.OPEN_DATA_PROXY ?? 'http://127.0.0.1:5173/open-data/viewer'
const viewerOrigin = 'https://howtocook.aiursoft.com'
const outputPath = path.resolve('public/data/recipes.json')
const imageDirectory = path.resolve('public/data/images')
const cultureCookie = '.AspNetCore.Culture=c%3Dzh-CN%7Cuic%3Dzh-CN'

const categoryMap = {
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
}

function decodeHtml(value = '') {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]+>/g, '')
    .trim()
}

async function fetchText(pathname, attempts = 4) {
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(`${proxyRoot}${pathname}`, {
        headers: { Cookie: cultureCookie },
      })
      if (response.ok) return response.text()
      lastError = new Error(`${response.status} ${pathname}`)
    } catch (error) {
      lastError = error
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 500))
  }
  throw lastError
}

async function fetchBytes(pathname, attempts = 4) {
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(`${proxyRoot}${pathname}`, {
        headers: { Cookie: cultureCookie },
      })
      if (response.ok) return Buffer.from(await response.arrayBuffer())
      lastError = new Error(`${response.status} ${pathname}`)
    } catch (error) {
      lastError = error
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 500))
  }
  throw lastError
}

function photoRecipeIds(html) {
  return [...html.matchAll(/<a href="\/Recipes\/Detail\/(\d+)"[\s\S]*?<\/a>/g)]
    .filter((match) => match[0].includes('/download/recipe-images/'))
    .map((match) => Number(match[1]))
}

function sectionItems(html, headingPattern) {
  const headings = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)]
  const heading = headings.find((match) => headingPattern.test(decodeHtml(match[1])))
  if (!heading) return []
  const start = (heading.index ?? 0) + heading[0].length
  const nextHeading = html.slice(start).search(/<h2[^>]*>/i)
  const section = html.slice(start, nextHeading < 0 ? undefined : start + nextHeading)
  return [...section.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)]
    .map((match) => decodeHtml(match[1]))
    .filter(Boolean)
}

function parseIngredient(line) {
  if (/^(必需|进阶|可选|required|advanced|optional)/i.test(line)) return
  const formula = line.split(/\s*[=＝]\s*/, 2)
  const amountSource = formula.length > 1 ? formula[1] : line
  const amount = amountSource.match(/(\d+(?:\.\d+)?)\s*(克|千克|公斤|毫升|升|g|kg|ml|l|个|只|颗|瓣|根|片|勺|茶匙|汤匙|张|块|条|斤|两|piece|pieces|stalk)?/i)
  const nameSource = formula.length > 1 ? formula[0] : line.slice(0, amount?.index)
  const name = nameSource.replace(/[（(].*?[）)]/g, '').replace(/[：:,，]+$/, '').trim()
  if (!name || !amount) return
  const units = { 克: 'g', 千克: 'kg', 公斤: 'kg', 毫升: 'ml', 升: 'L', l: 'L' }
  const unit = amount[2] ?? '适量'
  return {
    name,
    baseAmount: Number(amount[1]),
    unit: units[unit.toLowerCase()] ?? unit,
    type: /盐|糖|生抽|老抽|醋|酱|油|料酒|胡椒|味精|鸡精|淀粉|香料/.test(name)
      ? 'seasoning'
      : /可选|optional/i.test(line)
        ? 'auxiliary'
        : 'main',
  }
}

async function parseRecipe(id) {
  const html = await fetchText(`/Recipes/Detail/${id}`)
  const name = decodeHtml(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1])
  const categoryKey = html.match(/class="breadcrumb[\s\S]*?\/Recipes\/Index\?category=([^"&]+)/i)?.[1]
  const category = categoryMap[categoryKey]
  const imagePath = html.match(/\/download\/recipe-images\/[^"?]+/)?.[0]
  if (!name || !category || !imagePath) return

  const ingredients = sectionItems(html, /计算|calculation/i).map(parseIngredient).filter(Boolean)
  const steps = sectionItems(html, /步骤|steps/i)
  if (!ingredients.length || !steps.length) return

  const difficultyValue = Number(html.match(/data-difficulty="(\d+)"/)?.[1] ?? 2)
  return {
    id: `howtocook-${id}`,
    name,
    category,
    description: `${name}的 HowToCook 开源做法。`,
    duration: Math.min(120, Math.max(10, steps.length * 5)),
    difficulty: difficultyValue <= 2 ? '简单' : difficultyValue <= 4 ? '适中' : '进阶',
    coverImage: '',
    sourceUrl: `${viewerOrigin}/Recipes/Detail/${id}`,
    imageSourceUrl: `${viewerOrigin}${imagePath}`,
    imageLicense: 'Unlicense · HowToCook',
    ingredients,
    steps,
    tips: sectionItems(html, /附加内容|注意事项|additional notes/i).slice(0, 5),
  }
}

const listPages = [await fetchText('/Recipes/Index')]
for (let page = 2; page <= 16; page += 1) {
  listPages.push(await fetchText(`/Recipes/LoadMore?page=${page}`))
}
const ids = [...new Set(listPages.flatMap(photoRecipeIds))]
if (ids.length < 150) throw new Error(`Only found ${ids.length} official recipes with photos`)

const recipes = []
let failed = 0
for (let index = 0; index < ids.length; index += 1) {
  try {
    const recipe = await parseRecipe(ids[index])
    if (recipe) recipes.push(recipe)
    else failed += 1
  } catch {
    failed += 1
  }
  if ((index + 1) % 20 === 0 || index + 1 === ids.length) {
    console.log(`Processed ${index + 1}/${ids.length}; valid ${recipes.length}; failed ${failed}`)
  }
}
if (recipes.length < 150) throw new Error(`Only parsed ${recipes.length} complete official recipes`)

await mkdir(imageDirectory, { recursive: true })
let downloaded = 0
for (const recipe of recipes) {
  const sourcePath = new URL(recipe.imageSourceUrl).pathname
  const extension = path.extname(sourcePath).toLowerCase() || '.jpg'
  const filename = `${recipe.id}${extension}`
  const bytes = await fetchBytes(`${sourcePath}?w=800`)
  await writeFile(path.join(imageDirectory, filename), bytes)
  recipe.coverImage = `data/images/${filename}`
  downloaded += 1
  if (downloaded % 20 === 0 || downloaded === recipes.length) {
    console.log(`Downloaded ${downloaded}/${recipes.length} official recipe images`)
  }
}

await mkdir(path.dirname(outputPath), { recursive: true })
await writeFile(outputPath, `${JSON.stringify(recipes, null, 2)}\n`, 'utf8')
console.log(`Generated ${recipes.length} official HowToCook recipes at ${outputPath}`)
