'use client';

import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api';

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
}

export function ContactModal({ open, onClose }: ContactModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    setErrorText('');

    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, message }),
      });
      setStatus('sent');
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setErrorText(
        err instanceof Error ? err.message : 'Unable to send message right now.',
      );
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[32px] border border-[#D7E2EA]/25 bg-[#0C0C0C] p-6 sm:p-8 text-[#D7E2EA]"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold uppercase tracking-wider">
                Start a Project
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close contact dialog"
                className="p-2 rounded-full border border-[#D7E2EA]/20 hover:bg-[#D7E2EA]/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {status === 'sent' ? (
              <div className="py-8 text-center space-y-4">
                <p className="text-lg font-medium">Message received!</p>
                <p className="text-sm text-[#D7E2EA]/70">
                  Thanks for reaching out. I&apos;ll get back to you soon.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('idle');
                    onClose();
                  }}
                  className="rounded-full border border-[#D7E2EA] px-6 py-2 text-xs uppercase tracking-widest hover:bg-[#D7E2EA]/10 cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-widest text-[#D7E2EA]/70 mb-1.5">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-2xl border border-[#D7E2EA]/20 bg-[#141414] px-4 py-3 text-sm text-[#D7E2EA] outline-none focus:border-[#D7E2EA]"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-[#D7E2EA]/70 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-[#D7E2EA]/20 bg-[#141414] px-4 py-3 text-sm text-[#D7E2EA] outline-none focus:border-[#D7E2EA]"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-[#D7E2EA]/70 mb-1.5">
                    Project Details
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell me about your 3D / web project..."
                    className="w-full rounded-2xl border border-[#D7E2EA]/20 bg-[#141414] px-4 py-3 text-sm text-[#D7E2EA] outline-none focus:border-[#D7E2EA] resize-none"
                  />
                </div>

                {status === 'error' && (
                  <p className="text-xs text-red-400">{errorText}</p>
                )}

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="w-full rounded-full py-3.5 text-xs sm:text-sm font-medium uppercase tracking-widest text-white cursor-pointer disabled:opacity-60"
                  style={{
                    background:
                      'linear-gradient(123deg, #18011F 7%, #B600A8 37%, #7621B0 72%, #BE4C00 100%)',
                    outline: '2px solid #FFFFFF',
                    outlineOffset: '-3px',
                  }}
                >
                  {status === 'submitting' ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
