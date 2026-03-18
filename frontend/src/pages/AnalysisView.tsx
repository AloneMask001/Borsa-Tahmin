import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, Target, Activity } from 'lucide-react';
import { motion } from 'framer-motion';

const API_BASE = 'http://localhost:8000/api';

interface StockData {
    symbol: string;
    info: {
        shortName: string;
        longName?: string;
        sector: string;
        industry?: string;
        longBusinessSummary?: string;
        fullTimeEmployees?: number;
        website?: string;

        regularMarketPrice: number;
        previousClose: number;
        open?: number;
        dayHigh?: number;
        dayLow?: number;
        volume?: number;
        averageVolume?: number;
        fiftyTwoWeekHigh?: number;
        fiftyTwoWeekLow?: number;

        marketCap: number;
        trailingPE?: number;
        forwardPE?: number;
        priceToBook?: number;
        enterpriseValue?: number;

        dividendYield?: number;
        beta?: number;
        returnOnEquity?: number;
        returnOnAssets?: number;
        revenueGrowth?: number;
        earningsGrowth?: number;
        profitMargins?: number;
        operatingMargins?: number;
        grossMargins?: number;

        totalDebt?: number;
        totalCash?: number;
        debtToEquity?: number;
        currentRatio?: number;
        freeCashflow?: number;
    };
    recommendation: 'Buy' | 'Hold' | 'Sell';
    probability_up: number;
    technical_indicators: {
        RSI: number | null;
        MACD: number | null;
        Signal: number | null;
        SMA_20: number | null;
        SMA_50: number | null;
        current_price: number | null;
    };
    historical_prices?: {
        date: string;
        price: number;
    }[];
    projections?: {
        date: string;
        price: number;
        is_future: boolean;
        day_offset: number;
        label: string;
    }[];
}

