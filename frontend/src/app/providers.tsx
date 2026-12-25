"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ThemeProvider } from "../components/theme/ThemeProvider"

const queryClient = new QueryClient()

export default function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    const clearUserCache = (event: Event) => {
      queryClient.clear()
      const authenticated = (event as CustomEvent<boolean>).detail
      if (!authenticated && pathname !== "/login" && pathname !== "/register") {
        router.replace("/login")
      }
    }

    window.addEventListener("growlog:auth-changed", clearUserCache)
    return () => window.removeEventListener("growlog:auth-changed", clearUserCache)
  }, [pathname, router])

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
  {/* <CommandPalette /> */}
  {children}
</QueryClientProvider>
    </ThemeProvider>
  )
}
