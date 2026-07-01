import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from './lib/auth'
import AppLayout from './components/AppLayout.vue'
import EmployeeDetailView from './views/EmployeeDetailView.vue'
import EmployeeFormView from './views/EmployeeFormView.vue'
import EmployeesListView from './views/EmployeesListView.vue'
import LoginView from './views/LoginView.vue'
import DepartmentsListView from './views/DepartmentsListView.vue'
import DepartmentFormView from './views/DepartmentFormView.vue'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { guestOnly: true },
  },
  {
    path: '/',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: { name: 'employees' },
      },
      {
        path: 'employees',
        name: 'employees',
        component: EmployeesListView,
      },
      {
        path: 'employees/new',
        name: 'employee-create',
        component: EmployeeFormView,
      },
      {
        path: 'employees/:id',
        name: 'employee-detail',
        component: EmployeeDetailView,
      },
      {
        path: 'employees/:id/edit',
        name: 'employee-edit',
        component: EmployeeFormView,
      },
      {
        path: 'departments',
        name: 'departments',
        component: DepartmentsListView,
      },
      {
        path: 'departments/new',
        name: 'department-create',
        component: DepartmentFormView,
      },
      {
        path: 'departments/:id/edit',
        name: 'department-edit',
        component: DepartmentFormView,
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: { name: 'employees' },
  },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  const { state } = useAuth()

  if (to.meta.requiresAuth && state.isReady && !state.user) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  if (to.meta.guestOnly && state.isReady && state.user) {
    return { name: 'employees' }
  }

  return true
})
