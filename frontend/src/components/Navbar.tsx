import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, ArrowRight, ChevronDown, LayoutDashboard, MessageSquare, Trophy, Cpu, HelpCircle, ShieldCheck, Users, BookOpen } from 'lucide-react';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [isMobileFiturOpen, setIsMobileFiturOpen] = useState(false);
  const [isMobileTentangOpen, setIsMobileTentangOpen] = useState(false);

  const [isFiturDropdownOpen, setIsFiturDropdownOpen] = useState(false);
  const [isTentangDropdownOpen, setIsTentangDropdownOpen] = useState(false);

  const isLandingPage = location.pathname === '/';

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const onScrollTo = (sectionId: string) => {
    if (isLandingPage) {
      const element = document.getElementById(sectionId);
      if (element) element.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/');
      setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) element.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  };

  const handleScrollLink = (sectionId: string) => {
    setIsMobileMenuOpen(false);
    onScrollTo(sectionId);
  };

  const handleSubpageLink = (path: string) => {
    setIsMobileMenuOpen(false);
    setIsMobileFiturOpen(false);
    setIsMobileTentangOpen(false);
    setIsFiturDropdownOpen(false);
    setIsTentangDropdownOpen(false);
    navigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentPage = isLandingPage ? 'landing' : location.pathname;
  const isFiturPage = currentPage.startsWith('/fitur');
  const isTentangPage = currentPage.startsWith('/tentang') || currentPage === '/about' || currentPage === '/panduan';

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled || currentPage !== 'landing'
          ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-100/80 py-3.5'
          : 'bg-transparent py-5'
      }`}
      id="main-navigation"
    >
      <div className="mx-auto max-w-[1440px] px-[clamp(16px,5vw,96px)]">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div
            className="flex items-center cursor-pointer"
            onClick={() => handleSubpageLink('/')}
            id="navbar-logo-container"
          >
            <span className="font-poppins text-2xl font-extrabold tracking-tight">
              <span className="text-[#70D6C8]">giftu</span>
              <span className="text-slate-400 ml-1">point</span>
            </span>
          </div>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center space-x-6 text-sm font-semibold text-slate-600" id="navbar-desktop-menu">

            {/* Fitur Utama Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setIsFiturDropdownOpen(true)}
              onMouseLeave={() => setIsFiturDropdownOpen(false)}
            >
              <button
                className={`flex items-center space-x-1 py-2 hover:text-brand-primary transition-colors cursor-pointer ${
                  isFiturPage ? 'text-brand-primary' : ''
                }`}
              >
                <span>Fitur Utama</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isFiturDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isFiturDropdownOpen && (
                <div className="absolute top-full left-0 w-72 bg-white border border-slate-100 rounded-2xl shadow-xl p-4 mt-1 animate-fadeIn grid grid-cols-1 gap-1">
                  <button
                    onClick={() => handleSubpageLink('/fitur/analitik')}
                    className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left"
                  >
                    <LayoutDashboard className="h-5 w-5 text-brand-primary mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-950 text-xs">Analitik & Kasir</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Pantau performa & kelola transaksi harian</p>
                    </div>
                  </button>
                  <button
                    onClick={() => handleSubpageLink('/fitur/whatsapp')}
                    className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left"
                  >
                    <MessageSquare className="h-5 w-5 text-emerald-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-950 text-xs">Integrasi Whatsapp</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Notifikasi otomatis & bot interaktif</p>
                    </div>
                  </button>
                  <button
                    onClick={() => handleSubpageLink('/fitur/gamifikasi')}
                    className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left"
                  >
                    <Trophy className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-950 text-xs">Gamifikasi</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Tiers, misi belanja, & Eco-Points</p>
                    </div>
                  </button>
                  <button
                    onClick={() => handleSubpageLink('/fitur/api')}
                    className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left"
                  >
                    <Cpu className="h-5 w-5 text-purple-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-950 text-xs">API</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Koneksi POS mudah lewat API & Webhooks</p>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Cara Kerja Link */}
            <button
              onClick={() => handleScrollLink('cara-kerja')}
              className="hover:text-brand-primary transition-colors cursor-pointer py-2"
            >
              Cara Kerja
            </button>

            {/* Simulator Bisnis Link */}
            <button
              onClick={() => handleScrollLink('roi-calculator-section')}
              className="hover:text-brand-primary transition-colors cursor-pointer py-2"
            >
              Simulator Bisnis
            </button>

            {/* Paket Harga Link */}
            <button
              onClick={() => handleScrollLink('harga')}
              className="hover:text-brand-primary transition-colors cursor-pointer py-2"
            >
              Paket Harga
            </button>

            {/* Tentang Giftu Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setIsTentangDropdownOpen(true)}
              onMouseLeave={() => setIsTentangDropdownOpen(false)}
            >
              <button
                className={`flex items-center space-x-1 py-2 hover:text-brand-primary transition-colors cursor-pointer ${
                  isTentangPage ? 'text-brand-primary' : ''
                }`}
              >
                <span>Tentang Giftu</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isTentangDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isTentangDropdownOpen && (
                <div className="absolute top-full right-0 w-72 bg-white border border-slate-100 rounded-2xl shadow-xl p-4 mt-1 animate-fadeIn grid grid-cols-1 gap-1">
                  <button
                    onClick={() => handleSubpageLink('/about')}
                    className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left"
                  >
                    <Users className="h-5 w-5 text-indigo-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-950 text-xs">Siapa Kami?</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Visi, misi, dan nilai-nilai Giftupoint</p>
                    </div>
                  </button>
                  <button
                    onClick={() => handleSubpageLink('/panduan')}
                    className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left"
                  >
                    <BookOpen className="h-5 w-5 text-teal-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-950 text-xs">Panduan Pengguna</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Langkah mudah mengoperasikan sistem</p>
                    </div>
                  </button>
                  <button
                    onClick={() => handleSubpageLink('/tentang/terms')}
                    className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left"
                  >
                    <ShieldCheck className="h-5 w-5 text-slate-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-950 text-xs">Terms & Conditions</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Syarat dan aturan penggunaan layanan</p>
                    </div>
                  </button>
                  <button
                    onClick={() => handleSubpageLink('/tentang/tanya-kami')}
                    className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left"
                  >
                    <HelpCircle className="h-5 w-5 text-pink-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-950 text-xs">Tanya Kami</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Support, Kontak & Tanya Jawab (FAQ)</p>
                    </div>
                  </button>
                </div>
              )}
            </div>

          </div>

          {/* Action Button */}
          <div className="hidden md:flex items-center space-x-3" id="navbar-desktop-cta">
            <button
              onClick={() => navigate('/login')}
              className="flex items-center rounded-xl bg-brand-primary px-4 py-2 text-sm font-bold text-white shadow-md shadow-brand-primary/15 hover:bg-brand-primary-hover transition-all cursor-pointer"
            >
              Login Merchant
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-50 transition-all"
              id="mobile-menu-hamburger"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Panel */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white/98 border-b border-slate-100 py-4 px-4 shadow-lg animate-fadeIn max-h-[85vh] overflow-y-auto" id="navbar-mobile-panel">
          <div className="flex flex-col space-y-4 text-left font-bold text-slate-700">

            {/* Fitur Utama Mobile Accordion */}
            <div className="border-b border-slate-100 pb-2">
              <button
                onClick={() => setIsMobileFiturOpen(!isMobileFiturOpen)}
                className="flex items-center justify-between w-full py-2 hover:text-brand-primary text-left font-bold text-slate-800"
              >
                <span>Fitur Utama</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isMobileFiturOpen ? 'rotate-180' : ''}`} />
              </button>

              {isMobileFiturOpen && (
                <div className="pl-4 pt-2 pb-1 flex flex-col space-y-2.5 text-sm font-semibold text-slate-600">
                  <button onClick={() => handleSubpageLink('/fitur/analitik')} className="hover:text-brand-primary text-left">Analitik & Kasir</button>
                  <button onClick={() => handleSubpageLink('/fitur/whatsapp')} className="hover:text-brand-primary text-left">Integrasi Whatsapp</button>
                  <button onClick={() => handleSubpageLink('/fitur/gamifikasi')} className="hover:text-brand-primary text-left">Gamifikasi</button>
                  <button onClick={() => handleSubpageLink('/fitur/api')} className="hover:text-brand-primary text-left">API</button>
                </div>
              )}
            </div>

            {/* Cara Kerja Mobile Link */}
            <button
              onClick={() => handleScrollLink('cara-kerja')}
              className="py-2 hover:text-brand-primary text-left border-b border-slate-100 cursor-pointer text-slate-800"
            >
              Cara Kerja
            </button>

            {/* Simulator Bisnis Mobile Link */}
            <button
              onClick={() => handleScrollLink('roi-calculator-section')}
              className="py-2 hover:text-brand-primary text-left border-b border-slate-100 cursor-pointer text-slate-800"
            >
              Simulator Bisnis
            </button>

            {/* Paket Harga Mobile Link */}
            <button
              onClick={() => handleScrollLink('harga')}
              className="py-2 hover:text-brand-primary text-left border-b border-slate-100 cursor-pointer text-slate-800"
            >
              Paket Harga
            </button>

            {/* Tentang Giftu Mobile Accordion */}
            <div className="border-b border-slate-100 pb-2">
              <button
                onClick={() => setIsMobileTentangOpen(!isMobileTentangOpen)}
                className="flex items-center justify-between w-full py-2 hover:text-brand-primary text-left font-bold text-slate-800"
              >
                <span>Tentang Giftu</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isMobileTentangOpen ? 'rotate-180' : ''}`} />
              </button>

              {isMobileTentangOpen && (
                <div className="pl-4 pt-2 pb-1 flex flex-col space-y-2.5 text-sm font-semibold text-slate-600">
                  <button onClick={() => handleSubpageLink('/about')} className="hover:text-brand-primary text-left">Siapa Kami?</button>
                  <button onClick={() => handleSubpageLink('/panduan')} className="hover:text-brand-primary text-left">Panduan Pengguna</button>
                  <button onClick={() => handleSubpageLink('/tentang/terms')} className="hover:text-brand-primary text-left">Terms & Conditions</button>
                  <button onClick={() => handleSubpageLink('/tentang/tanya-kami')} className="hover:text-brand-primary text-left">Tanya Kami</button>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  navigate('/login');
                }}
                className="w-full text-center rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-primary-hover cursor-pointer"
              >
                Login Merchant
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
