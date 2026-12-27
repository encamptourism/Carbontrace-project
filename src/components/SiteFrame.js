import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { logout, useUser } from "@/lib/api";
import Terrain from "@/components/Terrain";
import { WORLD } from "@/lib/projects";

const Logo = (props) => <Link href="/" className="logo"><Image src="/brand/logo-white.png" alt="CarbonTrace" width={143} height={38} {...props} /></Link>;

function Account() {
  const { user, setUser } = useUser();
  const router = useRouter();
  const [stuck, setStuck] = useState(false);
  async function signOut() {
    try { await logout(); } catch { return setStuck(true); } // still logged in, so say so
    await router.push("/");
    setUser(null);
  }
  return (
    <>
      <button className="who" popoverTarget="account"><span>{user.name || "Account"}</span></button>
      {/* the key closes the menu on every page change */}
      <div id="account" popover="auto" key={router.asPath} className="menu">
        <p><strong>{user.name}</strong>{user.email}</p>
        <Link href="/account">My projects</Link>
        <button onClick={signOut}>Log out</button>
        {stuck && <p role="alert">That didn&apos;t work. You&apos;re still logged in, so try again.</p>}
      </div>
    </>
  );
}

export function Header() {
  const { user } = useUser();
  const { pathname, push } = useRouter();
  const link = (href, label, here) => <Link href={href} className="tab" aria-current={here ? "page" : undefined}>{label}</Link>;
  function find(e) {
    e.preventDefault();
    const keyword = new FormData(e.currentTarget).get("keyword").trim();
    e.currentTarget.reset();
    push({ pathname: "/", query: keyword ? { keyword } : {} });
  }
  return (
    <header className="top">
      <nav aria-label="Main">
        <Logo priority />
        {link("/", "Projects", pathname === "/" || pathname.startsWith("/projects"))}
        {user && link("/account", "My projects", pathname === "/account" || pathname.startsWith("/account/["))}
        <a className="tab wide" href="https://www.carbontrace.in/methodology">How we measure</a>
        <span className="gap" />
        {pathname !== "/" && ( // the home page has its own, bigger search
          <form role="search" className="find" onSubmit={find}><input name="keyword" type="search" aria-label="Find a project" placeholder="Find a project" /></form>
        )}
        {user === null && link("/login", "Log in", pathname === "/login")}
        {user && <Account />}
        <Link href="/account/new" className="btn primary">Add a project</Link>
      </nav>
    </header>
  );
}

export function Footer() {
  const { user } = useUser();
  return (
    <footer className="foot">
      <Terrain seed="foothills-3" colors={WORLD} low="left" scale={1.5} />
      <div className="wrap">
        <div className="foot-about">
          <Logo />
          <p>A public record of carbon projects: where each one is, who checked it and how far through review it has come.</p>
        </div>
        <nav aria-label="Registry">
          <h2>Registry</h2>
          <Link href="/">All projects</Link>
          <Link href="/account/new">Add a project</Link>
          {user ? <Link href="/account">My projects</Link> : <Link href="/signup">Create an account</Link>}
        </nav>
        <nav aria-label="CarbonTrace website">
          <h2>Your own footprint</h2>
          <a href="https://www.carbontrace.in/travelcalculator">Travel calculator</a>
          <a href="https://www.carbontrace.in/lifestylecalculator">Lifestyle calculator</a>
          <a href="https://www.carbontrace.in/methodology">How we measure</a>
        </nav>
        <p className="foot-by">CarbonTrace is made by <a href="https://encampadventures.com">Encamp Adventures</a>.</p>
      </div>
    </footer>
  );
}
