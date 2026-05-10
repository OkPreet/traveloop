'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import styles from "./Sidebar.module.css";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: "🏠" },
  { href: "/trips", label: "My Trips", icon: "🗺️" },
  { href: "/trips/create", label: "Plan a Trip", icon: "✈️" },
  { href: "/cities", label: "Explore Cities", icon: "🌍" },
  { href: "/activities", label: "Activities", icon: "🎯" },
  { href: "/community", label: "Community", icon: "👥" },
  { href: "/profile", label: "Profile", icon: "👤" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <aside className={styles.sidebar}>
      {/* Logo */}
      <div className={styles.logo}>
        <div className={styles.logoIcon}>✈</div>
        <span className={styles.logoText}>Traveloop</span>
      </div>

      {/* Navigation */}
      <nav className={styles.nav}>
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navItem} ${isActive ? styles.active : ""}`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span className={styles.navLabel}>{item.label}</span>
              {isActive && <span className={styles.activeBar} />}
            </Link>
          );
        })}

        {session?.user && (session.user as { role?: string }).role === "admin" && (
          <Link
            href="/admin"
            className={`${styles.navItem} ${pathname === "/admin" ? styles.active : ""}`}
          >
            <span className={styles.navIcon}>⚙️</span>
            <span className={styles.navLabel}>Admin</span>
          </Link>
        )}
      </nav>

      {/* User section */}
      <div className={styles.userSection}>
        {session?.user && (
          <>
            <div className={styles.userCard}>
              <div className={styles.userAvatar}>
                {session.user.image ? (
                  <img src={session.user.image} alt={session.user.name || ""} />
                ) : (
                  <span>{session.user.name?.[0]?.toUpperCase() || "U"}</span>
                )}
              </div>
              <div className={styles.userInfo}>
                <p className={styles.userName}>{session.user.name}</p>
                <p className={styles.userEmail}>{session.user.email}</p>
              </div>
            </div>
            <button className={styles.signOutBtn} onClick={() => signOut({ callbackUrl: "/login" })}>
              <span>↪</span> Sign Out
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
