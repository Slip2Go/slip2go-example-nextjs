import './globals.css'

export const metadata = {
  title: 'Slip2Go API Playground · Next.js',
  robots: { index: false, follow: false },
  icons: { icon: '/logo.svg' },
}

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  )
}
