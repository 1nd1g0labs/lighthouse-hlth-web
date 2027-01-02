'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LighthouseBeam } from '@/components/icons';

// Every resource on the home page, in the home page's order.
const resourceLinks = [
  { href: '/colorado-medicaid-directory', label: 'Medicaid Directory Check' },
  { href: '/carbon', label: 'CliniCarbon' },
  { href: '/front-range-health-map', label: 'Health Map' },
  { href: '/colorado-claims-data', label: 'Claims Data Guide' },
  { href: '/colorado-health-insurance', label: 'Insurance Simulator' },
  { href: '/audit', label: 'Vital Signs' },
];
const navLinks = [{ href: '/blog', label: 'Blog' }];

export function Nav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const resourcesRef = useRef<HTMLDivElement>(null);

  // The list closes on Escape and on a click or a tab anywhere outside it.
  useEffect(() => {
    if (!resourcesOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setResourcesOpen(false);
    };
    const onOutside = (event: MouseEvent | FocusEvent) => {
      if (!resourcesRef.current?.contains(event.target as Node)) setResourcesOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('focusin', onOutside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('focusin', onOutside);
    };
  }, [resourcesOpen]);

  return (
    <header className="sticky top-0 z-50">
      <nav className="border-b border-white/10 bg-forest/65 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <LighthouseBeam className="text-primary" size={24} />
            <span className="font-display text-[15px] font-semibold tracking-tight text-white">
              Lighthouse HLTH
            </span>
          </Link>

          {/* Desktop */}
          <div className="hidden items-center gap-7 md:flex">
            <div ref={resourcesRef} className="relative">
              <button
                type="button"
                aria-expanded={resourcesOpen}
                aria-controls="nav-resources"
                onClick={() => setResourcesOpen(!resourcesOpen)}
                className="flex items-center gap-1.5 rounded-sm text-[13px] font-medium text-white/70 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white aria-expanded:text-white"
              >
                Resources
                <ChevronDown size={14} aria-hidden="true" className={resourcesOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
              </button>
              {resourcesOpen && (
                <ul id="nav-resources" className="absolute left-0 top-full mt-4 w-64 rounded-sm border border-white/15 bg-forest py-2 shadow-xl">
                  {resourceLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="block px-4 py-2.5 text-[13px] font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:bg-white/10 focus-visible:text-white focus-visible:outline-none"
                        onClick={() => setResourcesOpen(false)}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[13px] font-medium text-white/70 transition-colors hover:text-white"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/contact"
              className="rounded-full bg-primary px-5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-forest-700"
            >
              Contact us →
            </Link>
          </div>

          {/* Mobile toggle */}
          <button
            className="flex h-11 w-11 items-center justify-center text-white md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="overflow-hidden border-b border-white/10 bg-forest/80 backdrop-blur-xl md:hidden"
          >
            <div className="px-6 py-4">
              {resourceLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="block py-3 text-sm text-white/80"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="block py-3 text-sm text-white/80"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/contact"
                className="mt-3 block rounded-full bg-primary px-5 py-3 text-center text-sm font-semibold text-white"
                onClick={() => setMobileOpen(false)}
              >
                Contact us →
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
