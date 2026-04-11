import { Icon } from "@iconify/react";

export default function Navbar() {
  return (
    <>
      <header className="border-b border-zinc-900 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-zinc-100 rounded-lg flex items-center justify-center">
              <Icon icon="academicons:open-data" width="24" height="24" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white uppercase">
              Talk<span className="text-2xl"> 2 </span>Data
            </span>
            <span className="px-2 py-0.5 bg-zinc-800 text-zinc-400 text-[10px] font-bold rounded uppercase tracking-widest">
              v1.0
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <a
              href="#"
              className="text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              Documentation
            </a>
            <a
              href="#"
              className="text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              API Reference
            </a>
          </nav>
          <div className="flex items-center gap-4">
            <button className="p-2 text-zinc-400 hover:text-zinc-100 transition-colors">
              <Icon icon="bytesize:github" width="24" height="24" />
            </button>
            <div className="h-4 w-px bg-zinc-800" />
            <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 rounded-full border border-zinc-800">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                System Online
              </span>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
