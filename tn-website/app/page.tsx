import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { Stack } from "@/components/Stack";
import { Status } from "@/components/Status";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <HowItWorks />
        <Stack />
        <Status />
      </main>
      <Footer />
    </>
  );
}
