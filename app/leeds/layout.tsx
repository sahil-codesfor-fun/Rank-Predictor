import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Internal Console | Private',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function LeedsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
