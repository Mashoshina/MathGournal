/* Файл отвечает за навигацию:
связывает URL с компонентами, определяет структуру макетов
и защищает маршруты от неавторизованного доступа. */

import { createRouter, createWebHistory } from 'vue-router'
import EditorLayout from '../layouts/EditorLayout.vue'
import TaskView from '../views/TasksView.vue'
import ManuscriptsView from '../views/ManuscriptsView.vue'

import MainSectionsLayout from '@/layouts/MainSectionsLayout.vue'
import MainManuscriptView from '@/views/MainManuscriptView.vue'

import AboutGournalPage from '@/views/AboutGournalPage.vue'
import AboutGournalDetailsView from '@/views/AboutGournalDetailsView.vue'

/*---------------Новые файлы----------------*/
import EnterRegisterPage from '@/views/EnterRegisterPage.vue'
import MainLayout from '@/layouts/main_page/MainLayout.vue'
import HomePage from '@/views/main_page/HomePage.vue'
import CurentVolumePage from '@/views/main_page/CurentVolumePage.vue'
import MainManuscInfoPage from '@/views/main_page/MainManuscInfoPage.vue'
import ArchivePage from '@/views/main_page/ArchivePage.vue'
import VolumePage from '@/views/main_page/VolumePage.vue'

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
          path: 'archive/:releaseId/:volumeId',
          name: 'archive-volume',
          component: VolumePage,
        },
      ],
    },
    /*----------------------------------------------*/
    {
      path: '/manuscripts',
      component: MainSectionsLayout,
      children: [
        {
          path: 'view/:id',
          component: MainManuscriptView,
        },
      ],
    },
    {
      path: '/about',
      component: MainSectionsLayout,
      children: [
        {
          path: '',
          component: AboutGournalPage,
        },
        {
          path: ':section',
          component: AboutGournalDetailsView,
        },
      ],
    },
    {
      path: '/editor',
      component: EditorLayout,
      children: [
        {
          path: 'tasks',
          component: TaskView,
        },
        {
          path: 'tasks/:id',
          component: () => import('../views/TaskDetailsView.vue'),
        },
        {
          path: 'manuscripts',
          component: ManuscriptsView,
        },
        {
          path: 'manuscripts/:id',
          component: () => import('../views/ManuscriptsDetailView.vue'),
        },
        {
          path: 'analytics',
          component: () => import('../views/AnalyticsView.vue'),
        },
      ],
    },
  ],
})

export default router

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
