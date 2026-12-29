import Head from "next/head";
import { useEffect, useMemo, useState } from "react";
import { Anek_Latin } from "next/font/google";
import { Footer, Header } from "@/components/SiteFrame";
import { api, UserContext } from "@/lib/api";
import "@/styles/globals.css";

const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"] });

export default function App({ Component, pageProps }) {
  const [user, setUser] = useState(undefined);
  const ctx = useMemo(() => ({ user, setUser }), [user]);

  useEffect(() => {
    api("/frontend/auth/me").then((r) => setUser(r.user || null)).catch(() => setUser(null));
  }, []);

  return (
    <UserContext.Provider value={ctx}>
      <Head><title>CarbonTrace project registry</title><meta name="viewport" content="width=device-width, initial-scale=1" /></Head>
      <div className={`site ${anek.className}`}>
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main id="main"><Component {...pageProps} /></main>
        <Footer />
      </div>
    </UserContext.Provider>
  );
}
