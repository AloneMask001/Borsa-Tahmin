# 📈 Borsa-Tahmin (BorsaAI)

> **🤖 Bu proje tamamen [Antigravity AI](https://github.com/google-deepmind) tarafından, kullanıcı promptları doğrultusunda sıfırdan geliştirilmiştir.**  
> Hiçbir kod satırı manuel olarak yazılmamış olup, tüm geliştirme süreci **vibe-coding** ortamında, kullanıcı promptları ile gerçekleştirilmiştir.

---

## 🚀 Proje Hakkında

**Borsa-Tahmin**, Borsa İstanbul (BIST100) hisselerini analiz eden, teknik göstergeler hesaplayan ve yapay zeka destekli fiyat tahminleri sunan **full-stack** bir web uygulamasıdır.

Uygulama, canlı piyasa verilerini çekerek hisseler üzerinde otomatik teknik analiz yapar, **Al / Tut / Sat** önerileri üretir ve gelecek fiyat projeksiyonları sunar.

---

## ✨ Özellikler

| Özellik | Açıklama |
|---|---|
| 📊 **Hisse Takip Paneli** | BIST100 hisselerini Al / Tut / Sat sütunlarında kategorize eder |
| 🔍 **Hisse Arama** | İstediğiniz hisseyi arayıp takip listenize ekleyin |
| 📈 **Teknik Analiz** | RSI, MACD, SMA-20, SMA-50 göstergeleri ile detaylı analiz |
| 🤖 **AI Fiyat Tahminleri** | Makine öğrenmesi modelleri ile 1 gün, 3 gün, 1 hafta ve 1 ay projeksiyonları |
| 📰 **Finansal Haberler** | Güncel Türk finans haberlerini takip edin |
| 🎨 **Modern UI** | Glassmorphism tasarım, karanlık tema, animasyonlu arayüz |

---

## 🛠️ Teknoloji Yığını

### Backend
- **Python** + **FastAPI** — Yüksek performanslı REST API
- **yfinance** — Canlı borsa verileri
- **pandas** & **NumPy** — Veri işleme ve analiz
- **scikit-learn** — Makine öğrenmesi modelleri (Random Forest)
- **ta** (Technical Analysis) — Teknik gösterge hesaplamaları

### Frontend
- **React** + **TypeScript** — Modern, tip güvenli UI
- **Vite** — Ultra hızlı geliştirme ortamı
- **Recharts** — İnteraktif grafik ve chart kütüphanesi
- **Lucide React** — Şık ikon seti
- **React Router** — SPA navigasyonu

---

## 📦 Kurulum

### Gereksinimler
- Python 3.9+
- Node.js 18+
- npm veya yarn

### 1. Repo'yu Klonlayın
```bash
git clone https://github.com/AloneMask001/Borsa-Tahmin.git
cd Borsa-Tahmin
```

### 2. Backend Kurulumu
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Kurulumu
```bash
cd frontend
npm install
npm run dev
```

Uygulama varsayılan olarak şu adreslerde çalışır:
- 🖥️ **Frontend:** `http://localhost:5173`
- ⚙️ **Backend API:** `http://localhost:8000`
- 📚 **API Docs:** `http://localhost:8000/docs`

---

## 📸 Ekran Görüntüleri

> *Yakında eklenecektir.*

---

## 🗂️ Proje Yapısı

```
Borsa-Tahmin/
├── backend/
│   └── app/
│       ├── main.py          # FastAPI uygulama & endpointler
│       ├── data.py           # Borsa veri çekme modülü
│       ├── analysis.py       # Teknik analiz & ML tahminleri
│       └── news.py           # Haber çekme modülü
├── frontend/
│   └── src/
│       ├── App.tsx           # Ana uygulama & navigasyon
│       ├── pages/
│       │   ├── Dashboard.tsx     # Hisse takip paneli
│       │   ├── AnalysisView.tsx  # Detaylı analiz sayfası
│       │   └── NewsFeed.tsx      # Haber akışı
│       ├── index.css         # Global stiller & tasarım sistemi
│       └── main.tsx          # React entry point
└── README.md
```

---

## 🔌 API Endpointleri

| Method | Endpoint | Açıklama |
|---|---|---|
| `GET` | `/api/symbols` | BIST100 hisse sembollerini listeler |
| `GET` | `/api/analyze/{symbol}` | Hisse analizi & tahmin (TA, ML projeksiyonları) |
| `GET` | `/api/news` | Güncel finansal haberleri getirir |

---

## 🧠 AI Model Detayları

Fiyat tahminleri **Random Forest Classifier** tabanlı bir model ile yapılmaktadır:

- **Girdi Özellikleri:** RSI, MACD, SMA-20, SMA-50, hacim değişimi
- **Çıktı:** Yükseliş olasılığı + Al/Tut/Sat önerisi
- **Projeksiyon:** Monte Carlo benzeri simülasyon ile 1 gün – 1 ay arası fiyat projeksiyonları
- **Güven Aralığı:** Her projeksiyon üst ve alt bandlarla birlikte sunulur

---

## 📝 Lisans

Bu proje açık kaynaklıdır. Kullanım ve katkılarınız için teşekkürler!

---

<p align="center">
  <b>🤖 Powered by Antigravity AI — Built entirely in a vibe-coding environment</b><br>
  <sub>Her satır kod, kullanıcı promptları ve Antigravity AI ile vibe-coding ortamında oluşturulmuştur.</sub>
</p>
