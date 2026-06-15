import { promises as fs } from 'node:fs'
import path from 'node:path'

type CategoryId =
  | 'vegetable'
  | 'meat'
  | 'aquatic'
  | 'breakfast'
  | 'staple'
  | 'soup'
  | 'drink'
  | 'condiment'
  | 'dessert'
  | 'semi-finished'

interface Ingredient {
  name: string
  baseAmount: number
  unit: string
  type: 'main' | 'auxiliary' | 'seasoning'
}

interface ParsedRecipe {
  id: string
  name: string
  category: CategoryId
  description: string
  duration: number
  difficulty: '简单' | '适中' | '进阶'
  coverImage: string
  sourceUrl: string
  imageSourceUrl: string
  imageLicense: string
  imageAuthor?: string
  ingredients: Ingredient[]
  steps: string[]
  tips: string[]
}

type RecipeDraft = Omit<ParsedRecipe, 'coverImage' | 'imageSourceUrl' | 'imageLicense' | 'imageAuthor'>

interface CommonsImage {
  downloadUrl: string
  sourceUrl: string
  license: string
  author?: string
  extension: string
}

const categoryRules: Array<[RegExp, CategoryId]> = [
  [/[\\/]vegetable_dish[\\/]|素菜/i, 'vegetable'],
  [/[\\/]meat_dish[\\/]|荤菜/i, 'meat'],
  [/[\\/]aquatic[\\/]|水产/i, 'aquatic'],
  [/[\\/]breakfast[\\/]|早餐/i, 'breakfast'],
  [/[\\/]staple[\\/]|主食/i, 'staple'],
  [/[\\/]soup[\\/]|汤|粥/i, 'soup'],
  [/[\\/]drink[\\/]|饮料|饮品/i, 'drink'],
  [/[\\/]condiment[\\/]|酱料/i, 'condiment'],
  [/[\\/]dessert[\\/]|甜品/i, 'dessert'],
  [/[\\/]semi-finished[\\/]|半成品/i, 'semi-finished'],
]

const seasoningWords = /盐|糖|生抽|老抽|醋|酱|油|料酒|胡椒|味精|鸡精|淀粉|香料/
const amountPattern = /(\d+(?:\.\d+)?)\s*(克|千克|毫升|升|g|kg|ml|l|个|只|颗|瓣|根|片|勺|茶匙|汤匙|张|块|条|斤|两)?/i
const commonsApi = 'https://commons.wikimedia.org/w/api.php'
const requestHeaders = {
  'User-Agent': 'meal-planner-open-data-import/1.0 (https://github.com/Anduin2017/HowToCook)',
}

function slugify(value: string) {
  return value
    .normalize('NFKC')
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
}

function normalizeUnit(unit = '适量') {
  const units: Record<string, string> = {
    克: 'g',
    千克: 'kg',
    毫升: 'ml',
    升: 'L',
    l: 'L',
  }
  return units[unit.toLowerCase()] ?? unit
}

function categoryFor(filePath: string): CategoryId | undefined {
  return categoryRules.find(([rule]) => rule.test(filePath))?.[1]
}

