import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Clock, Activity, Plus, Search, Trash2, TrendingUp, Pause, TrendingDown, ArrowRight } from 'lucide-react';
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
        const savedSymbols = localStorage.getItem('bist_portfolio');
        if (savedSymbols) {
            try {
                const parsedSyms = JSON.parse(savedSymbols);
                if (Array.isArray(parsedSyms) && parsedSyms.length > 0) {
                    setSymbols(parsedSyms);
                    fetchStockData(parsedSyms);
                    return;
                }
            } catch (e) {
                console.error("Error parsing saved symbols:", e);
            }
        }

        // 1. Fetch BIST100 symbols if nothing is saved
        axios.get(`${API_BASE}/symbols`)
            .then(res => {
                const syms = res.data.symbols; // Load all 30 stocks
                setSymbols(syms);
                localStorage.setItem('bist_portfolio', JSON.stringify(syms));
                fetchStockData(syms);
            })
            .catch(err => {
                console.error("Error fetching symbols:", err);
                setLoading(false);
            });
    }, []);

    const fetchStockData = async (syms: string[]) => {
        const promises = syms.map(sym =>
            axios.get(`${API_BASE}/analyze/${sym}`).then(r => r.data).catch(() => null)
        );

        const results = await Promise.all(promises);
        const validStocks = results.filter(r => r !== null) as StockData[];

        // Sort logic: highest probability first within each group
        validStocks.sort((a, b) => b.probability_up - a.probability_up);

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
                const newSymbolsList = [formattedSymbol, ...symbols];
                setSymbols(newSymbolsList);
                localStorage.setItem('bist_portfolio', JSON.stringify(newSymbolsList));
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
        const remainingStocks = stocks.filter(s => s.symbol !== symbolToRemove);
        setStocks(remainingStocks);
        
        const remainingSymbols = symbols.filter(s => s !== symbolToRemove);
        setSymbols(remainingSymbols);
        localStorage.setItem('bist_portfolio', JSON.stringify(remainingSymbols));
    };

    // Group stocks by recommendation
    const buyStocks = stocks.filter(s => s.recommendation === 'Buy');
    const holdStocks = stocks.filter(s => s.recommendation === 'Hold');
    const sellStocks = stocks.filter(s => s.recommendation === 'Sell');

    if (loading) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                >
                    <Activity size={48} color="var(--accent-primary)" />
                </motion.div>
                <h2 style={{ marginTop: '1rem' }} className="text-muted">Analyzing BIST Markets...</h2>
                <p style={{ fontSize: '0.875rem', opacity: 0.7 }}>Running Technical Models & AI Predictions</p>
            </div>
        );
    }

    const StockRow = ({ stock, index }: { stock: StockData; index: number }) => {
        const price = stock.info.regularMarketPrice || stock.technical_indicators.current_price || 0;
        const prevClose = stock.info.previousClose || price;
        const change = price - prevClose;
        const changePct = prevClose ? ((change / prevClose) * 100) : 0;
        const isPositive = change >= 0;

        return (
            <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem 1rem',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    transition: 'all 0.2s',
                    gap: '0.75rem',
                }}
                whileHover={{ background: 'rgba(255,255,255,0.07)', scale: 1.01 }}
            >
                {/* Left: Symbol & Name */}
                <div style={{ flex: '1 1 0', minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '1rem', letterSpacing: '0.5px' }}>
                        {stock.symbol.replace('.IS', '')}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {stock.info.shortName?.substring(0, 20)}
                    </div>
                </div>

                {/* Center: Price & Change */}
                <div style={{ textAlign: 'right', flex: '0 0 auto' }}>
                    <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                        ₺{price.toFixed(2)}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: isPositive ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                        {isPositive ? '+' : ''}{changePct.toFixed(2)}%
                    </div>
                </div>

                {/* AI Probability */}
                <div style={{ textAlign: 'center', flex: '0 0 auto', minWidth: '55px' }}>
                    <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>AI</div>
                    <div style={{ fontWeight: 700, fontSize: '0.875rem', color: stock.probability_up > 0.55 ? 'var(--success)' : stock.probability_up < 0.45 ? 'var(--danger)' : 'var(--warning)' }}>
                        {(stock.probability_up * 100).toFixed(0)}%
                    </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '0.25rem', flex: '0 0 auto' }}>
                    <Link
                        to={`/analysis/${stock.symbol}`}
                        style={{
                            background: 'rgba(255,255,255,0.08)',
                            border: 'none',
                            color: 'var(--accent-primary)',
                            padding: '0.35rem',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s',
                        }}
                        title="View Analysis"
                    >
                        <ArrowRight size={16} />
                    </Link>
                    <button
                        onClick={() => handleRemoveStock(stock.symbol)}
                        style={{
                            background: 'rgba(255,0,0,0.08)',
                            border: 'none',
                            color: 'var(--danger)',
                            padding: '0.35rem',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s',
                            opacity: 0.6,
                        }}
                        title="Remove Stock"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            </motion.div>
        );
    };

    const CategoryColumn = ({
        title,
        icon,
        color,
        items,
        emptyText,
    }: {
        title: string;
        icon: React.ReactNode;
        color: string;
        items: StockData[];
        emptyText: string;
    }) => (
        <div
            className="glass-card"
            style={{
                flex: '1 1 0',
                minWidth: '280px',
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            {/* Column Header */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1rem',
                paddingBottom: '0.75rem',
                borderBottom: `2px solid ${color}`,
            }}>
                {icon}
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>{title}</h3>
                <span style={{
                    marginLeft: 'auto',
                    background: color,
                    color: 'white',
                    padding: '0.15rem 0.6rem',
                    borderRadius: '12px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                }}>
                    {items.length}
                </span>
            </div>

            {/* Stock Rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                {items.length > 0 ? (
                    items.map((stock, i) => (
                        <StockRow key={stock.symbol} stock={stock} index={i} />
                    ))
                ) : (
                    <div style={{
                        textAlign: 'center',
                        padding: '2rem 1rem',
                        color: 'var(--text-secondary)',
                        fontSize: '0.875rem',
                        fontStyle: 'italic',
                        opacity: 0.6,
                    }}>
                        {emptyText}
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="grid">
            <header style={{ marginBottom: '1.5rem' }}>
                <h1 style={{ fontSize: '2.5rem', fontWeight: 800, background: '-webkit-linear-gradient(45deg, var(--accent-primary), var(--success))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    Stocks
                </h1>
                <p className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Clock size={16} /> Data delayed by 15 mins (Yahoo Finance) · {stocks.length} stocks tracked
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

            {/* Three-column Buy / Hold / Sell layout */}
            <div style={{
                display: 'flex',
                gap: '1.5rem',
                flexWrap: 'wrap',
                alignItems: 'flex-start',
            }}>
                <CategoryColumn
                    title="Buy"
                    icon={<TrendingUp size={22} color="var(--success)" />}
                    color="var(--success)"
                    items={buyStocks}
                    emptyText="No buy signals at the moment"
                />
                <CategoryColumn
                    title="Hold"
                    icon={<Pause size={22} color="var(--warning)" />}
                    color="var(--warning)"
                    items={holdStocks}
                    emptyText="No hold signals at the moment"
                />
                <CategoryColumn
                    title="Sell"
                    icon={<TrendingDown size={22} color="var(--danger)" />}
                    color="var(--danger)"
                    items={sellStocks}
                    emptyText="No sell signals at the moment"
                />
            </div>
        </div>
    );
}
