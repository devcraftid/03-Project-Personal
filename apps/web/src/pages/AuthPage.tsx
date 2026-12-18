import { ArrowRight, Code2, Eye, EyeOff, Loader2, Lock, Server, Terminal } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError, getApiBaseUrl, setApiBaseUrl } from '@/lib/api';

const CODE_LINES = [
  'function developer() {',
  '  code();',
  '  solveProblems();',
  '  buildSomethingGreat();',
  '}',
];

export function AuthPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState(() => getApiBaseUrl());
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Interactive micro-interactions: pointer spotlight & 3D tilt
  const [pointer, setPointer] = useState({ x: 50, y: 50 });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [typedChars, setTypedChars] = useState(0);

  const fullCode = CODE_LINES.join('\n');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTypedChars((prev) => (prev < fullCode.length ? prev + 1 : prev));
    }, 28);
    return () => window.clearInterval(timer);
  }, [fullCode.length]);

  const handleContainerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    setPointer({ x: px, y: py });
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
    if (showServerConfig && serverUrl.trim()) {
      setApiBaseUrl(serverUrl);
    }
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Autentikasi gagal';
      setError(msg);
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onMouseMove={handleContainerMove}
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-zinc-950 text-zinc-100 p-4 sm:p-6"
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
          background: `radial-gradient(620px circle at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.08), transparent 60%)`,
        }}
      />

      <div className="relative z-10 w-full max-w-5xl grid md:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* Left: Interactive Developer Visual Showcase */}
        <div className="flex flex-col items-center justify-center">
          <div
            onMouseMove={handleHeroMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
            className="relative group cursor-pointer select-none"
            style={{ perspective: '900px' }}
          >
            <div
              className="relative w-52 h-52 sm:w-72 sm:h-72 rounded-full p-[2px] bg-gradient-to-tr from-zinc-700 via-zinc-200/70 to-zinc-800 shadow-[0_0_50px_rgba(255,255,255,0.12)] transition-transform duration-200 ease-out"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-zinc-900 relative">
                <img
                  src="/login-hero.jpg"
                  alt="MyLife Workspace"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/60 via-transparent to-transparent" />
              </div>

              {/* Floating </> badge */}
              <div
                className="animate-float-slow absolute -left-3 top-10 rounded-xl border border-zinc-700/80 bg-zinc-900/90 backdrop-blur px-2.5 py-2 shadow-lg transition-transform duration-200 group-hover:-translate-x-1"
                style={{ transform: `translateZ(24px)` }}
              >
                <Code2 className="h-4 w-4 text-zinc-100" />
              </div>

              {/* Floating live terminal snippet */}
              <div
                className="hidden sm:block absolute -right-10 bottom-4 w-52 rounded-xl border border-zinc-700/80 bg-zinc-900/95 backdrop-blur p-2.5 text-left font-mono text-[10px] leading-relaxed text-zinc-300 shadow-2xl transition-transform duration-200 group-hover:translate-x-1"
                style={{ transform: `translateZ(30px)` }}
              >
                <div className="flex items-center gap-1 mb-1 text-[9px] text-zinc-500">
                  <Terminal className="h-3 w-3" />
                  <span>mylife.ts</span>
                </div>
                <pre className="whitespace-pre-wrap text-zinc-200">
                  {fullCode.slice(0, typedChars)}
                  <span className="inline-block w-1.5 h-3 bg-zinc-200 animate-pulse align-middle ml-0.5" />
                </pre>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sign In Card with Interactive Micro-Interactions */}
        <Card
          key={shakeKey}
          className={`border-zinc-800 bg-zinc-900/85 backdrop-blur-xl text-zinc-100 shadow-[0_20px_70px_rgba(0,0,0,0.65)] transition-all duration-300 hover:border-zinc-700 ${
            error ? 'animate-shake' : ''
          }`}
        >
          <CardHeader className="space-y-1.5">
            <CardTitle className="text-xl text-white">Masuk ke MyLife</CardTitle>
            <CardDescription className="text-zinc-400">
              Masukkan email dan password akun Anda untuk melanjutkan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5 group">
                <Label htmlFor="email" className="text-zinc-300 transition-colors group-focus-within:text-white">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="nama@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-100 placeholder:text-zinc-500 focus-visible:ring-zinc-400 transition-all duration-200 focus-visible:border-zinc-500"
                />
              </div>

              <div className="space-y-1.5 group">
                <Label htmlFor="password" className="text-zinc-300 transition-colors group-focus-within:text-white">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Masukkan password Anda"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-zinc-950/80 border-zinc-800 text-zinc-100 placeholder:text-zinc-500 pr-10 focus-visible:ring-zinc-400 transition-all duration-200 focus-visible:border-zinc-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:text-zinc-100 transition-colors active:scale-90"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={submitting}
                className="group relative w-full overflow-hidden bg-zinc-100 text-zinc-950 hover:bg-white font-semibold transition-all duration-200 active:scale-[0.98]"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memproses...
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4 transition-transform duration-200 group-hover:-rotate-6" />
                      Masuk
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </>
                  )}
                </span>
              </Button>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setShowServerConfig((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  <Server className="h-3 w-3" />
                  {showServerConfig ? 'Sembunyikan Pengaturan Server' : 'Atur Server API'}
                </button>
                {showServerConfig && (
                  <div className="mt-2.5 text-left space-y-1.5">
                    <Label htmlFor="server-url" className="text-[11px] text-zinc-400">
                      URL Backend API (untuk APK Mobile)
                    </Label>
                    <Input
                      id="server-url"
                      type="url"
                      placeholder="https://api-anda.com/api atau http://192.168.1.10:4000/api"
                      value={serverUrl}
                      onChange={(e) => setServerUrl(e.target.value)}
                      className="bg-zinc-950/80 border-zinc-800 text-zinc-100 text-xs"
                    />
                  </div>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
