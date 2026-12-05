import { useEffect, useState } from "react";

// Menunda perubahan nilai sampai user berhenti mengetik selama `delay` ms,
// supaya tidak mengirim request ke backend di setiap ketukan tombol
export function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
