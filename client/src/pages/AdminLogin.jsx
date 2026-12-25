import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AdminLogin() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { user, isAuthenticated, login, logout } = useAuth();
    const navigate = useNavigate();

    React.useEffect(() => {
        if (isAuthenticated && user?.role === 'admin') {
            navigate('/', { replace: true });
        }
    }, [isAuthenticated, user, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!email || !password) {
            setError('Please provide both email and password.');
            return;
        }

        setLoading(true);

        try {
            const user = await login(email, password);

            if (user?.role !== 'admin') {
                await logout();
                setError('Access denied. This login is for administrators only.');
                return;
            }

            navigate('/', { replace: true });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Login failed. Please check your credentials.'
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
                padding: '24px',
            }}
        >
            <div
                className="card animate-fade-in"
                style={{
                    width: '100%',
                    maxWidth: '460px',
                    border: '1px solid #dbe5ef',
                    borderRadius: '20px',
                    boxShadow: '0 15px 45px rgba(0, 60, 82, 0.10)',
                    overflow: 'hidden',
                }}
            >
                {/* Brand accent line */}
                <div
                    style={{
                        height: '6px',
                        background: 'linear-gradient(90deg, #003c52, #03704e)',
                    }}
                />

                <div
                    className="card-body"
                    style={{
                        padding: '38px 42px 32px',
                    }}
                >
                    {/* Company Branding */}
                    <div
                        style={{
                            textAlign: 'center',
                            marginBottom: '28px',
                        }}
                    >
                        <img
                            src="/swayam-solutions-logo.png"
                            alt="Swayam Solutions"
                            width={75}
                            height={75}
                            decoding="async"
                            style={{
                                width: '75px',
                                height: '75px',
                                objectFit: 'contain',
                                margin: '0 auto 12px',
                                display: 'block',
                            }}
                        />

                        <h2
                            style={{
                                fontSize: '22px',
                                fontWeight: 700,
                                color: '#003c52',
                                marginBottom: '18px',
                            }}
                        >
                            Swayam Solutions
                        </h2>

                        <h1
                            style={{
                                fontSize: '29px',
                                fontWeight: 700,
                                color: '#003c52',
                                lineHeight: 1.25,
                                marginBottom: '8px',
                            }}
                        >
                            KnowledgeHub
                        </h1>

                        <p
                            style={{
                                fontSize: '14px',
                                color: '#5b6577',
                                lineHeight: 1.5,
                            }}
                        >
                            Administrator Sign In
                        </p>
                    </div>

                    {error && (
                        <div className="alert alert-error">
                            <AlertCircle size={16} />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Admin Login Form */}
                    <form onSubmit={handleSubmit}>
                        <div className="form-group" style={{ marginBottom: '22px' }}>
                            <label className="form-label">Admin Email Address</label>

                            <div style={{ position: 'relative' }}>
                                <Mail
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: '15px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#003c52',
                                        pointerEvents: 'none',
                                    }}
                                />

                                <input
                                    type="email"
                                    placeholder="admin@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="form-input"
                                    style={{
                                        height: '50px',
                                        paddingLeft: '45px',
                                        borderRadius: '11px',
                                        backgroundColor: '#ffffff',
                                    }}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group" style={{ marginBottom: '28px' }}>
                            <label className="form-label">Password</label>

                            <div style={{ position: 'relative' }}>
                                <Lock
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: '15px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#003c52',
                                        pointerEvents: 'none',
                                    }}
                                />

                                <input
                                    type="password"
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="form-input"
                                    style={{
                                        height: '50px',
                                        paddingLeft: '45px',
                                        borderRadius: '11px',
                                        backgroundColor: '#ffffff',
                                    }}
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary btn-lg"
                            style={{
                                width: '100%',
                                height: '52px',
                                marginBottom: '26px',
                                borderRadius: '12px',
                                fontSize: '16px',
                            }}
                            disabled={loading}
                        >
                            {loading ? (
                                'Signing in...'
                            ) : (
                                <>
                                    <span>Admin Sign In</span>
                                    <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Admin Registration Link */}
                    <div
                        style={{
                            textAlign: 'center',
                            fontSize: '14px',
                            color: '#5b6577',
                            borderTop: '1px solid #dbe5ef',
                            paddingTop: '22px',
                            marginBottom: '22px',
                        }}
                    >
                        Need an admin account?{' '}
                        <Link
                            to="/admin-register"
                            style={{
                                color: '#003c52',
                                fontWeight: 700,
                            }}
                        >
                            Register here
                        </Link>
                    </div>

                    <div
                        style={{
                            textAlign: 'center',
                            fontSize: '14px',
                            color: '#5b6577',
                            marginBottom: '22px',
                        }}
                    >
                        <Link
                            to="/login"
                            style={{
                                color: '#003c52',
                                fontWeight: 600,
                            }}
                        >
                            Go to User Login
                        </Link>
                    </div>

                    {/* Company Footer */}
                    <div
                        style={{
                            textAlign: 'center',
                            fontSize: '13px',
                            color: '#5b6577',
                        }}
                    >
                        Developed by{' '}
                        <strong style={{ color: '#003c52' }}>
                            Swayam Solutions
                        </strong>
                    </div>
                </div>
            </div>
        </div>
    );
}