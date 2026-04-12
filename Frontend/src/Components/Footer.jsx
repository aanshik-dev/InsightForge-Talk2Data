import { Icon } from "@iconify/react";

export default function Footer() {
  return (
    <>
      <footer className="border-t border-zinc-900 py-12 mt-24">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3 opacity-50 text-white">
            <Icon icon="academicons:open-data" width="24" height="24" />
            <span className="font-bold tracking-tight">Talk 2 Data</span>
          </div>
          <p className="text-zinc-600 text-xs tracking-widest uppercase font-medium">
            © 2026 Talk 2 Data Systems. Built for the Hackathon.
          </p>
          <div className="flex gap-6 text-zinc-500 text-xs font-medium uppercase tracking-widest">
            <a href="#" className="hover:text-zinc-100 transition-colors">
              Privacy
            </a>
            <a href="#" className="hover:text-zinc-100 transition-colors">
              Terms
            </a>
            <a href="#" className="hover:text-zinc-100 transition-colors">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
