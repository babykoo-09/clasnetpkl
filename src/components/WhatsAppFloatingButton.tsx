import React from 'react';
import { buildWhatsappHref, formatWhatsappDisplay } from '../lib/whatsapp';

interface WhatsAppFloatingButtonProps {
  phone?: string;
  prefillMessage?: string;
}

export function WhatsAppFloatingButton({
  phone,
  prefillMessage,
}: WhatsAppFloatingButtonProps) {
  const href = buildWhatsappHref(phone, prefillMessage);
  const formattedPhone = formatWhatsappDisplay(phone);

  return (
    <div className="fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-[95]">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Hubungi Admin Clasnet via WhatsApp (${formattedPhone})`}
        title={`Chat WhatsApp (${formattedPhone})`}
        className="group inline-flex items-center gap-2.5 rounded-full bg-[#15803D] hover:bg-[#166534] text-[#FFFFFF] h-12 w-12 sm:w-auto sm:h-11 justify-center sm:px-4 shadow-[0_10px_28px_rgba(21,128,61,0.34)] border border-[#22C55E]/35 transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5 shrink-0 fill-current"
        >
          <path d="M12.04 2C6.51 2 2.02 6.49 2.02 12.02c0 1.77.46 3.5 1.34 5.02L2 22l5.09-1.33a9.98 9.98 0 0 0 4.95 1.31h.01c5.52 0 10.01-4.49 10.01-10.02C22.06 6.49 17.56 2 12.04 2zm5.82 14.17c-.25.7-1.44 1.34-2 1.42-.51.08-1.15.11-1.86-.12-.43-.14-.99-.32-1.7-.63-2.99-1.29-4.94-4.3-5.09-4.5-.15-.2-1.22-1.62-1.22-3.09 0-1.47.77-2.19 1.05-2.49.27-.3.6-.37.8-.37.2 0 .4 0 .58.01.19.01.44-.07.69.53.25.6.86 2.09.94 2.24.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.39-.45.52-.15.15-.31.31-.13.61.18.3.79 1.3 1.7 2.11 1.17 1.04 2.15 1.37 2.45 1.52.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.36.08.13.08.76-.17 1.46z" />
        </svg>
        <span className="hidden sm:inline text-xs font-semibold tracking-wide whitespace-nowrap">
          Chat WhatsApp
        </span>
      </a>
    </div>
  );
}
