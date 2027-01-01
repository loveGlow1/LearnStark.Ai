"use client";

import { usePathname } from "next/navigation";

// A floating "Chat on WhatsApp" button on the public pages. It only appears once NEXT_PUBLIC_WHATSAPP_NUMBER is set in Vercel
// (international format, digits only, e.g. 2348012345678), so no placeholder number can ever show.
const NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, "");
const HIDE = ["/dashboard", "/admin", "/login", "/reset-password", "/welcome", "/checkout"];

export default function WhatsAppButton() {
  const path = usePathname() || "/";
  if (!NUMBER || NUMBER.length < 10 || HIDE.some((p) => path.startsWith(p))) return null;
  const text = encodeURIComponent("Hi! I'd like to know more about Learn Stark AI Video Academy.");
  return (
    <a className="wa-fab" href={`https://wa.me/${NUMBER}?text=${text}`} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
      <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" fill="currentColor"><path d="M16.04 3C9.4 3 4 8.36 4 14.95c0 2.1.56 4.15 1.62 5.95L4 27l6.27-1.6a12.1 12.1 0 0 0 5.77 1.47h.01C22.67 26.87 28 21.5 28 14.92 28 8.34 22.68 3 16.04 3Zm0 21.8h-.01a10 10 0 0 1-5.1-1.4l-.37-.22-3.72.95.99-3.6-.24-.37a9.8 9.8 0 0 1-1.5-5.2c0-5.44 4.5-9.87 10.04-9.87 5.53 0 10.03 4.43 10.03 9.87 0 5.44-4.5 9.84-10.12 9.84Zm5.5-7.37c-.3-.15-1.78-.87-2.05-.97-.28-.1-.48-.15-.68.15-.2.3-.78.97-.95 1.17-.18.2-.35.22-.65.07-.3-.15-1.27-.46-2.42-1.47-.9-.79-1.5-1.77-1.67-2.07-.18-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.68-1.62-.93-2.22-.25-.58-.5-.5-.68-.5h-.58c-.2 0-.52.07-.8.37-.27.3-1.04 1-1.04 2.45 0 1.44 1.07 2.84 1.22 3.04.15.2 2.1 3.2 5.08 4.48.7.3 1.26.48 1.7.62.72.22 1.37.2 1.88.12.58-.08 1.78-.72 2.03-1.42.25-.7.25-1.3.18-1.42-.08-.13-.28-.2-.58-.35Z"/></svg>
      <span>Chat with us</span>
    </a>
  );
}
