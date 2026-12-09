import './globals.css';
import './landing.css';
import Shell from './Shell';
import { LangProvider } from './LangProvider';
import { getLang } from '../lib/i18n-server';

export const metadata = {
  title: 'Partner Outreach',
  robots: { index: false, follow: false }, // keep this tool and its pages out of Google
};

export default async function RootLayout({ children }) {
  const lang = await getLang();
  return (
    <html lang={lang}>
      <body>
        <LangProvider lang={lang}>
          <Shell>{children}</Shell>
        </LangProvider>
      </body>
    </html>
  );
}
