import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, Target, TrendingUp, AlertTriangle, Activity } from 'lucide-react';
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
}

export default function AnalysisView() {
    const { symbol } = useParams();
    const [data, setData] = useState<StockData | null>(null);
    const [loading, setLoading] = useState(true);

    // Mock historical data for the chart, as the backend currently only returns latest features
    // In a real scenario, the backend would return historical data points
    const [chartData, setChartData] = useState<any[]>([]);

    useEffect(() => {
        if (!symbol) return;

        // Ensure the symbol sent to the API has the .IS suffix if it's a Turkish stock
        const apiSymbol = symbol.endsWith('.IS') ? symbol : `${symbol}.IS`;

        // Generate some mock history data trending towards current price for visual demonstration
        axios.get(`${API_BASE}/analyze/${apiSymbol}`)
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
                setLoading(false);
            });
    }, [symbol]);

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
        if (num === undefined || num === null) return 'N/A';
        if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
        if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
        if (num >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
        return num.toFixed(2);
    };

    const formatPercent = (num: number | undefined | null) => {
        if (num === undefined || num === null) return 'N/A';
        return `${(num * 100).toFixed(2)}%`;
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

            <div className="grid grid-cols-1 md:grid-cols-3">
                <div className="md:col-span-2 glass-card">
                    <h3 style={{ marginBottom: '1.5rem' }}>1-Year Price Trend (Actual)</h3>
                    <div style={{ height: '300px', width: '100%' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="date" hide />
                                <YAxis domain={['dataMin - 10', 'dataMax + 10']} hide />
                                <Tooltip
                                    contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px' }}
                                    itemStyle={{ color: 'white' }}
                                    formatter={(value: any) => [`₺${Number(value).toFixed(2)}`, 'Price']}
                                />
                                <Area type="monotone" dataKey="price" stroke="var(--accent-primary)" fillOpacity={1} fill="url(#colorPrice)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="grid grid-cols-1">
                    <div className="glass-card">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}><Target size={20} color="var(--accent-primary)" /> AI Prediction</h3>
                        <div style={{ fontSize: '2.5rem', fontWeight: 700 }}>
                            {(data.probability_up * 100).toFixed(1)}% <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>Chance of UP</span>
                        </div>
                        <p className="text-muted" style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                            Based on multiple technical feature aggregations computed by Random Forest Classifier over historical data.
                        </p>
                    </div>

                    <div className="glass-card">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}><Activity size={20} color="var(--accent-primary)" /> Key Technicals</h3>
                        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div>
                                <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>RSI (14)</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{data.technical_indicators.RSI?.toFixed(2)}</div>
                            </div>
                            <div>
                                <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>MACD</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{data.technical_indicators.MACD?.toFixed(2)}</div>
                            </div>
                            <div>
                                <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>SMA 20</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{data.technical_indicators.SMA_20?.toFixed(2)}</div>
                            </div>
                            <div>
                                <div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>SMA 50</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{data.technical_indicators.SMA_50?.toFixed(2)}</div>
                            </div>
                        </div>
                    </div>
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

                    <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '1.5rem 0' }} />

                    <h4 style={{ marginBottom: '1rem', opacity: 0.8 }}>Valuation & Ratios</h4>
                    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem' }}>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Trailing P/E</div><div style={{ fontWeight: 600 }}>{data.info.trailingPE?.toFixed(2) || 'N/A'}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Forward P/E</div><div style={{ fontWeight: 600 }}>{data.info.forwardPE?.toFixed(2) || 'N/A'}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Price/Book</div><div style={{ fontWeight: 600 }}>{data.info.priceToBook?.toFixed(2) || 'N/A'}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Beta</div><div style={{ fontWeight: 600 }}>{data.info.beta?.toFixed(2) || 'N/A'}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Div Yield</div><div style={{ fontWeight: 600 }}>{formatPercent(data.info.dividendYield)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>ROE</div><div style={{ fontWeight: 600 }}>{formatPercent(data.info.returnOnEquity)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>ROA</div><div style={{ fontWeight: 600 }}>{formatPercent(data.info.returnOnAssets)}</div></div>
                    </div>

                    <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '1.5rem 0' }} />

                    <h4 style={{ marginBottom: '1rem', opacity: 0.8 }}>Financial Health & Margins</h4>
                    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem' }}>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Profit Margin</div><div style={{ fontWeight: 600 }}>{formatPercent(data.info.profitMargins)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Oper Margin</div><div style={{ fontWeight: 600 }}>{formatPercent(data.info.operatingMargins)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Gross Margin</div><div style={{ fontWeight: 600 }}>{formatPercent(data.info.grossMargins)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Rev Growth</div><div style={{ fontWeight: 600 }}>{formatPercent(data.info.revenueGrowth)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Earn Growth</div><div style={{ fontWeight: 600 }}>{formatPercent(data.info.earningsGrowth)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Total Cash</div><div style={{ fontWeight: 600 }}>₺{formatNumber(data.info.totalCash)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Total Debt</div><div style={{ fontWeight: 600 }}>₺{formatNumber(data.info.totalDebt)}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Debt/Equity</div><div style={{ fontWeight: 600 }}>{data.info.debtToEquity?.toFixed(2) || 'N/A'}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Current Ratio</div><div style={{ fontWeight: 600 }}>{data.info.currentRatio?.toFixed(2) || 'N/A'}</div></div>
                        <div><div className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Free Cashflow</div><div style={{ fontWeight: 600 }}>₺{formatNumber(data.info.freeCashflow)}</div></div>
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
