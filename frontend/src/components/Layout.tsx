import type { ReactNode } from 'react'

interface LayoutProps {
  children: ReactNode
}

function Layout({ children }: LayoutProps) {
  return (
    <>
      <nav>
        <a href="/">
          <span role="img" aria-label="Home">🏠</span>
        </a> |
        <a href="/explorer/">
          <span role="img" aria-label="Calculator">📈</span>
        </a> |
        <a href="/about/">
          <span role="img" aria-label="Info">ℹ️</span>
        </a> |
        <a href="/posts/">
          <span role="img" aria-label="Blog">📰</span>
        </a>
      </nav>

      <main>
        {children}
      </main>
    </>
  )
}

export default Layout