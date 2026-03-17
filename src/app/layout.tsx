import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'BrandOps',
  description: 'Brand management, sales analytics & workspace',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 font-sans text-gray-900 antialiased">
        <div className="mx-auto max-w-7xl">
          <header className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
            <a href="/" className="text-xl font-bold tracking-tight text-indigo-600">
              BrandOps
            </a>
            <nav className="flex gap-4 text-sm font-medium">
              <a href="/dashboard" className="hover:text-indigo-600">Dashboard</a>
              <a href="/workspace" className="hover:text-indigo-600">Workspace</a>
              <a href="/upload" className="hover:text-indigo-600">Upload</a>
              <a href="/login" className="hover:text-indigo-600">Login</a>
            </nav>
          </header>
          <main className="p-4">{children}</main>
        </div>
      </body>
    </html>
  )
}
