/* Файл отвечает за навигацию:
связывает URL с компонентами, определяет структуру макетов
и защищает маршруты от неавторизованного доступа. */

import { createRouter, createWebHistory } from 'vue-router'
import { authState } from '@/stores/auth'

/*---------------Новые файлы----------------*/
import EnterRegisterPage from '@/views/EnterRegisterPage.vue'
import MainLayout from '@/layouts/main_page/MainLayout.vue'
import HomePage from '@/views/main_page/HomePage.vue'
import CurentVolumePage from '@/views/main_page/CurentVolumePage.vue'
import MainManuscInfoPage from '@/views/main_page/MainManuscInfoPage.vue'
import ArchivePage from '@/views/main_page/ArchivePage.vue'
import VolumePage from '@/views/main_page/VolumePage.vue'

import AboutPage from '@/views/main_page/about_gournal/AboutPage.vue'
import PoliticsPage from '@/views/main_page/about_gournal/PoliticsPage.vue'
import AboutManuscsSentPage from '@/views/main_page/about_gournal/AboutManuscsSentPage.vue'
import AboutContactsPage from '@/views/main_page/about_gournal/AboutContactsPage.vue'
import AboutOtherPage from '@/views/main_page/about_gournal/AboutOtherPage.vue'

import AddManuscPage from '@/views/main_page/AddManuscPage.vue'

import UserProfilePage from '@/views/profile_page/UserProfilePage.vue'

import EditorLayout from '@/layouts/editor_page/EditorLayout.vue'
import EditorPage from '@/views/editor_page/EditorPage.vue'
import EditorManuscriptPage from '@/views/editor_page/EditorManuscriptPage.vue'

import ReviewerLayout from '@/layouts/reviewer_page/ReviewerLayout.vue'
import ReviewerPage from '@/views/reviewer_page/ReviewerPage.vue'
import ReviewerManuscriptPage from '@/views/reviewer_page/ReviewerManuscriptPage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    /*---------------Новые пути для----------------*/
    /*---------------Страница входа----------------*/
    {
      path: '/enter',
      name: 'auth-enter',
      component: EnterRegisterPage,
      meta: { formMode: 'enter' },
    },
    {
      path: '/registration',
      name: 'auth-registration',
      component: EnterRegisterPage,
      meta: { formMode: 'register' },
    },
    {
      path: '/password-recovery',
      name: 'auth-password-recovery',
      component: EnterRegisterPage,
      meta: { formMode: 'passwordRecovery' },
    },
    /*---------------Главная страница----------------*/
    {
      path: '/',
      component: MainLayout,
      children: [
        {
          path: '',
          redirect: { name: 'home' },
        },
        {
          path: 'home',
          name: 'home',
          component: HomePage,
          meta: {
            breadcrumb: { label: 'Главная', to: '/home' },
          },
        },
        {
          path: 'curent-volume',
          name: 'current-volume',
          component: CurentVolumePage,
          meta: {
            breadcrumb: { label: 'Текущий выпуск', to: '/curent-volume' },
          },
        },
        {
          path: '/:manuscriptTitle',
          name: 'manuscript-info',
          component: MainManuscInfoPage,
        },
        {
          path: 'archive',
          name: 'archive',
          component: ArchivePage,
          meta: {
            breadcrumb: { label: 'Архив', to: '/archive' },
          },
        },
        {
          path: 'archive/:archiveKey',
          name: 'archive-volume',
          component: VolumePage,
        },
        {
          path: 'about-us',
          name: 'about-us',
          component: AboutPage,
        },
        {
          path: 'gournal-politic',
          name: 'gournal-politic',
          component: PoliticsPage,
        },
        {
          path: 'about-manuscript-sending',
          name: 'about-manuscript-sending',
          component: AboutManuscsSentPage,
        },
        {
          path: 'gournal-contacts',
          name: 'gournal-contacts',
          component: AboutContactsPage,
        },
        {
          path: 'about-other',
          name: 'about-other',
          component: AboutOtherPage,
        },
        {
          path: 'add-manuscript',
          name: 'add-manuscript',
          component: AddManuscPage,
          meta: { requiresAuth: true },
        },
        {
          path: 'profile',
          name: 'user-profile',
          component: UserProfilePage,
          meta: { requiresAuth: true },
        },
        {
          path: 'profile/change_profile_info',
          name: 'user-profile-change',
          component: UserProfilePage,
          meta: { requiresAuth: true },
        },
        {
          path: 'profile/saved_users_manuscripts',
          name: 'user-profile-saved',
          component: UserProfilePage,
          meta: { requiresAuth: true },
        },
        {
          path: 'profile/users_manuscripts',
          name: 'user-profile-manuscripts',
          component: UserProfilePage,
          meta: { requiresAuth: true },
        },
        {
          path: 'profile/users_manuscripts/:manuscriptTitle/change',
          name: 'user-profile-manuscript-change',
          component: UserProfilePage,
          meta: { requiresAuth: true },
        },
        {
          path: 'profile/users_manuscripts/:manuscriptTitle',
          name: 'user-profile-manuscript',
          component: UserProfilePage,
          meta: { requiresAuth: true },
        },
      ],
    },
    /*---------------Страница редактора----------------*/
    {
      path: '/editor',
      component: EditorLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: { name: 'editor-tasks' },
        },
        {
          path: 'tasks',
          name: 'editor-tasks',
          component: EditorPage,
        },
        {
          path: 'tasks/:manuscriptTitle',
          name: 'editor-manuscript',
          component: EditorManuscriptPage,
        },
        {
          path: 'tasks/:manuscriptTitle/change',
          name: 'editor-manuscript-change',
          component: EditorManuscriptPage,
        },
        {
          path: 'manuscripts',
          name: 'editor-manuscripts',
          component: EditorPage,
        },
        {
          path: 'manuscripts/:manuscriptTitle',
          name: 'editor-manuscript-list-item',
          component: EditorManuscriptPage,
        },
        {
          path: 'manuscripts/:manuscriptTitle/change',
          name: 'editor-manuscript-list-item-change',
          component: EditorManuscriptPage,
        },
        {
          path: 'analityc',
          name: 'editor-analytics',
          component: EditorPage,
        },
      ],
    },
    /*---------------Страница рецензента----------------*/
    {
      path: '/reviewer',
      component: ReviewerLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: { name: 'reviewer-tasks' },
        },
        {
          path: 'tasks',
          name: 'reviewer-tasks',
          component: ReviewerPage,
        },
        {
          path: 'tasks/:manuscriptTitle',
          name: 'reviewer-task',
          component: ReviewerManuscriptPage,
        },
        {
          path: 'manuscripts',
          name: 'reviewer-manuscripts',
          component: ReviewerPage,
        },
        {
          path: 'manuscripts/:manuscriptTitle',
          name: 'reviewer-manuscript',
          component: ReviewerManuscriptPage,
        },
        {
          path: 'invites',
          name: 'reviewer-invites',
          component: ReviewerPage,
        },
        {
          path: 'invites/:manuscriptTitle',
          name: 'reviewer-invite',
          component: ReviewerManuscriptPage,
        },
      ],
    },
    /*----------------------------------------------*/
  ],
})

export default router

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !authState.isAuthenticated) {
    return { name: 'auth-enter', query: { redirect: to.fullPath } }
  }

  return true
})

/*const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'editor',
      component: EditorView,
    },
  ],
})

export default router*/
