import { createRouter, createWebHashHistory } from 'vue-router'
import HomePage from '../pages/HomePage.vue'
import CategoriesPage from '../pages/CategoriesPage.vue'
import CategoryDetailPage from '../pages/CategoryDetailPage.vue'
import RecipeDetailPage from '../pages/RecipeDetailPage.vue'
import PlannerPage from '../pages/PlannerPage.vue'
import ProfilePage from '../pages/ProfilePage.vue'

export default createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', component: HomePage, meta: { tab: 'home' } },
    { path: '/categories', component: CategoriesPage, meta: { tab: 'categories' } },
    { path: '/category/:id', component: CategoryDetailPage, meta: { tab: 'categories' } },
    { path: '/recipe/:id', component: RecipeDetailPage },
    { path: '/planner', component: PlannerPage, meta: { tab: 'planner' } },
    { path: '/profile', component: ProfilePage, meta: { tab: 'profile' } },
  ],
})
