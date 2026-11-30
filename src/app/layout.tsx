import type { ReactNode } from 'react';

export const metadata = {
  title: 'JD Dealbreaker Screener',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
