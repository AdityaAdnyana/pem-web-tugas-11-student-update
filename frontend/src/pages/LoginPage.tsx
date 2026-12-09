import axios from 'axios';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <p style={{ padding: '1.5rem' }}>Memulihkan sesi...</p>;
  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);
      setInfo(null);
      if (isRegister) {
        await register(email, password);
        setIsRegister(false);
        setInfo('Registrasi berhasil! Silakan login.');
      } else {
        await login(email, password);
        navigate('/', { replace: true });
      }
    } catch (err) {
      if (axios.isAxiosError<{ message?: string | string[] }>(err)) {
        if (err.response?.status === 401) {
          setError('Email atau password salah. Silakan periksa kembali.');
          return;
        }
        if (err.response?.status === 429) {
          setError('Terlalu banyak percobaan login. Tunggu 1 menit lalu coba lagi.');
          return;
        }
        const msg = err.response?.data?.message;
        setError(Array.isArray(msg) ? msg.join(', ') : (msg ?? 'Permintaan gagal'));
      } else {
        setError('Terjadi kesalahan jaringan.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main style={{ maxWidth: 380, margin: '3rem auto', padding: '0 1rem' }}>
      <h1>{isRegister ? 'Registrasi' : 'Login'}</h1>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 10 }}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          minLength={isRegister ? 8 : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p style={{ color: 'red', margin: 0 }}>{error}</p>}
        {info && <p style={{ color: 'green', margin: 0 }}>{info}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? 'Memproses...' : isRegister ? 'Daftar' : 'Masuk'}
        </button>
      </form>
      <p style={{ marginTop: 12 }}>
        <button
          type="button"
          onClick={() => {
            setIsRegister(!isRegister);
            setError(null);
            setInfo(null);
          }}
        >
          {isRegister ? 'Sudah punya akun? Login' : 'Belum punya akun? Daftar'}
        </button>
      </p>
    </main>
  );
}