import {
  JetBrains_Mono,
  Silkscreen,
  Space_Grotesk,
  Special_Elite,
} from 'next/font/google';
import Navbar from '@/components/Navbar';
import './globals.css';

const fontArcade = Silkscreen({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-arcade',
});

const fontTypewriter = Special_Elite({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-typewriter',
});

const fontSans = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-mono',
});

export const metadata = {
  title: 'AMAR Integrity Arcade',
  description:
    'University anti-corruption & integrity club retro web game hub with live campus leaderboards.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/amar-icon.png', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: ['/amar-icon.png'],
    apple: [{ url: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
  },
  openGraph: {
    title: 'AMAR Integrity Arcade',
    description:
      'University anti-corruption & integrity club retro web game hub with live campus leaderboards.',
    images: [{ url: '/amar-icon.png', width: 512, height: 512, alt: 'AMAR MIIT Logo' }],
  },
};

const themeInitScript = `
  try {
    var t = localStorage.getItem('amar_theme');
    if (t === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${fontArcade.variable} ${fontTypewriter.variable} ${fontSans.variable} ${fontMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans text-zinc-950 antialiased selection:bg-amber-300 selection:text-zinc-950 dark:text-zinc-100 dark:selection:bg-emerald-400 dark:selection:text-zinc-950">
        <Navbar />
        {children}
      </body>
    </html>
  );
}
