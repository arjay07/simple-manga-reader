import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { ThemeProvider } from '@/components/ThemeProvider';
import { AdminProvider } from '@/components/AdminProvider';
import ProfileProvider from '@/components/ProfileProvider';
import { InstallProvider } from '@/components/InstallProvider';
import { basePath } from '@/lib/basePath';
import { INSTALL_CAPTURE_SCRIPT } from '@/lib/install-prompt';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Manga Reader',
  description: 'A local manga reader for browsing and reading manga collections',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#0a0a0a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
        <link rel="apple-touch-icon" href={`${basePath}/apple-touch-icon.png`} />
        <link rel="icon" href={`${basePath}/favicon.ico`} sizes="any" />
        <link rel="manifest" href={`${basePath}/manifest.webmanifest`} />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              ${INSTALL_CAPTURE_SCRIPT}
              (function() {
                var theme = localStorage.getItem('theme');
                if (theme === 'light') {
                  document.documentElement.classList.remove('dark');
                } else {
                  document.documentElement.classList.add('dark');
                }
              })();
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('${basePath}/sw.js').catch(function(err) {
                  console.warn('Service worker not registered:', err);
                });
              }
            `,
          }}
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider>
          <AdminProvider>
            <ProfileProvider>
              <InstallProvider>{children}</InstallProvider>
            </ProfileProvider>
          </AdminProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
