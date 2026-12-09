import {
  IBM_Plex_Mono,
  Inter,
  Press_Start_2P,
  Space_Grotesk,
} from 'next/font/google';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import './globals.css';

const fontHeading = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-heading',
});

const fontSans = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const fontMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
});

const fontArcade = Press_Start_2P({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-arcade',
});

export const metadata = {
  title: 'AMAR Integrity Arcade',
  description:
    'Malaysian university anti-corruption & integrity club indie arcade gaming experience with original pixel-art characters and live campus leaderboards.',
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
      'Malaysian university anti-corruption & integrity club indie arcade gaming experience.',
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
      className={`dark ${fontHeading.variable} ${fontSans.variable} ${fontMono.variable} ${fontArcade.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans text-amar-navy antialiased selection:bg-amar-gold selection:text-amar-navy dark:text-amar-silver">
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
