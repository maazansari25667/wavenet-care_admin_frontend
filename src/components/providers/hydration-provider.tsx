"use client";
import { useEffect, useState } from "react";

export function HydrationProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    
    // Clean up any problematic body classes that might cause hydration mismatches
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          const body = document.body;
          // Remove any potentially problematic classes that might be added by external libraries
          if (body.classList.contains('ud-body-normal')) {
            body.classList.remove('ud-body-normal');
          }
        }
      });
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class']
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  return <>{children}</>;
}