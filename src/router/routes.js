const routes = [
  {
    path: '/login',
    component: () => import('@/pages/LoginPage.vue'),
    meta: { guestOnly: true },
  },
  {
    path: '/signup',
    component: () => import('@/pages/SignupPage.vue'),
    meta: { guestOnly: true },
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', component: () => import('@/pages/DashboardPage.vue') },
      { path: 'historial', component: () => import('@/pages/PeriodHistoryPage.vue') },
      { path: 'fijos', component: () => import('@/pages/TemplatesPage.vue') },
      { path: 'deudas', component: () => import('@/pages/DebtsPage.vue') },
      { path: 'ahorros', component: () => import('@/pages/SavingsPage.vue') },
      { path: 'deseos', component: () => import('@/pages/WishlistPage.vue') },
      { path: 'reportes', component: () => import('@/pages/ReportsPage.vue') },
      { path: 'ajustes', component: () => import('@/pages/SettingsPage.vue') },
    ],
  },

  // Always leave this as last one,
  // but you can also remove it
  {
    path: '/:catchAll(.*)*',
    component: () => import('@/pages/ErrorNotFound.vue'),
  },
]

export default routes
