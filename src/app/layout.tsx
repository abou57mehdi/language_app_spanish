import type { Metadata, Viewport } from 'next';
import { PWARegister } from '@/components/PWARegister';
import { VocabProvider } from '@/components/VocabProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Palabras — Spanish Vocab Capture',
  description:
    'Capture Spanish words and sentences while watching series, synced across phone and laptop.',
  // iOS installs from the share sheet and reads its own icon/title metadata;
  // everywhere else the manifest supplies the icons.
  appleWebApp: {
    capable: true,
    title: 'Palabras',
  },
  icons: {
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f9f8f6' },
    { media: '(prefers-color-scheme: dark)', color: '#1a1917' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col antialiased">
        <PWARegister />
        <VocabProvider>{children}</VocabProvider>
      </body>
    </html>
  );
}
