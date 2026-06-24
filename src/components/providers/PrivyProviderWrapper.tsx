"use client";

import { PrivyProvider, usePrivy } from "@privy-io/react-auth";
import { useEffect } from "react";
import { initSyncEngine } from "@/lib/syncEngine";

function SyncManager({ children }: { children: React.ReactNode }) {
  const { user } = usePrivy();
  
  useEffect(() => {
    // Initialize the sync engine. It will grab the latest user ID when a sync triggers.
    // We pass a getter function to always fetch the current user ID from Privy state.
    // Note: in a real app, you might want to handle logout (clear local state) as well.
    initSyncEngine(() => user?.id);
  }, [user?.id]);

  return <>{children}</>;
}

export default function PrivyProviderWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID as string}
      config={{
        loginMethods: ["google", "wallet"],
        appearance: {
          theme: "dark",
          accentColor: "#f59e0b", // Amber 500
          logo: "https://proofofwork.app/logo.png", // Replace with real logo
          walletList: ['phantom', 'metamask', 'solflare', 'rainbow'], // Limiting wallets to reduce lag
        },
        embeddedWallets: {
          ethereum: { createOnLogin: "users-without-wallets" },
          solana: { createOnLogin: "users-without-wallets" },
        },
      }}
    >
      <SyncManager>
        {children}
      </SyncManager>
    </PrivyProvider>
  );
}
