export function getToken() {
  if (typeof window === "undefined") {
    return null
  }
  return window.localStorage.getItem("token")
}

export function setToken(token: string) {
  window.localStorage.setItem("token", token)
  window.dispatchEvent(new CustomEvent("growlog:auth-changed", { detail: true }))
}

export function clearToken() {
  window.localStorage.removeItem("token")
  window.localStorage.removeItem("growlog-skip-repo")
  window.dispatchEvent(new CustomEvent("growlog:auth-changed", { detail: false }))
}
