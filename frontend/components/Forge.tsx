"use client";
import Link from "next/link";
import {
  ImageIcon,
  FileText,
  Table2,
  ScanText,
  LogOut,
  ArrowUpRight,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLogout } from "@/hooks/useLogout";
import { useMe } from "@/hooks/useMe";

export const tools = {
  IMAGE: {
    name: "Image compression",
    icon: ImageIcon,
    detail: "Resize and compress images into lightweight JPEGs.",
  },
  PDF: {
    name: "PDF extraction",
    icon: FileText,
    detail: "Preview text and check page and character counts.",
  },
  CSV: {
    name: "CSV cleanup",
    icon: Table2,
    detail: "Remove duplicate rows and summarize columns.",
  },
  OCR: {
    name: "Image OCR",
    icon: ScanText,
    detail: "Turn printed English text into editable copy.",
  },
};
export type Kind = keyof typeof tools;
export const kinds = Object.keys(tools) as Kind[];
export function Brand() {
  return (
    <Link href="/" className="brand">
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="currentColor"
        aria-hidden
      >
        <path d="M2 10 18 2l16 8-16 8zM2 18l5-2.5L18 21l11-5.5 5 2.5-16 8zM2 26l5-2.5L18 29l11-5.5 5 2.5-16 8z" />
      </svg>
      QueueForge
    </Link>
  );
}
export function Header({ workspace = false }: { workspace?: boolean }) {
  const { data } = useMe();
  const user = data?.data;
  const logout = useLogout();
  const client = useQueryClient();
  return (
    <header>
      <div className="wrap bar">
        <Brand />
        {!workspace && (
          <nav>
            <a href="#tools">Tools</a>
            <a href="#process">How it works</a>
            <a
              href="https://github.com/Harshgg1/QueueForge"
              target="_blank"
              rel="noreferrer"
            >
              GitHub <ArrowUpRight size={15} />
            </a>
          </nav>
        )}
        <div className="actions">
          {workspace ? (
            <>
              <span className="username">{user?.name}</span>
              <button
                className="btn small outline"
                disabled={logout.isPending}
                onClick={() =>
                  logout.mutate(undefined, {
                    onSuccess: () => {
                      client.clear();
                      window.location.assign("/login");
                    },
                  })
                }
              >
                Sign out <LogOut size={15} />
              </button>
            </>
          ) : user ? (
            <Link className="btn small" href="/dashboard">
              Dashboard <ArrowUpRight size={16} />
            </Link>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link className="btn small" href="/signup">
                Get started <ArrowUpRight size={16} />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
export function Status({ value }: { value: string }) {
  return <span className={"status " + value}>{value.toLowerCase()}</span>;
}
export function Footer() {
  return (
    <footer className="wrap">
      <Brand />
      <span>© {new Date().getFullYear()} QueueForge</span>
      <a href="https://github.com/Harshgg1/QueueForge">Source on GitHub ↗</a>
    </footer>
  );
}
