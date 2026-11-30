import { reactive } from 'vue'

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('authenticatedUser') || 'null')
  } catch {
    return null
  }
}

export const authState = reactive({
  user: readStoredUser(),
  get isAuthenticated() {
    return Boolean(this.user?.id)
  },
  get roles() {
    return Array.isArray(this.user?.roles) ? this.user.roles : []
  },
})

export function setAuthenticatedUser(user) {
  // Сохраняем только необходимые несекретные данные, не пароль.
  const safeUser = user
    ? {
        id: user.id,
        username: user.username,
        roles: Array.isArray(user.roles) ? user.roles : [],
      }
    : null

  authState.user = safeUser

  if (safeUser) {
    localStorage.setItem('authenticatedUser', JSON.stringify(safeUser))
  } else {
    localStorage.removeItem('authenticatedUser')
  }
}
