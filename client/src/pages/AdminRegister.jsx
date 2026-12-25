import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Layers,
    ArrowRight,
    Lock,
    Mail,
    User,
    KeyRound,
    AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AdminRegister() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [adminKey, setAdminKey] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { user, isAuthenticated, registerAdmin } = useAuth();
    const navigate = useNavigate();

    React.useEffect(() => {
        if (isAuthenticated && user?.role === 'admin') {
            navigate('/', { replace: true });
        }
    }, [isAuthenticated, user, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!name || !email || !password || !confirmPassword || !adminKey) {
            setError('Please fill in all fields.');
            return;
        }

        if (password.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        setLoading(true);

        try {
            await registerAdmin(name, email, password, adminKey);
            navigate('/', { replace: true });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Admin registration failed. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'transparent',
                position: 'relative',
                zIndex: 1,
                padding: '1.5rem',
            }}
        >
            <div
                className="card animate-fade-in"
                style={{
                    width: '100%',
                    maxWidth: '460px',
                    boxShadow: 'var(--shadow-lg)',
                    border: '1px solid var(--color-border)',
                }}
            >
                <div className="card-body" style={{ padding: '2.5rem' }}>
                    {/* Brand Header */}
                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                        <div
                            style={{
                                width: 48,
                                height: 48,
                                background:
                                    'linear-gradient(135deg, var(--color-primary), var(--color-accent))',
                                borderRadius: '12px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#fff',
                                marginBottom: '1rem',
                            }}
                        >
                            <Layers size={26} />
                        </div>

                        <h2
                            style={{
                                fontSize: '1.5rem',
                                fontWeight: 700,
                                color: 'var(--color-primary)',
                            }}
                        >
                            Create Admin Account
                        </h2>

                        <p
                            style={{
                                fontSize: '0.875rem',
                                color: 'var(--color-text-muted)',
                                marginTop: '0.25rem',
                            }}
                        >
                            Register an administrator for KnowledgeHub
                        </p>
                    </div>

                    {error && (
                        <div className="alert alert-error">
                            <AlertCircle size={16} />
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        {/* Full Name */}
                        <div className="form-group">
                            <label className="form-label">Full Name</label>
                            <div style={{ position: 'relative' }}>
                                <User
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#94a3b8',
                                    }}
                                />
                                <input
                                    type="text"
                                    placeholder="Alex Morgan"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="form-input"
                                    style={{ paddingLeft: '2.5rem' }}
                                    required
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div className="form-group">
                            <label className="form-label">Email Address</label>
                            <div style={{ position: 'relative' }}>
                                <Mail
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#94a3b8',
                                    }}
                                />
                                <input
                                    type="email"
                                    placeholder="admin@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="form-input"
                                    style={{ paddingLeft: '2.5rem' }}
                                    required
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="form-group">
                            <label className="form-label">Password</label>
                            <div style={{ position: 'relative' }}>
                                <Lock
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#94a3b8',
                                    }}
                                />
                                <input
                                    type="password"
                                    placeholder="Minimum 6 characters"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="form-input"
                                    style={{ paddingLeft: '2.5rem' }}
                                    required
                                />
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div className="form-group">
                            <label className="form-label">Confirm Password</label>
                            <div style={{ position: 'relative' }}>
                                <Lock
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#94a3b8',
                                    }}
                                />
                                <input
                                    type="password"
                                    placeholder="Re-type your password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="form-input"
                                    style={{ paddingLeft: '2.5rem' }}
                                    required
                                />
                            </div>
                        </div>

                        {/* Admin Registration Key */}
                        <div className="form-group" style={{ marginBottom: '1.75rem' }}>
                            <label className="form-label">Admin Registration Key</label>
                            <div style={{ position: 'relative' }}>
                                <KeyRound
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#94a3b8',
                                    }}
                                />
                                <input
                                    type="password"
                                    placeholder="Enter your admin registration key"
                                    value={adminKey}
                                    onChange={(e) => setAdminKey(e.target.value)}
                                    className="form-input"
                                    style={{ paddingLeft: '2.5rem' }}
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary btn-lg"
                            style={{ width: '100%', marginBottom: '1.5rem' }}
                            disabled={loading}
                        >
                            {loading ? (
                                'Creating admin account...'
                            ) : (
                                <>
                                    <span>Create Admin Account</span>
                                    <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                    </form>

                    <div
                        style={{
                            textAlign: 'center',
                            fontSize: '0.875rem',
                            color: 'var(--color-text-muted)',
                            borderTop: '1px solid var(--color-border)',
                            paddingTop: '1.25rem',
                        }}
                    >
                        Already have an account?{' '}
                        <Link
                            to="/login"
                            style={{ color: 'var(--color-primary)', fontWeight: 600 }}
                        >
                            Sign in
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}