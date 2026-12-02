'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Leaf, Lock, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setError(data?.error?.message || 'Senha incorreta. Tente novamente.');
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const next = params.get('next');
      const destination = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
      router.replace(destination);
      router.refresh();
    } catch {
      setError('Não foi possível conectar ao servidor. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card" aria-label="Acesso ao Verda Finanças">
        <div className="brand" style={{ padding: 0, justifyContent: 'center' }}>
          <div className="brand-mark" aria-hidden="true">
            <Leaf size={26} />
          </div>
          <div>
            <h1 className="brand-title" style={{ fontSize: '1.6rem' }}>
              Verda Finanças
            </h1>
            <p className="brand-subtitle">Local &amp; Open Finance</p>
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.45rem',
              color: 'var(--green-900)',
              margin: '0 0 6px',
            }}
          >
            Área protegida
          </h2>
          <p style={{ margin: 0, color: 'var(--gray-600)' }}>
            Digite sua senha pessoal para acessar suas contas, cartões e extratos.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="field">
            <label htmlFor="login-password">Senha de acesso</label>
            <div style={{ position: 'relative' }}>
              <input
                id="login-password"
                className="input"
                style={{ paddingRight: 52 }}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Digite sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                style={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 38,
                  height: 38,
                  border: 'none',
                  borderRadius: 8,
                  background: 'transparent',
                  color: 'var(--gray-600)',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {error && <div className="notice notice-error">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', minHeight: 50 }}
            disabled={submitting || !password}
          >
            <Lock size={19} />
            {submitting ? 'Entrando...' : 'Entrar nas minhas finanças'}
          </button>
        </form>

        <div className="notice notice-info" style={{ padding: '12px 14px', fontSize: '0.9rem' }}>
          <ShieldCheck size={19} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            Sua sessão fica protegida por cookie seguro <strong>HttpOnly</strong> por 30 dias.
          </span>
        </div>
      </section>
    </main>
  );
}
