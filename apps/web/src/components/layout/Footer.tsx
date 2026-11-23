import React from 'react';
import { ShieldCheck, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {


  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand info */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight text-white">
                Medi<span className="text-emerald-400">Find</span>
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                PWA / Open Health
              </span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              MediFind provides transparent, deterministic medicine equivalence mapping and real-time pharmacy availability, empowering Indian citizens to make safe and economical healthcare decisions.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Strict 7-Parameter Deterministic Clinical Equivalence Engine</span>
            </div>
          </div>

          {/* Government Initiatives */}
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase mb-3">
              Public Initiatives
            </h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <a
                  href="https://janaushadhi.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-emerald-400 min-h-[44px] sm:min-h-0 py-1 transition-colors"
                >
                  <span>PMBJP Jan Aushadhi</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.nppaindia.nic.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-emerald-400 min-h-[44px] sm:min-h-0 py-1 transition-colors"
                >
                  <span>NPPA (Pharma Sahi Daam)</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://pmjay.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-emerald-400 min-h-[44px] sm:min-h-0 py-1 transition-colors"
                >
                  <span>Ayushman Bharat (PM-JAY)</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          {/* Portals & Legal */}
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase mb-3">
              Portals & Standards
            </h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <span className="block py-1">WCAG 2.2 AA Accessible</span>
              </li>
              <li>
                <span className="block py-1">Zero Commercial Affiliation</span>
              </li>
              <li>
                <span className="block py-1">CDSCO &amp; Indian Pharmacopoeia Aligned</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Regulatory disclaimer */}
        <div className="mt-8 pt-8 border-t border-slate-800 text-xs text-slate-400 space-y-2">
          <p>
            <strong>Disclaimer:</strong> The medicine information provided on MediFind is intended exclusively for educational and pricing transparency purposes. Clinical equivalence determinations are calculated through deterministic pharmacological matching and validation by registered pharmacists. MediFind does not dispense medication or substitute for clinical medical advice from a qualified doctor.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <p>&copy; {new Date().getFullYear()} MediFind. Built for Indian Healthcare Transparency.</p>
            <p className="flex items-center gap-1 text-slate-400">
              Open standards with OpenStreetMap &amp; Ministry data
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
