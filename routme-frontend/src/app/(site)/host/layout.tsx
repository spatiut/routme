// host/layout.tsx (SERVER)

import HostLayoutClient from './hostclientlayout';

export default function HostLayout({ children }: { children: React.ReactNode }) {
  return <HostLayoutClient>{children}</HostLayoutClient>;
}