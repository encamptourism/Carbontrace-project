import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { logout, useUser } from "@/lib/api";
import Photo from "@/components/Photo";

const Logo = (props) => <Link href="/" className="logo"><Image src="/brand/logo-white.png" alt="CarbonTrace" width={143} height={38} unoptimized {...props} /></Link>;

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

// Pages where someone is already adding a project or logging in don't need asking again.
const NO_ASK = ["/account/new", "/account/[id]/edit", "/login", "/signup", "/forgot-password", "/reset-password/[token]", "/activate/[token]"];

export function Footer() {
  const { user } = useUser();
  const { pathname } = useRouter();
  return (
    <footer className="foot">
      <div className="backdrop"><Photo id="brahmaputra" /></div>
      <div className="wrap">
        {!NO_ASK.includes(pathname) && (
          <div className="foot-ask">
            <h2>Put your project on the register</h2>
            <Link href="/account/new" className="btn">Add a project</Link>
          </div>
        )}
        <div className="foot-links">
          <div className="foot-about">
            <Logo />
            <p>The public register of carbon projects checked by CarbonTrace.</p>
          </div>
          <nav aria-label="Registry">
            <h3>Registry</h3>
            <Link href="/#register">All projects</Link>
            {user ? <Link href="/account">My projects</Link> : <><Link href="/login">Log in</Link><Link href="/signup">Create an account</Link></>}
          </nav>
          <nav aria-label="Your own footprint">
            <h3>Your own footprint</h3>
            <a href="https://www.carbontrace.in/travelcalculator">Travel calculator</a>
            <a href="https://www.carbontrace.in/lifestylecalculator">Lifestyle calculator</a>
          </nav>
          <nav aria-label="About CarbonTrace">
            <h3>About us</h3>
            <a href="https://www.carbontrace.in">CarbonTrace website</a>
            <a href="https://www.carbontrace.in/methodology">How we measure</a>
          </nav>
        </div>
        <div className="foot-by">
          <p>Made by <a href="https://encampadventures.com">Encamp Adventures</a></p>
          <p>Evening on the Brahmaputra. <Link href="/photos">Photo credits</Link></p>
        </div>
      </div>
    </footer>
  );
}
