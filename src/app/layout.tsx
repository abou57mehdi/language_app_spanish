import type { Metadata, Viewport } from 'next';
import { Nunito } from 'next/font/google';
import { PWARegister } from '@/components/PWARegister';
import { VocabProvider } from '@/components/VocabProvider';
import './globals.css';

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['600', '800', '900'],
  variable: '--font-nunito',
});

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
      { url: '/icons/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#131f24' },
  ],
};

// Resolve the theme before first paint: stored choice wins, else the OS
// preference. Components and the `dark:` variant read data-theme only.
const themeInit = `try{var t=localStorage.getItem('palabras-theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body className={`${nunito.variable} min-h-full flex flex-col antialiased`}>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <PWARegister />
        <VocabProvider>{children}</VocabProvider>
      </body>
    </html>
  );
}
