import type { Metadata } from "next";
import { PassengerApp } from "@/components/passenger/PassengerApp";

export const metadata: Metadata = {
  title: "Passenger · Addis Fare Prototype",
};

export default function PassengerPage() {
  return <PassengerApp />;
}
