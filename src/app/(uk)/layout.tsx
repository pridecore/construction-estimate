import type { Metadata } from "next";
import { Root } from "../root";

export const metadata: Metadata = { title: "Основа Буд · Кошторис і факт" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Root lang="uk">{children}</Root>;
}
