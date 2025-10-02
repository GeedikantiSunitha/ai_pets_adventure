import { SwipeNavigationProvider } from '@/ui/SwipeNavigationProvider'
import './globals.css'

export const metadata = {
  title: 'AI Pets Adventure',
  description: 'A mobile-first PWA game featuring intelligent pets',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, overflow: 'hidden', height: '100vh' }}>
        <SwipeNavigationProvider 
          enableVisualFeedback={true}
          enableBottomNav={true}
          swipeThreshold={80}
        >
          {children}
        </SwipeNavigationProvider>
      </body>
    </html>
  )
}
