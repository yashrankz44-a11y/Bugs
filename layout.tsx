import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FindsBug — Hunt Bugs. Earn Rewards.',
  description: 'Community-driven bug testing platform.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
