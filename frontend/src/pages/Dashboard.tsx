import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Clock, Activity, Target, Plus, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const API_BASE = 'http://localhost:8000/api';

interface StockData {
    symbol: string;
    info: {
        shortName: string;
        sector: string;
        regularMarketPrice: number;
        previousClose: number;
        marketCap: number;
    };
    recommendation: 'Buy' | 'Hold' | 'Sell';
    probability_up: number;
    technical_indicators: {
        RSI: number | null;
        MACD: number | null;
        Signal: number | null;
        current_price: number | null;
    };
}

export default function Dashboard() {
    const [symbols, setSymbols] = useState<string[]>([]);
    const [stocks, setStocks] = useState<StockData[]>([]);
    const [loading, setLoading] = useState(true);
    const [newSymbol, setNewSymbol] = useState('');
    const [addingStock, setAddingStock] = useState(false);

    useEffect(() => {
        // 1. Fetch BIST100 symbols
        axios.get(`${API_BASE}/symbols`)
            .then(res => {
                const syms = res.data.symbols.slice(0, 10); // Display top 10 for MVP speed
                setSymbols(syms);
                fetchStockData(syms);
            })
            .catch(err => {
                console.error("Error fetching symbols:", err);
                setLoading(false);
            });
    }, []);

    const fetchStockData = async (syms: string[]) => {
        const promises = syms.map(sym =>
            axios.get(`${API_BASE}/analyze/${sym}`).then(r => r.data).catch(e => null)
        );

        const results = await Promise.all(promises);
        const validStocks = results.filter(r => r !== null) as StockData[];

        // Sort logic: Buy first, then highest probability
        validStocks.sort((a, b) => {
            const rank = { 'Buy': 3, 'Hold': 2, 'Sell': 1 };
            if (rank[a.recommendation] !== rank[b.recommendation]) {
                return rank[b.recommendation] - rank[a.recommendation];
            }
            return b.probability_up - a.probability_up;
        });

        setStocks(validStocks);
        setLoading(false);
    };

    const handleAddStock = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newSymbol.trim()) return;

        setAddingStock(true);
        const formattedSymbol = newSymbol.toUpperCase().endsWith('.IS')
            ? newSymbol.toUpperCase()
            : `${newSymbol.toUpperCase()}.IS`;

        // Check if already exists
        if (stocks.some(s => s.symbol === formattedSymbol)) {
            setNewSymbol('');
            setAddingStock(false);
            return;
        }

        try {
            const res = await axios.get(`${API_BASE}/analyze/${formattedSymbol}`);
            if (res.data) {
                setStocks(prev => [res.data, ...prev]);
            }
        } catch (err) {
            console.error("Failed to add stock:", err);
            alert(`Could not find data for ${formattedSymbol}. Are you sure it's a valid BIST symbol?`);
        } finally {
            setNewSymbol('');
            setAddingStock(false);
        }
    };

    const handleRemoveStock = (symbolToRemove: string) => {
        setStocks(prev => prev.filter(s => s.symbol !== symbolToRemove));
    };

    const getRecommendationColor = (rec: string) => {
        switch (rec) {
            case 'Buy': return 'var(--success)';
            case 'Sell': return 'var(--danger)';
            default: return 'var(--warning)';
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                >
                    <Activity size={48} color="var(--accent-primary)" />
                </motion.div>
                <h2 style={{ marginTop: '1rem' }} className="text-muted">Analyzing BIST100 Markets...</h2>
                <p style={{ fontSize: '0.875rem', opacity: 0.7 }}>Running Technical Models & AI Predictions</p>
            </div>
        );
    }

    return (
        <div className="grid">
            <header style={{ marginBottom: '1rem' }}>
                <h1 style={{ fontSize: '2.5rem', fontWeight: 800, background: '-webkit-linear-gradient(45deg, var(--accent-primary), var(--success))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    Market Intelligence
                </h1>
                <p className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Clock size={16} /> Data delayed by 15 mins (Yahoo Finance)
                </p>

                {/* Add Custom Stock Form */}
                <form onSubmit={handleAddStock} style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem', maxWidth: '400px' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                        <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                        <input
                            type="text"
                            placeholder="Add stock (e.g. THYAO)"
                            value={newSymbol}
                            onChange={(e) => setNewSymbol(e.target.value)}
                            style={{
                                width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem',
                                borderRadius: '8px', border: '1px solid var(--border-color)',
                                background: 'rgba(255,255,255,0.05)', color: 'white',
                                textTransform: 'uppercase'
                            }}
                        />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={addingStock} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {addingStock ? <Activity size={18} className="spin" /> : <Plus size={18} />}
                        Add
                    </button>
                </form>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {stocks.map((stock, i) => (
                    <motion.div
                        key={stock.symbol}
                        className="glass-card"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        style={{ position: 'relative', overflow: 'hidden' }}
                    >
                        {/* Recommendation Ribbon and Remove Button */}
                        <div style={{ position: 'absolute', top: 0, right: 0, display: 'flex', alignItems: 'center' }}>
                            <button
                                onClick={() => handleRemoveStock(stock.symbol)}
                                style={{
                                    background: 'rgba(255,0,0,0.1)', border: 'none', color: 'var(--danger)',
                                    padding: '0.25rem 0.5rem', cursor: 'pointer', height: '100%',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s',
                                    borderBottomLeftRadius: '12px'
                                }}
                                title="Remove Stock"
                            >
                                <Trash2 size={16} />
                            </button>
                            <div style={{
                                background: getRecommendationColor(stock.recommendation),
                                color: 'white', padding: '0.25rem 1rem',
                                borderBottomLeftRadius: '12px',
                                fontWeight: 'bold', fontSize: '0.875rem'
                            }}>
                                {stock.recommendation.toUpperCase()}
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                            <div>
                                <h3 style={{ fontSize: '1.5rem', margin: 0 }}>{stock.symbol.replace('.IS', '')}</h3>
                                <span className="text-muted" style={{ fontSize: '0.875rem' }}>{stock.info.shortName?.substring(0, 25)}</span>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                                    ₺{stock.info.regularMarketPrice?.toFixed(2) || stock.technical_indicators.current_price?.toFixed(2) || '0.00'}
                                </div>
                            </div>
                        </div>

                        <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '1rem 0' }} />

                        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div>
                                <p className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px' }}>AI Prediction</p>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.125rem', fontWeight: 600 }}>
                                    <Target size={18} color="var(--accent-primary)" />
                                    {(stock.probability_up * 100).toFixed(1)}% UP
                                </div>
                            </div>

                            <div>
                                <p className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px' }}>RSI (14)</p>
                                <div style={{ fontSize: '1.125rem', fontWeight: 600, color: (stock.technical_indicators.RSI || 50) > 70 ? 'var(--danger)' : (stock.technical_indicators.RSI || 50) < 30 ? 'var(--success)' : 'white' }}>
                                    {stock.technical_indicators.RSI?.toFixed(2) || 'N/A'}
                                </div>
                            </div>
                        </div>

                        <div style={{ marginTop: '1.5rem' }}>
                            <Link to={`/analysis/${stock.symbol}`} className="btn btn-primary" style={{ width: '100%', textDecoration: 'none' }}>
                                View Full Analysis
                            </Link>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
}
