import type { Metadata } from "next";
import { WeyalaApp } from "@/components/weyala/WeyalaApp";

export const metadata: Metadata = {
  title: "Weyala · Addis Fare Prototype",
};

export default function WeyalaPage() {
  return <WeyalaApp />;
}
