import { useEffect, useState } from "react";
import { getAllBirds, type CollectedBird, seedDemoIfEmpty } from "@/lib/collection";

export function useCollection() {
  const [birds, setBirds] = useState<CollectedBird[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    seedDemoIfEmpty();
    const sync = () => setBirds(getAllBirds());
    sync();
    setReady(true);
    const onChange = () => sync();
    window.addEventListener("aviarium:collection-changed", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("aviarium:collection-changed", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  return { birds, ready };
}