export default function AnalysisView() {
    const { symbol } = useParams();
    const [data, setData] = useState<StockData | null>(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState<string>('1y');

    // Mock historical data for the chart, as the backend currently only returns latest features
    // In a real scenario, the backend would return historical data points
    const [chartData, setChartData] = useState<any[]>([]);

    useEffect(() => {
        if (!symbol) return;

        setLoading(true);
        // Ensure the symbol sent to the API has the .IS suffix if it's a Turkish stock
        const apiSymbol = symbol.endsWith('.IS') ? symbol : `${symbol}.IS`;

        // Pass period as query param
        axios.get(`${API_BASE}/analyze/${apiSymbol}?period=${period}`)
            .then(res => {
                setData(res.data);

                // Use real historical data if provided by the updated backend
                if (res.data.historical_prices && res.data.historical_prices.length > 0) {
                    setChartData(res.data.historical_prices);
                } else {
                    // Fallback to minimal data if history missing
                    const currentPrice = res.data.info.regularMarketPrice || res.data.technical_indicators.current_price || 0;
                    setChartData([{ date: 'Today', price: currentPrice }]);
                }

                setLoading(false);
            })
            .catch(err => {
                console.error("Error fetching analysis:", err);
                if (err.response) {
                    console.error("Response data:", err.response.data);
                }
                setLoading(false);
            });
    }, [symbol, period]);

    if (loading) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                    <Activity size={48} color="var(--accent-primary)" />
                </motion.div>
                <h2 style={{ marginTop: '1rem' }} className="text-muted">Loading Full Analysis...</h2>
            </div>
        );
    }

    if (!data) return <div className="text-muted" style={{ textAlign: 'center', padding: '4rem' }}>Failed to load data for {symbol}</div>;

    const formatNumber = (num: number | undefined | null) => {
        if (num === undefined || num === null || isNaN(num)) return 'N/A';
        if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
        if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
        if (num >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
        return num.toFixed(2);
    };

    return (
        <div className="grid">
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', width: 'fit-content' }}>
                <ArrowLeft size={20} /> Back to Dashboard
            </Link>

            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h1 style={{ fontSize: '3rem', fontWeight: 800, margin: 0, lineHeight: 1 }}>{data.symbol.replace('.IS', '')}</h1>
                    <p className="text-muted" style={{ fontSize: '1.25rem', marginTop: '0.5rem' }}>{data.info.longName || data.info.shortName}</p>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                        <span className="badge badge-neutral">{data.info.sector}</span>
                        {data.info.industry && data.info.industry !== "N/A" && (
                            <span className="badge badge-neutral" style={{ opacity: 0.7 }}>{data.info.industry}</span>
                        )}
                    </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '3rem', fontWeight: 700, lineHeight: 1 }}>
                        ₺{(data.info.regularMarketPrice || data.technical_indicators.current_price)?.toFixed(2)}
                    </div>
                    <div style={{
                        display: 'inline-block',
                        marginTop: '0.5rem',
                        background: data.recommendation === 'Buy' ? 'var(--success)' : data.recommendation === 'Sell' ? 'var(--danger)' : 'var(--warning)',
                        color: 'white', padding: '0.25rem 1.5rem', borderRadius: '8px',
                        fontWeight: 'bold', fontSize: '1.25rem'
                    }}>
                        {data.recommendation.toUpperCase()}
                    </div>
                </div>
            </header>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* 1. Price Action Chart (Made Full Width) */}
                <div className="glass-card" style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                        <h3 style={{ margin: 0 }}>Price Action</h3>
                        <div style={{ display: 'flex', gap: '0.25rem', background: 'rgba(255,255,255,0.05)', padding: '0.25rem', borderRadius: '8px' }}>
                            {['1mo', '3mo', '6mo', '1y', 'ytd', 'max'].map(p => (
                                <button
                                    key={p}
                                    onClick={() => setPeriod(p)}
                                    style={{
                                        background: period === p ? 'var(--accent-primary)' : 'transparent',
                                        color: period === p ? 'white' : 'var(--text-secondary)',
                                        border: 'none',
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '6px',
                                        fontSize: '0.875rem',
                                        fontWeight: period === p ? 600 : 400,
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                        textTransform: 'uppercase'
                                    }}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div style={{ height: '350px', width: '100%' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData} margin={{ top: 5, right: 20, bottom: 40, left: 15 }}>
                                <defs>
                                    <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis
                                    dataKey="date"
                                    stroke="var(--text-secondary)"
                                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                                    tickLine={false}
                                    axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                                    angle={-45}
                                    textAnchor="end"
                                    height={50}
                                    tickFormatter={(val: string) => {
                                        if (!val || val === 'Today') return val;
                                        const d = new Date(val);
                                        if (isNaN(d.getTime())) return val;
                                        return `${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
                                    }}
                                    interval="preserveStartEnd"
                                    minTickGap={40}
                                />
                                <YAxis
                                    stroke="var(--text-secondary)"
                                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                                    tickLine={false}
                                    axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                                    domain={['dataMin - 5', 'dataMax + 5']}
                                    tickFormatter={(val: number) => `₺${val.toFixed(0)}`}
                                    width={55}
                                />
                                <Tooltip
                                    contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '0.8125rem' }}
                                    itemStyle={{ color: 'white' }}
                                    labelStyle={{ color: 'var(--text-secondary)', marginBottom: '4px', fontSize: '0.75rem' }}
                                    formatter={(value: any) => [`₺${Number(value).toFixed(2)}`, 'Price']}
                                    labelFormatter={(label: any) => {
                                        if (!label || label === 'Today') return label;
                                        const d = new Date(label);
                                        if (isNaN(d.getTime())) return label;
                                        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                                    }}
                                />
                                <Area type="monotone" dataKey="price" stroke="var(--accent-primary)" strokeWidth={2} fillOpacity={1} fill="url(#colorPrice)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* AI Projection Chart (1d, 3d, 1w, 1m) */}
                {data.projections && data.projections.length > 0 && (
                    <div className="glass-card" style={{ width: '100%' }}>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Target size={20} color="var(--warning)" /> Future Price Projection (30 Days)
                            </h3>
                            <p className="text-muted" style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                                Estimated trend based on EMA momentum, linear regression, and mean-reversion ensemble model.
                            </p>
                        </div>
                        <div style={{ height: '350px', width: '100%' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={data.projections} margin={{ top: 5, right: 20, bottom: 40, left: 15 }}>
                                    <defs>
                                        <linearGradient id="colorProjection" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="var(--warning)" stopOpacity={0.5} />
                                            <stop offset="95%" stopColor="var(--warning)" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <XAxis
                                        dataKey="date"
                                        stroke="var(--text-secondary)"
                                        tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                                        tickLine={false}
                                        axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                                        angle={-45}
                                        textAnchor="end"
                                        height={50}
                                        tickFormatter={(val: string) => {
                                            if (!val) return val;
                                            const d = new Date(val);
                                            if (isNaN(d.getTime())) return val;
                                            return `${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
                                        }}
                                        interval="preserveStartEnd"
                                        minTickGap={40}
                                    />
                                    <YAxis
                                        stroke="var(--text-secondary)"
                                        tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                                        tickLine={false}
                                        axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                                        domain={['dataMin - 5', 'dataMax + 5']}
                                        tickFormatter={(val: number) => `₺${val.toFixed(0)}`}
                                        width={55}
                                    />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '0.8125rem' }}
                                        itemStyle={{ color: 'white' }}
                                        labelStyle={{ color: 'var(--text-secondary)', marginBottom: '4px', fontSize: '0.75rem' }}
                                        formatter={(value: any) => [`₺${Number(value).toFixed(2)}`, 'Proj. Price']}
                                        labelFormatter={(label: any, payload: any) => {
                                            const d = new Date(label);
                                            const dateStr = !isNaN(d.getTime()) ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : label;
                                            const offset = payload?.[0]?.payload?.label;
                                            return offset ? `${dateStr} (${offset})` : dateStr;
                                        }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="price"
                                        stroke="var(--warning)"
                                        strokeWidth={2}
                                        strokeDasharray="5 5"
                                        fillOpacity={1}
                                        fill="url(#colorProjection)"
                                        activeDot={{ r: 6, fill: 'var(--warning)', stroke: 'white', strokeWidth: 2 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                {/* 2. AI Prediction & Technicals (Side by Side below chart) */}
                <div className="glass-card" style={{ width: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}><Target size={20} color="var(--accent-primary)" /> AI Prediction Model</h3>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.5rem' }}>
                        <div style={{ fontSize: '2.5rem', fontWeight: 700 }}>
                            {(data.probability_up * 100).toFixed(1)}% <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>Chance of UP</span>
                        </div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--danger)' }}>
                            {((1 - data.probability_up) * 100).toFixed(1)}% <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>DOWN</span>
                        </div>
                    </div>

                    {/* Visual Probability Bar Graphic */}
                    <div style={{ width: '100%', height: '24px', background: 'var(--danger)', borderRadius: '12px', overflow: 'hidden', display: 'flex' }}>
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${data.probability_up * 100}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            style={{ height: '100%', background: 'var(--success)' }}
                        />
                    </div>

                    <p className="text-muted" style={{ fontSize: '0.875rem', marginTop: '1rem' }}>
                        Probability calculated via Random Forest Classifier (100 estimators) analyzing historical Technical Indicators (RSI, MACD, SMA).
                    </p>
                </div>
            </div>

            {/* Fundamentals Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2" style={{ marginTop: '1.5rem', gap: '1.5rem' }}>
                <div className="glass-card">
                    <h3 style={{ marginBottom: '1.5rem' }}>Fundamentals & Market Data</h3>
                    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem' }}>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Prev Close</div><div style={{ fontWeight: 600 }}>₺{data.info.previousClose?.toFixed(2) || 'N/A'}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Open</div><div style={{ fontWeight: 600 }}>₺{data.info.open?.toFixed(2) || 'N/A'}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Day Range</div><div style={{ fontWeight: 600 }}>{data.info.dayLow?.toFixed(2) || 'N/A'} - {data.info.dayHigh?.toFixed(2) || 'N/A'}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>52W Range</div><div style={{ fontWeight: 600 }}>{data.info.fiftyTwoWeekLow?.toFixed(2) || 'N/A'} - {data.info.fiftyTwoWeekHigh?.toFixed(2) || 'N/A'}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Volume</div><div style={{ fontWeight: 600 }}>{formatNumber(data.info.volume)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Avg Volume</div><div style={{ fontWeight: 600 }}>{formatNumber(data.info.averageVolume)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Market Cap</div><div style={{ fontWeight: 600 }}>₺{formatNumber(data.info.marketCap)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Enterprise Val</div><div style={{ fontWeight: 600 }}>₺{formatNumber(data.info.enterpriseValue)}</div></div>
                    </div>
                </div>

                <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ marginBottom: '1.5rem' }}>Company Profile</h3>
                    {data.info.longBusinessSummary ? (
                        <p className="text-muted" style={{ fontSize: '0.875rem', lineHeight: 1.6, flex: 1 }}>
                            {data.info.longBusinessSummary}
                        </p>
                    ) : (
                        <p className="text-muted" style={{ fontStyle: 'italic', flex: 1 }}>No business summary available.</p>
                    )}

                    <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '1.5rem 0' }} />

                    <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div>
                            <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Employees</div>
                            <div style={{ fontWeight: 600 }}>{data.info.fullTimeEmployees ? data.info.fullTimeEmployees.toLocaleString() : 'N/A'}</div>
                        </div>
                        <div>
                            <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Website</div>
                            <div style={{ fontWeight: 600 }}>
                                {data.info.website ? (
                                    <a href={data.info.website} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>
                                        {data.info.website.replace(/^https?:\/\/(www\.)?/, '')}
                                    </a>
                                ) : 'N/A'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
