import requests
import xml.etree.ElementTree as ET

def fetch_turkish_financial_news():
    """
    Fetches latest financial news from a Turkish RSS feed (e.g., Bloomberg HT or similar).
    For demonstration, we use a generic placeholder if real feeds face CORS/parsing issues,
    but here we attempt a basic RSS parse.
    """
    # Example RSS feed for Turkish Economy/Finance 
    # (Using TRT Haber Ekonomi for reliable public RSS without auth/paywalls)
    rss_url = "https://www.trthaber.com/ekonomi_articles.rss"
    
    news = []
    try:
        response = requests.get(rss_url, timeout=5)
        if response.status_code == 200:
            root = ET.fromstring(response.content)
            # Find all item tags
            items = list(root.findall('.//item'))
            for item in items[:10]: # Get top 10 news
                title = item.find('title').text if item.find('title') is not None else ""
                link = item.find('link').text if item.find('link') is not None else ""
                pubDate = item.find('pubDate').text if item.find('pubDate') is not None else ""
                description = item.find('description').text if item.find('description') is not None else ""
                
                news.append({
                    "title": title,
                    "link": link,
                    "pubDate": pubDate,
                    "description": description
                })
        else:
            return _get_fallback_news()
    except Exception as e:
        print(f"Error fetching news: {e}")
        return _get_fallback_news()
        
    return news

def _get_fallback_news():
    """Returns static mockup news if RSS fails."""
    return [
         {"title": "Borsa İstanbul'da Rekor Kapanış", "link": "#", "pubDate": "Bugün", "description": "BIST 100 endeksi günü yükselişle tamamladı."},
         {"title": "Merkez Bankası Faiz Kararını Açıkladı", "link": "#", "pubDate": "Bugün", "description": "TCMB politika faizini sabit bıraktı."},
         {"title": "Yeni Halka Arzlar Geliyor", "link": "#", "pubDate": "Dün", "description": "SPK bülteninde iki yeni şirketin halka arzına onay çıktı."}
    ]
