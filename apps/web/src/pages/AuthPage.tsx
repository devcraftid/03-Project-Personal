import { ArrowRight, Code2, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/contexts/AuthContext';
import { syncNativeSystemBars } from '@/contexts/ThemeContext';
import { ApiError } from '@/lib/api';

export function AuthPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [pointer, setPointer] = useState({ x: 50, y: 35 });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    syncNativeSystemBars(true, '#0c0d10');
  }, []);

  const handleContainerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPointer({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleHeroMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 12).toFixed(2)),
      ry: Number((nx * 12).toFixed(2)),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Gagal masuk. Periksa email dan password Anda.';
      setError(msg);
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onMouseMove={handleContainerMove}
      className="relative min-h-screen flex items-center justify-center overflow-x-hidden bg-[#0c0d10] text-zinc-100 px-6 py-10 pt-safe pb-safe"
    >
      {/* Dot matrix backdrop + dynamic pointer spotlight */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(520px circle at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.07), transparent 60%)`,
        }}
      />

      <div
        key={shakeKey}
        className={`relative z-10 w-full max-w-sm flex flex-col items-center ${error ? 'animate-shake' : ''}`}
      >
        {/* Circular Hero Portrait with 3D Tilt & Floating </> Badge */}
        <div
          onMouseMove={handleHeroMove}
          onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          className="relative group cursor-pointer select-none mb-7"
          style={{ perspective: '900px' }}
        >
          <div
            className="relative w-40 h-40 sm:w-44 sm:h-44 rounded-full p-[2px] bg-gradient-to-tr from-zinc-700 via-zinc-300/70 to-zinc-800 shadow-[0_0_45px_rgba(255,255,255,0.12)] transition-transform duration-200 ease-out"
            style={{ transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-zinc-900 relative">
              <img
                src="/login-hero.jpg"
                alt="MyLife"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/50 via-transparent to-transparent" />
            </div>

            <div className="animate-float-slow absolute -left-2 top-3 rounded-xl border border-zinc-700/80 bg-zinc-900/95 backdrop-blur px-2.5 py-1.5 shadow-lg transition-transform duration-200 group-hover:-translate-x-1">
              <Code2 className="h-3.5 w-3.5 text-zinc-100" />
            </div>
          </div>
        </div>

        {/* Title & Subtitle */}
        <div className="text-center mb-7 space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Masuk ke MyLife</h1>
          <p className="text-sm text-zinc-400">Selamat datang kembali</p>
        </div>

        {/* Minimalist Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-4">
          <div className="space-y-1.5 group">
            <Label htmlFor="email" className="text-xs font-medium text-zinc-300 group-focus-within:text-white">
              Email
            </Label>
            <div className="relative">
              <Mail className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors group-focus-within:text-zinc-200" />
              <Input
                id="email"
                type="email"
                required
                placeholder="nama@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 rounded-xl bg-zinc-900/90 border-zinc-800 text-zinc-100 placeholder:text-zinc-500 pl-10 pr-4 focus-visible:ring-zinc-500 focus-visible:border-zinc-500 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5 group">
            <Label htmlFor="password" className="text-xs font-medium text-zinc-300 group-focus-within:text-white">
              Password
            </Label>
            <div className="relative">
              <Lock className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors group-focus-within:text-zinc-200" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Masukkan password Anda"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 rounded-xl bg-zinc-900/90 border-zinc-800 text-zinc-100 placeholder:text-zinc-500 pl-10 pr-11 focus-visible:ring-zinc-500 focus-visible:border-zinc-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-zinc-400 hover:text-zinc-100 transition-colors active:scale-90"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex justify-end pt-0.5">
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                Lupa password?
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="group h-12 w-full rounded-xl bg-zinc-100 text-zinc-950 hover:bg-white font-semibold text-sm shadow-lg transition-all duration-200 active:scale-[0.98]"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memproses...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                Masuk
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </span>
            )}
          </Button>
        </form>
      </div>

      <Modal open={forgotOpen} onClose={() => setForgotOpen(false)} title="Lupa Password?">
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            Akun dikelola secara pribadi dan aman oleh administrator di database Neon PostgreSQL.
          </p>
          <p>
            Untuk mengatur ulang password akun Anda, hubungi administrator atau jalankan perintah reset akun pada proyek server:
          </p>
          <pre className="rounded-lg bg-muted p-3 text-xs font-mono overflow-x-auto text-foreground">
            npm run user:create -- --email email@anda.com --password PasswordBaru
          </pre>
          <div className="flex justify-end pt-2">
            <Button onClick={() => setForgotOpen(false)}>Tutup</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
