import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Gift } from "lucide-react";
import useAuthStore from "../stores/authStore";
import { authAPI, registrationAPI } from "../services/api";

// Check if current domain is demo environment
const isDemoMode = () => {
  const hostname = window.location.hostname;
  return (
    hostname.includes("demo.") ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  );
};

// Email validation function
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Required field label component
const RequiredLabel = ({ children, isDemo }) => (
  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
    {children} {!isDemo && <span className="text-red-500">*</span>}
  </label>
);

// Login Category Button Component
const LoginCategoryButton = ({ label, isActive, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex-1 py-3.5 text-xs font-black uppercase tracking-widest rounded-xl focus:outline-none transition-all ${
      isActive
        ? "bg-brand-purple text-white shadow-lg border-2 border-slate-900"
        : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
    }`}
  >
    {label}
  </button>
);

// Category labels
const CATEGORY_LABELS = {
  owner: "Pemilik Bisnis",
  kasir: "Kasir",
};

export default function Login() {
  const navigate = useNavigate();
  const [category, setCategory] = useState("owner"); // 'owner' or 'kasir'
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [token, setToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [forgotPasswordSent, setForgotPasswordSent] = useState(false);
  const [showEmailNotVerified, setShowEmailNotVerified] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [resendingSent, setResendingSent] = useState(false);

  // Scroll to top when page loads
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const isDemo = isDemoMode();

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm();

  // Handle forgot password
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!forgotPasswordEmail) {
      setError("Masukkan email Anda");
      return;
    }
    if (!isValidEmail(forgotPasswordEmail)) {
      setError("Format email tidak valid");
      return;
    }
    setIsLoading(true);
    setError("");

    try {
      await authAPI.forgotPassword(forgotPasswordEmail);
      setForgotPasswordSent(true);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Gagal mengirim email reset password",
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Demo mode login (bypass validation)
  const demoLogin = (role) => {
    const fakeUser = {
      user_id: `${role}-demo-123`,
      id: `${role}-demo-123`,
      email: `${role}@demo.com`,
      full_name: role === "owner" ? "Demo Owner" : "Demo Kasir",
      role: role,
      store_id: "store-demo-123",
      store_name: "Toko Demo GiftuPoint",
      access_code: "DEMO-88",
    };

    const fakeToken = `demo-jwt-token-${role}-123`;

    localStorage.setItem("token", fakeToken);
    localStorage.setItem("user", JSON.stringify(fakeUser));
    localStorage.setItem("accessCode", "DEMO-88");

    useAuthStore.setState({
      user: fakeUser,
      token: fakeToken,
      isAuthenticated: true,
      accessCode: "DEMO-88",
    });

    navigate("/dashboard");
  };

  // Production login (real validation)
  const onSubmit = async (data) => {
    setIsLoading(true);
    // Don't clear error here - only clear on success

    // Demo mode: bypass validation
    if (isDemo) {
      demoLogin("owner");
      setIsLoading(false);
      return;
    }

    // Production mode: real login
    try {
      const response = await authAPI.login({
        email: data.email,
        password: data.password,
      });

      const { access_token, user, access_code } = response.data;

      // Clear error on success
      setError("");

      localStorage.setItem("token", access_token);
      localStorage.setItem("user", JSON.stringify(user));
      if (access_code) {
        localStorage.setItem("accessCode", access_code);
      }

      useAuthStore.setState({
        user: user,
        token: access_token,
        isAuthenticated: true,
        accessCode: access_code || null,
      });

      // Redirect based on user role
      if (user.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      const errorDetail = err.response?.data?.detail;
      if (errorDetail === "EMAIL_NOT_VERIFIED") {
        setUnverifiedEmail(data.email);
        setShowEmailNotVerified(true);
      } else if (errorDetail === "ACCOUNT_SUSPENDED") {
        setError(
          "Akun Anda telah dinonaktifkan. Hubungi admin untuk informasi lebih lanjut.",
        );
      } else {
        setError(errorDetail || "Email atau password salah");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Handle resend verification email
  const handleResendVerification = async () => {
    setIsLoading(true);
    setError("");

    try {
      await registrationAPI.resendVerification(unverifiedEmail);
      setResendingSent(true);
    } catch (err) {
      setError(err.response?.data?.detail || "Gagal mengirim email verifikasi");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTokenSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    // Don't clear error here - only clear on success

    // Demo mode: bypass validation
    if (isDemo) {
      demoLogin("cashier");
      setIsLoading(false);
      return;
    }

    // Production mode: validate access token
    try {
      const response = await registrationAPI.loginCashierByToken(token);
      const { access_token, user } = response.data;

      // Clear error on success
      setError("");

      localStorage.setItem("token", access_token);
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("accessCode", token);

      useAuthStore.setState({
        user: user,
        token: access_token,
        isAuthenticated: true,
        accessCode: token,
      });

      navigate("/dashboard");
    } catch (err) {
      const errorDetail = err.response?.data?.detail;
      if (errorDetail === "ACCOUNT_SUSPENDED") {
        setError(
          "Akun Anda telah dinonaktifkan. Hubungi pemilik bisnis untuk informasi lebih lanjut.",
        );
      } else {
        setError(errorDetail || "Token akses tidak valid");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-100 flex items-center justify-center p-4 font-sans">
      {/* Background decorations */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-brand-purple/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-brand-teal/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative w-full max-w-[480px] bg-white rounded-[1.5rem] sm:rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] sm:shadow-[12px_12px_0_#1e1e1e] p-6 sm:p-8">
        <div className="text-center mb-5 sm:mb-6">
          <div
            className="flex items-center justify-center gap-2 mb-4 sm:mb-6 cursor-pointer"
            onClick={() => {
              window.location.href = "/";
            }}
          >
            <img
              src="/img/logo-full-light.png"
              alt="GiftuPoint"
              className="h-10 sm:h-12 w-auto"
            />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 uppercase tracking-tight mb-2">
            Masuk ke Akun
          </h2>
          <p className="text-sm font-bold text-slate-500">
            Pusat kendali bisnis loyalitas Anda
          </p>
          {/* {isDemo && (
            <span className="inline-block mt-3 px-4 py-2 bg-amber-100 text-amber-700 text-xs font-black rounded-xl border-2 border-amber-200">
              🎮 Mode Demo
            </span>
          )} */}
        </div>

        {/* Category Toggle Buttons - Only 2 options now */}
        <div className="bg-slate-100 p-1.5 sm:p-2 rounded-xl sm:rounded-2xl flex mb-5 sm:mb-6 border-2 border-slate-200">
          <LoginCategoryButton
            label="Pemilik Bisnis"
            isActive={category === "owner"}
            onClick={() => setCategory("owner")}
          />
          <LoginCategoryButton
            label="Kasir"
            isActive={category === "kasir"}
            onClick={() => setCategory("kasir")}
          />
        </div>

        {category === "kasir" ? (
          <form onSubmit={handleTokenSubmit} className="space-y-6">
            <div>
              {isDemo && (
                <div className="bg-blue-50 border-2 border-blue-200 p-4 rounded-2xl mb-4">
                  <p className="text-xs text-blue-700 font-bold text-center">
                    💡 Mode Demo: Bisa isi apapun atau kosongkan, langsung
                    masuk!
                  </p>
                </div>
              )}
              <RequiredLabel isDemo={isDemo}>Kode Akses</RequiredLabel>
              <input
                type="text"
                placeholder={isDemo ? "Isi bebas" : "XXXX-XX"}
                value={token}
                onChange={(e) => setToken(e.target.value.toUpperCase())}
                className="w-full px-4 py-3 bg-slate-50 border-4 border-slate-200 rounded-2xl text-xl font-black tracking-[0.3em] text-center focus:ring-0 focus:border-slate-900 outline-none transition-all"
                disabled={isLoading}
                required={!isDemo}
              />
              <p className="text-[10px] text-slate-400 mt-2 text-center font-bold uppercase tracking-widest">
                {isDemo
                  ? 'Mode Demo: Langsung klik "Masuk" tanpa kode'
                  : "Minta kode akses dari pemilik bisnis"}
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm font-bold rounded-2xl border-2 border-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-brand-purple text-white font-black py-5 rounded-2xl border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] hover:shadow-[3px_3px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all mt-4 disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest flex items-center justify-center gap-3"
            >
              {isLoading ? "Memproses..." : "Masuk sebagai Kasir"}
            </button>
          </form>
        ) : (
          /* Owner Login Form */
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {isDemo && (
              <div className="bg-blue-50 border-2 border-blue-200 p-3 rounded-2xl mb-3">
                <p className="text-xs text-blue-700 font-bold text-center">
                  💡 Mode Demo: Bisa isi apapun atau kosongkan, langsung masuk!
                </p>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm font-bold rounded-2xl border-2 border-red-200">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-slate-500 px-1">
                Email {!isDemo && <span className="text-red-500">*</span>}
              </label>
              <input
                type={isDemo ? "text" : "email"}
                {...register("email", {
                  required: !isDemo,
                  pattern: !isDemo
                    ? {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: "Format email tidak valid",
                      }
                    : undefined,
                })}
                disabled={isLoading}
                className={`w-full px-4 py-3 bg-slate-50 border-4 rounded-2xl focus:ring-0 focus:border-slate-900 outline-none transition-all font-bold text-slate-900 ${
                  errors.email && !isDemo
                    ? "border-red-300"
                    : "border-slate-200"
                }`}
                placeholder={
                  isDemo ? "Isi bebas atau kosongkan" : "email@anda.com"
                }
              />
              {errors.email && !isDemo && (
                <p className="text-xs text-red-500 mt-1 font-bold">
                  {errors.email.message || "Email wajib diisi"}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center px-1">
                <label className="text-xs font-black uppercase tracking-widest text-slate-500">
                  Password {!isDemo && <span className="text-red-500">*</span>}
                </label>
                {!isDemo && (
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-xs font-black text-brand-purple uppercase tracking-widest hover:underline"
                  >
                    Lupa Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  {...register("password", { required: !isDemo })}
                  disabled={isLoading}
                  className="w-full px-4 py-3 bg-slate-50 border-4 border-slate-200 rounded-2xl focus:ring-0 focus:border-slate-900 outline-none transition-all font-bold text-slate-900"
                  placeholder={isDemo ? "Isi bebas atau kosongkan" : "••••••••"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-purple focus:outline-none transition-colors"
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                      />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && !isDemo && (
                <p className="text-xs text-red-500 mt-1 font-bold">
                  Password wajib diisi
                </p>
              )}
              {/* {isDemo && (
                <p className="text-[10px] text-slate-400 mt-2 italic text-center">
                  Mode Demo: Langsung klik "Masuk" tanpa validasi
                </p>
              )} */}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-brand-purple text-white font-black py-5 rounded-2xl border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] hover:shadow-[3px_3px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all mt-2 disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest flex items-center justify-center gap-3"
            >
              {isLoading ? "Memproses..." : "Masuk"}
            </button>
          </form>
        )}

        {/* Register Link - Only show for Owner */}
        {category === "owner" && (
          <div className="text-center pt-4 border-t-2 border-slate-100 mt-6">
            <p className="text-sm font-bold text-slate-500">
              Belum punya akun?{" "}
              <Link
                to="/get-started"
                className="text-brand-purple font-black hover:underline"
              >
                Daftar Gratis
              </Link>
            </p>
          </div>
        )}

        <button
          onClick={() => navigate("/")}
          className="w-full mt-5 flex items-center justify-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest hover:text-brand-purple transition-all"
        >
          ← Kembali ke Beranda
        </button>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden">
            {!forgotPasswordSent ? (
              <>
                {/* Header */}
                <div className="bg-purple-50 p-6 text-center border-b border-purple-100">
                  <div className="inline-flex items-center justify-center w-14 h-14 bg-purple-100 rounded-2xl mb-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-7 w-7 text-brand-purple"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-xl font-black text-slate-800">
                    Lupa Password?
                  </h3>
                </div>

                {/* Body */}
                <div className="p-6">
                  <p className="text-slate-500 text-sm text-center mb-6">
                    Masukkan email yang terdaftar. Kami akan mengirim link untuk
                    reset password.
                  </p>

                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    {error && (
                      <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100">
                        {error}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                        Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        value={forgotPasswordEmail}
                        onChange={(e) => setForgotPasswordEmail(e.target.value)}
                        className={`w-full px-5 py-3.5 bg-slate-50 border rounded-2xl focus:ring-2 focus:ring-brand-purple outline-none transition-all ${
                          forgotPasswordEmail &&
                          !isValidEmail(forgotPasswordEmail)
                            ? "border-red-300"
                            : "border-slate-200"
                        }`}
                        placeholder="Masukkan email Anda"
                        required
                      />
                      {forgotPasswordEmail &&
                        !isValidEmail(forgotPasswordEmail) && (
                          <p className="text-xs text-red-500 mt-1 font-bold">
                            Format email tidak valid
                          </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotPassword(false);
                          setForgotPasswordEmail("");
                          setError("");
                        }}
                        className="bg-slate-100 text-slate-600 font-bold py-3 rounded-xl hover:bg-slate-200 transition-all text-sm"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="bg-brand-purple text-white font-bold py-3 rounded-xl hover:bg-[#7C3AED] transition-all disabled:bg-gray-400 text-sm"
                      >
                        {isLoading ? "Mengirim..." : "Kirim Link"}
                      </button>
                    </div>
                  </form>
                </div>
              </>
            ) : (
              <>
                {/* Success Header */}
                <div className="bg-purple-50 p-6 text-center border-b border-purple-100">
                  <div className="inline-flex items-center justify-center w-14 h-14 bg-purple-100 rounded-2xl mb-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-7 w-7 text-brand-purple"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-xl font-black text-slate-800">
                    Email Terkirim!
                  </h3>
                </div>

                {/* Body */}
                <div className="p-6">
                  <div className="bg-slate-50 rounded-2xl p-4 mb-4 border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Dikirim ke
                    </p>
                    <p className="text-sm font-bold text-slate-800 break-all">
                      {forgotPasswordEmail}
                    </p>
                  </div>

                  <p className="text-slate-500 text-sm text-center mb-6">
                    Cek inbox atau folder spam untuk link reset password.
                  </p>

                  <button
                    onClick={() => {
                      setShowForgotPassword(false);
                      setForgotPasswordSent(false);
                      setForgotPasswordEmail("");
                    }}
                    className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-all text-sm"
                  >
                    Kembali ke Login
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Email Not Verified Modal */}
      {showEmailNotVerified && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden">
            {!resendingSent ? (
              <>
                {/* Header */}
                <div className="bg-amber-50 p-6 text-center border-b border-amber-100">
                  <div className="inline-flex items-center justify-center w-14 h-14 bg-amber-100 rounded-2xl mb-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-7 w-7 text-amber-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-xl font-black text-slate-800">
                    Email Belum Diverifikasi
                  </h3>
                </div>

                {/* Body */}
                <div className="p-6">
                  <div className="bg-slate-50 rounded-2xl p-4 mb-4 border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Email Terdaftar
                    </p>
                    <p className="text-sm font-bold text-slate-800 break-all">
                      {unverifiedEmail}
                    </p>
                  </div>

                  <p className="text-slate-500 text-sm text-center mb-6">
                    Silakan cek inbox atau folder spam untuk link verifikasi dan
                    klik untuk mengaktifkan akun.
                  </p>

                  {error && (
                    <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100 mb-4">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => {
                        setShowEmailNotVerified(false);
                        setUnverifiedEmail("");
                        setError("");
                      }}
                      className="bg-slate-100 text-slate-600 font-bold py-3 rounded-xl hover:bg-slate-200 transition-all text-sm"
                    >
                      Tutup
                    </button>
                    <button
                      onClick={handleResendVerification}
                      disabled={isLoading}
                      className="bg-brand-purple text-white font-bold py-3 rounded-xl hover:bg-[#7C3AED] transition-all disabled:bg-gray-400 text-sm"
                    >
                      {isLoading ? "Mengirim..." : "Kirim Ulang"}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Success Header */}
                <div className="bg-purple-50 p-6 text-center border-b border-purple-100">
                  <div className="inline-flex items-center justify-center w-14 h-14 bg-purple-100 rounded-2xl mb-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-7 w-7 text-brand-purple"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                  <h3 className="text-xl font-black text-slate-800">
                    Email Terkirim!
                  </h3>
                </div>

                {/* Body */}
                <div className="p-6">
                  <div className="bg-slate-50 rounded-2xl p-4 mb-4 border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                      Dikirim ke
                    </p>
                    <p className="text-sm font-bold text-slate-800 break-all">
                      {unverifiedEmail}
                    </p>
                  </div>

                  <p className="text-slate-500 text-sm text-center mb-6">
                    Link verifikasi baru telah dikirim. Cek inbox atau folder
                    spam Anda.
                  </p>

                  <button
                    onClick={() => {
                      setShowEmailNotVerified(false);
                      setResendingSent(false);
                      setUnverifiedEmail("");
                    }}
                    className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-all text-sm"
                  >
                    Kembali ke Login
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
