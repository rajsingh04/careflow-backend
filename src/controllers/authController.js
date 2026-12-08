import { clearAuthCookie, loginUser, publicUser, registerUser, setAuthCookie } from '../services/authService.js'

export async function register(request, response) {
  const user = await registerUser(request.body || {})
  setAuthCookie(response, user)
  response.status(201).json({ data: publicUser(user) })
}

export async function login(request, response) {
  const user = await loginUser(request.body || {})
  setAuthCookie(response, user)
  response.json({ data: publicUser(user) })
}

export function logout(_request, response) {
  clearAuthCookie(response)
  response.json({ message: 'Signed out.' })
}

export function me(request, response) {
  response.json({ data: publicUser(request.user) })
}
