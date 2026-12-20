'use client';

const WA_TEXT = "Hi Alza Chemicals, I'm interested in your products.";

export function ContactFloat({ phone, whatsapp }: { phone: string; whatsapp: string }) {
  const wa = whatsapp.replace(/\D/g, '');
  const tel = phone.replace(/[^\d+]/g, '');
  if (!wa && !tel) return null;
  return (
    // data-contact-float: hidden on admin pages (see globals.css).
    <div className="fixed right-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-40 flex flex-col gap-3" data-contact-float>
      {wa && (
        <a
          className="inline-flex size-[52px] items-center justify-center rounded-full text-white shadow-[0_6px_18px_rgba(17,24,39,0.25)] transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transition-none sm:size-14 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 bg-[#1fa855]"
          href={`https://wa.me/${wa}?text=${encodeURIComponent(WA_TEXT)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Alza Chemicals on WhatsApp"
        >
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
            <path
              fill="currentColor"
              d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm0 18.15a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.54-3.7 8.24-8.24 8.24Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z"
            />
          </svg>
        </a>
      )}
      {tel && (
        <a className="inline-flex size-[52px] items-center justify-center rounded-full text-white shadow-[0_6px_18px_rgba(17,24,39,0.25)] transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transition-none sm:size-14 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 bg-primary" href={`tel:${tel}`} aria-label={`Call Alza Chemicals on ${phone}`}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
            <path
              fill="currentColor"
              d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2Z"
            />
          </svg>
        </a>
      )}
    </div>
  );
}

export default ContactFloat;
