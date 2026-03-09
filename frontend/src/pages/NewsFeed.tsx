import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Newspaper, ExternalLink, Calendar } from 'lucide-react';

const API_BASE = 'http://localhost:8000/api';

interface NewsItem {
    title: string;
    link: string;
    pubDate: string;
    description: string;
}

export default function NewsFeed() {
    const [news, setNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        axios.get(`${API_BASE}/news`)
            .then(res => {
                setNews(res.data.news);
                setLoading(false);
            })
            .catch(err => {
                console.error("Error fetching news:", err);
                setLoading(false);
            });
    }, []);

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '3rem' }} className="text-muted">Loading Latest News...</div>;
    }

    return (
        <div className="grid">
            <header style={{ marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '2.5rem', fontWeight: 800 }}>News & Media Hub</h1>
                <p className="text-muted">Latest financial news and KAP announcements for Borsa Istanbul.</p>
            </header>

            <div className="grid grid-cols-1">
                {news.map((item, i) => (
                    <motion.a
                        href={item.link !== "#" ? item.link : undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        key={i}
                        className="glass-card"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        style={{
                            display: 'flex', gap: '1.5rem', textDecoration: 'none', color: 'inherit',
                            flexDirection: 'column'
                        }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                <div style={{ padding: '0.75rem', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '12px', color: 'var(--accent-primary)' }}>
                                    <Newspaper size={24} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '1.25rem', margin: '0 0 0.25rem 0', fontWeight: 600 }}>{item.title}</h3>
                                    <div className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                                        <Calendar size={14} /> {item.pubDate}
                                    </div>
                                </div>
                            </div>
                            {item.link !== "#" && <ExternalLink size={20} className="text-muted" />}
                        </div>
                        {item.description && (
                            <p className="text-secondary" style={{ marginTop: '0.5rem', lineHeight: 1.6 }}>
                                {/* Parse simple HTML or display as text, assuming plain text for safety */}
                                {item.description.replace(/<[^>]*>?/gm, '').substring(0, 150)}...
                            </p>
                        )}
                    </motion.a>
                ))}
            </div>
        </div>
    );
}