function section(markdown: string, headings: RegExp[]) {
  const lines = markdown.split(/\r?\n/)
  const start = lines.findIndex((line) => headings.some((heading) => heading.test(line)))
  if (start < 0) return []
  const result: string[] = []
  for (let index = start + 1; index < lines.length; index += 1) {
    if (/^#{1,3}\s+/.test(lines[index])) break
    result.push(lines[index])
  }
  return result
}

function parseIngredient(line: string, portionFactor: number): Ingredient | undefined {
  const clean = line
    .replace(/<!--.*?-->/g, '')
    .replace(/^\s*[-*+]\s+/, '')
    .replace(/\*\*|`/g, '')
    .trim()
  if (!clean) return
  const formula = clean.split(/\s*[=＝]\s*/, 2)
  const amountSource = formula.length > 1 ? formula[1] : clean
  const match = amountSource.match(amountPattern)
  const rawName = (formula.length > 1
    ? formula[0]
    : match
      ? clean.slice(0, match.index)
      : clean)
    .replace(/[：:，,（(=＝]+$/, '')
    .replace(/^[\d.]+\s*/, '')
    .trim()
  if (!rawName || rawName.length > 30) return
  return {
    name: rawName,
    baseAmount: match ? Number((Number(match[1]) * portionFactor).toFixed(2)) : 1,
    unit: normalizeUnit(match?.[2]),
    type: seasoningWords.test(rawName) ? 'seasoning' : /可选/.test(clean) ? 'auxiliary' : 'main',
  }
}

function parseSteps(lines: string[]) {
  return lines
    .map((line) => line.replace(/^\s*(?:[-*+]|\d+[.)、])\s*/, '').replace(/\*\*/g, '').trim())
    .filter((line) => line.length >= 4 && !line.startsWith('!['))
}

function stripHtml(value = '') {
  return value.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()
}

function imageExtension(mime: string) {
  const extensions: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  }
  return extensions[mime]
}

async function findCommonsImage(recipeName: string): Promise<CommonsImage | undefined> {
  const query = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '8',
    gsrsearch: `${recipeName} food`,
    prop: 'imageinfo',
    iiprop: 'url|mime|extmetadata',
    iiurlwidth: '1200',
  })
  const response = await fetch(`${commonsApi}?${query}`, { headers: requestHeaders })
  if (!response.ok) throw new Error(`Wikimedia Commons search failed: ${response.status}`)
  const payload = await response.json() as {
    query?: {
      pages?: Record<string, {
        title: string
        imageinfo?: Array<{
          url: string
          thumburl?: string
          mime: string
          descriptionurl: string
          extmetadata?: Record<string, { value?: string }>
        }>
      }>
    }
  }
  const pages = Object.values(payload.query?.pages ?? {})
  for (const page of pages) {
    const image = page.imageinfo?.[0]
    const extension = imageExtension(image?.mime ?? '')
    if (!image || !extension) continue
    const license = stripHtml(
      image.extmetadata?.LicenseShortName?.value
        ?? image.extmetadata?.UsageTerms?.value
        ?? '',
    )
    if (!license || !/(CC|Creative Commons|Public domain|PDM)/i.test(license)) continue
    return {
      downloadUrl: image.thumburl ?? image.url,
      sourceUrl: image.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
      license,
      author: stripHtml(image.extmetadata?.Artist?.value),
      extension,
    }
  }
}

async function downloadImage(image: CommonsImage, recipeId: string, imageDirectory: string) {
  const fileName = `${recipeId}${image.extension}`
  const filePath = path.join(imageDirectory, fileName)
  try {
    await fs.access(filePath)
  } catch {
    const response = await fetch(image.downloadUrl, { headers: requestHeaders })
    if (!response.ok) throw new Error(`Image download failed: ${response.status}`)
    await fs.writeFile(filePath, Buffer.from(await response.arrayBuffer()))
  }
  return `./data/images/${fileName}`
}

async function collectMarkdown(directory: string): Promise<string[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) return collectMarkdown(fullPath)
    return entry.isFile() && entry.name.endsWith('.md') ? [fullPath] : []
  }))
  return nested.flat()
}

async function parseFile(filePath: string, root: string, index: number): Promise<RecipeDraft | undefined> {
  const category = categoryFor(filePath)
  if (!category) return
  const markdown = await fs.readFile(filePath, 'utf8')
  const title = markdown.match(/^#\s+(.+)$/m)?.[1]?.replace(/\*\*/g, '').trim()
  if (!title || /模板|贡献|指南/.test(title)) return

  const calculationLines = section(markdown, [/^#{1,3}\s+.*计算/])
  const peoplePerPortion = Number(calculationLines.join(' ').match(/一份正好够\s*(\d+(?:\.\d+)?)\s*个?人/)?.[1] ?? 2)
  const portionFactor = 2 / peoplePerPortion
  const requiredLines = section(markdown, [/^#{1,3}\s+.*(?:必备原料|原料|食材|材料)/])
  const sourceLines = calculationLines.some((line) => amountPattern.test(line)) ? calculationLines : requiredLines
  const ingredients = sourceLines
    .map((line) => parseIngredient(line, portionFactor))
    .filter((item): item is Ingredient => Boolean(item))
  const stepLines = section(markdown, [/^#{1,3}\s+.*(?:操作|步骤|制作|做法)/])
  const steps = parseSteps(stepLines)
  if (!ingredients.length || !steps.length) return

  const tips = parseSteps(section(markdown, [/^#{1,3}\s+.*(?:附加内容|注意|小贴士|备注)/])).slice(0, 5)
  const relativeSource = path.relative(root, filePath).replaceAll('\\', '/')
  const encodedSource = relativeSource.split('/').map(encodeURIComponent).join('/')
  return {
    id: slugify(relativeSource.replace(/\.md$/i, '')) || `recipe-${index}`,
    name: title.replace(/的做法$/, ''),
    category,
    description: `${title.replace(/的做法$/, '')}的家庭做法，食材用量按 2 人份整理。`,
    duration: Math.min(120, Math.max(10, steps.length * 5)),
    difficulty: steps.length <= 4 ? '简单' : steps.length <= 8 ? '适中' : '进阶',
    sourceUrl: `https://github.com/Anduin2017/HowToCook/blob/master/${encodedSource}`,
    ingredients,
    steps,
    tips,
  }
}

async function enrichRecipe(draft: RecipeDraft, imageDirectory: string): Promise<ParsedRecipe | undefined> {
  const image = await findCommonsImage(draft.name)
  if (!image) return
  const coverImage = await downloadImage(image, draft.id, imageDirectory)
  return {
    ...draft,
    coverImage,
    imageSourceUrl: image.sourceUrl,
    imageLicense: image.license,
    imageAuthor: image.author,
  }
}

async function main() {
  const sourceRoot = path.resolve(process.argv[2] ?? '../HowToCook')
  const outputPath = path.resolve(process.argv[3] ?? 'public/data/recipes.json')
  const imageDirectory = path.join(path.dirname(outputPath), 'images')
  const markdownFiles = await collectMarkdown(sourceRoot)
  const parsed = await Promise.all(markdownFiles.map((filePath, index) => parseFile(filePath, sourceRoot, index)))
  const drafts = parsed.filter((recipe): recipe is RecipeDraft => Boolean(recipe))
  await fs.mkdir(imageDirectory, { recursive: true })

  const recipes: ParsedRecipe[] = []
  const missingImages: string[] = []
  for (let index = 0; index < drafts.length; index += 1) {
    const draft = drafts[index]
    try {
      const recipe = await enrichRecipe(draft, imageDirectory)
      if (recipe) recipes.push(recipe)
      else missingImages.push(draft.name)
    } catch (error) {
      missingImages.push(draft.name)
      console.warn(`Image skipped for ${draft.name}:`, error)
    }
    console.log(`Images ${index + 1}/${drafts.length} · matched ${recipes.length}`)
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true })
  await fs.writeFile(outputPath, `${JSON.stringify(recipes, null, 2)}\n`, 'utf8')
  await fs.writeFile(
    path.join(path.dirname(outputPath), 'missing-images.json'),
    `${JSON.stringify(missingImages, null, 2)}\n`,
    'utf8',
  )
  console.log(`Parsed ${recipes.length} recipes into ${outputPath}`)
  console.log(`Recipes without an open image: ${missingImages.length}`)
  if (recipes.length < 200) {
    console.warn(`Warning: expected 200+ complete recipes, but only generated ${recipes.length}. Review missing-images.json.`)
    process.exitCode = 1
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
