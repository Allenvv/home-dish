export type CategoryId =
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

export interface Category {
  id: CategoryId
  name: string
  subtitle: string
  icon: string
  color: string
}

export interface Ingredient {
  name: string
  baseAmount: number
  unit: string
  type: 'main' | 'auxiliary' | 'seasoning'
}

export interface Recipe {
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

export interface PlannerItem {
  recipeId: string
  servings: number
}

export interface MealHistory {
  id: string
  createdAt: string
  items: PlannerItem[]
}
