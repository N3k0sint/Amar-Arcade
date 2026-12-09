import { JetBrains_Mono, Press_Start_2P, Space_Grotesk } from 'next/font/google';
import Navbar from '@/components/Navbar';
import './globals.css';

const fontArcade = Press_Start_2P({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-arcade',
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
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`dark ${fontArcade.variable} ${fontSans.variable} ${fontMono.variable}`}
    >
      <body className="flex min-h-screen flex-col font-sans text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <Navbar />
        {children}
      </body>
    </html>
  );
}
