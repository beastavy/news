import { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, Newspaper, Zap, ArrowRight, Clock } from "lucide-react";

// 🔑 API Keys from env (fallback to undefined). Define in .env: VITE_CURRENTS_API_KEY, VITE_NEWSDATA_API_KEY, VITE_NEWSAPI_KEY, VITE_GNEWS_KEY, VITE_WORLDNEWS_KEY, VITE_UNSPLASH_ACCESS
const CURRENTS_API_KEY = import.meta.env.VITE_CURRENTS_API_KEY;
const NEWSDATA_API_KEY = import.meta.env.VITE_NEWSDATA_API_KEY;
const NEWSAPI_KEY = import.meta.env.VITE_NEWSAPI_KEY;
const GNEWS_KEY = import.meta.env.VITE_GNEWS_KEY;
const WORLDNEWS_KEY = import.meta.env.VITE_WORLDNEWS_KEY;
const UNSPLASH_ACCESS = import.meta.env.VITE_UNSPLASH_ACCESS;
const IS_DEV = import.meta.env.DEV;

const TECH_KEYWORDS = [
  "tech",
  "technology",
  "ai",
  "artificial intelligence",
  "software",
  "app",
  "apps",
  "computer",
  "computing",
  "gadget",
  "smartphone",
  "device",
  "internet",
  "cloud",
  "saas",
  "startup",
  "programming",
  "developer",
  "code",
  "coding",
  "cyber",
  "security",
  "cybersecurity",
  "chip",
  "semiconductor",
  "nvidia",
  "intel",
  "microsoft",
  "google",
  "apple",
  "amazon",
  "meta",
  "openai",
  "xai",
  "machine learning",
  "ml",
  "neural",
  "gpu",
  "cpu",
  "data center",
  "quantum computing",
];

function isTechnologyText(text) {
  if (!text) return false;
  const lower = text.toLowerCase();
  return TECH_KEYWORDS.some((kw) => lower.includes(kw));
}

const CATEGORY_KEYWORDS = {
  Technology: TECH_KEYWORDS,
  Business: [
    "business",
    "economy",
    "market",
    "stock",
    "stocks",
    "finance",
    "financial",
    "company",
    "companies",
    "earnings",
    "merger",
    "ipo",
    "startup",
    "revenue",
  ],
  Sports: [
    "sport",
    "sports",
    "football",
    "soccer",
    "nba",
    "nfl",
    "mlb",
    "cricket",
    "tennis",
    "golf",
    "olympic",
    "fifa",
    "match",
    "tournament",
  ],
  Science: [
    "science",
    "space",
    "nasa",
    "research",
    "study",
    "physics",
    "chemistry",
    "biology",
    "astronomy",
    "quantum",
    "spacex",
    "rocket",
    "telescope",
    "genetic",
    "genome",
    "microbiology",
    "particle",
  ],
  Entertainment: [
    "entertainment",
    "movie",
    "film",
    "tv",
    "series",
    "celebrity",
    "music",
    "hollywood",
    "bollywood",
    "award",
  ],
  Health: [
    "health",
    "medical",
    "medicine",
    "covid",
    "vaccine",
    "wellness",
    "hospital",
    "doctor",
    "diet",
  ],
  World: ["world", "global", "international", "geopolitics", "foreign"],
};

const KNOWN_CATEGORIES = [
  "Technology",
  "Business",
  "Sports",
  "Science",
  "Entertainment",
  "Health",
  "World",
];

function normalizeProvidedCategory(raw) {
  if (!raw) return undefined;
  const c = String(raw).toLowerCase();
  if (c.includes("tech")) return "Technology";
  if (c.includes("business") || c.includes("econom")) return "Business";
  if (c.includes("sport")) return "Sports";
  if (c.includes("science") || c.includes("space") || c.includes("research")) return "Science";
  if (c.includes("entertain") || c.includes("movie") || c.includes("music") || c.includes("tv")) return "Entertainment";
  if (c.includes("health") || c.includes("medical") || c.includes("covid")) return "Health";
  if (c.includes("world") || c.includes("global") || c.includes("international")) return "World";
  return undefined;
}

const SOURCE_HINTS = [
  { match: /techcrunch|the verge|wired|engadget|gizmodo|ars technica/i, category: "Technology", weight: 3 },
  { match: /bloomberg|wsj|wall street journal|cnbc|financial times|reuters business/i, category: "Business", weight: 3 },
  { match: /espn|sky sports|bleacher report|nbcsports|fox sports/i, category: "Sports", weight: 3 },
  { match: /nasa|nature|scientific american|new scientist/i, category: "Science", weight: 3 },
  { match: /variety|hollywood reporter|rolling stone|billboard/i, category: "Entertainment", weight: 3 },
  { match: /who|nih|medical news today|webmd/i, category: "Health", weight: 3 },
];

function computeCanonicalCategory(article) {
  // 1) API provided category wins if it maps clearly
  const provided = normalizeProvidedCategory(
    Array.isArray(article.category) ? article.category[0] : article.category
  );
  if (provided) return provided;

  // 2) Score by keywords
  const haystack = `${article.title || ""} ${article.description || ""} ${
    article.source?.name || ""
  }`.toLowerCase();

  const scores = new Map(KNOWN_CATEGORIES.map((c) => [c, 0]));
  for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS)) {
    let count = 0;
    for (const w of words) {
      if (haystack.includes(w.toLowerCase())) count += 1;
    }
    scores.set(cat, (scores.get(cat) || 0) + count);
  }

  // 3) Boost by source hints
  for (const { match, category, weight } of SOURCE_HINTS) {
    if ((article.source?.name || "").match(match)) {
      scores.set(category, (scores.get(category) || 0) + weight);
    }
  }

  // 4) Pick highest score with a minimum threshold
  let bestCat = "World";
  let bestScore = -1;
  for (const [cat, score] of scores.entries()) {
    if (score > bestScore) {
      bestScore = score;
      bestCat = cat;
    }
  }
  return bestScore >= 1 ? bestCat : "World";
}

function matchesSelectedCategory(article, selectedCategory) {
  if (selectedCategory === "All") return true;
  const canonical = (article.canonicalCategory || article.category || "World").toLowerCase();
  if (canonical === selectedCategory.toLowerCase()) return true;
  const haystack = `${article.title || ""} ${article.description || ""} ${article.source?.name || ""}`;
  if (selectedCategory === "Technology") return isTechnologyText(haystack);
  if (selectedCategory === "Science") {
    const scienceWords = CATEGORY_KEYWORDS.Science || [];
    const lower = haystack.toLowerCase();
    return scienceWords.some((w) => lower.includes(w.toLowerCase()));
  }
  return false;
}

// 🌐 API Endpoints
// In dev, call proxied external endpoints with client-side keys. In prod (Vercel), call our serverless routes without keys.
const CURRENTS_URL = IS_DEV && CURRENTS_API_KEY
  ? `/api/currents/v1/latest-news?language=en&country=US&apiKey=${CURRENTS_API_KEY}`
  : `/api/currents/v1/latest-news?language=en&country=US`;
const NEWSDATA_URL = IS_DEV && NEWSDATA_API_KEY
  ? `/api/newsdata/api/1/news?apikey=${NEWSDATA_API_KEY}&country=US&language=en`
  : `/api/newsdata/api/1/news?country=US&language=en`;
const NEWSAPI_URL = IS_DEV && NEWSAPI_KEY
  ? `/api/newsapi/v2/top-headlines?country=us&apiKey=${NEWSAPI_KEY}`
  : `/api/newsapi/v2/top-headlines?country=us`;
const GNEWS_URL = IS_DEV && GNEWS_KEY
  ? `/api/gnews/api/v4/top-headlines?lang=en&country=us&token=${GNEWS_KEY}`
  : `/api/gnews/api/v4/top-headlines?lang=en&country=us`;
const WORLDNEWS_URL = IS_DEV && WORLDNEWS_KEY
  ? `/api/worldnews/search-news?language=en&number=50&api-key=${WORLDNEWS_KEY}`
  : `/api/worldnews/search-news?language=en&number=50`;

const SAMPLE_ARTICLES = [
  {
    title: "Welcome to NewsPulse",
    description: "Add your API keys to load live news from Currents and NewsData.io.",
    url: "#",
    urlToImage: "https://placehold.co/800x450/e2e8f0/64748b?text=News",
    source: { name: "Demo" },
    publishedAt: new Date().toISOString(),
    category: "Technology",
  },
  {
    title: "Smooth animations with Framer Motion",
    description: "This UI uses Framer Motion and Tailwind CSS.",
    url: "#",
    urlToImage: "https://placehold.co/800x450/1f2937/93c5fd?text=Framer+Motion",
    source: { name: "Demo" },
    publishedAt: new Date().toISOString(),
    category: "Design",
  },
];

export default function App() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    const fetchNews = async () => {
      setLoading(true);
      setError(null);

      const fetchers = [];
      if (CURRENTS_URL) {
        fetchers.push(
          fetch(CURRENTS_URL)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Currents API: ${r.status}`))))
            .then((json) =>
              Array.isArray(json.news)
                ? json.news.map((a) => ({
                    title: a.title,
                    description: a.description || "No summary available.",
                    url: a.url,
                    urlToImage: a.image || "https://placehold.co/400x225/e2e8f0/64748b?text=No+Image",
                    source: { name: a.author || a.publisher || "Unknown" },
                    publishedAt: a.published,
                    category:
                      Array.isArray(a.category)
                        ? a.category[0]
                        : a.category || (isTechnologyText(`${a.title} ${a.description} ${a.author || a.publisher || ""}`) ? "Technology" : "Top"),
                  }))
                : []
            )
        );
      }
      if (NEWSDATA_URL) {
        fetchers.push(
          fetch(NEWSDATA_URL)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`NewsData.io: ${r.status}`))))
            .then((json) =>
              Array.isArray(json.results)
                ? json.results.map((a) => ({
                    title: a.title,
                    description: a.description || a.content?.substring(0, 150) + "..." || "No summary.",
                    url: a.link,
                    urlToImage: a.image_url || "https://placehold.co/400x225/1e293b/64748b?text=News",
                    source: { name: a.source_id?.toUpperCase() || "Unknown" },
                    publishedAt: a.pubDate,
                    category:
                      Array.isArray(a.category)
                        ? a.category[0]
                        : a.category || (isTechnologyText(`${a.title} ${a.description} ${a.source_id || ""}`) ? "Technology" : "Top"),
                  }))
                : []
            )
        );
      }
      if (NEWSAPI_URL) {
        fetchers.push(
          fetch(NEWSAPI_URL)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`NewsAPI: ${r.status}`))))
            .then((json) =>
              Array.isArray(json.articles)
                ? json.articles.map((a) => ({
                    title: a.title,
                    description: a.description || "No summary available.",
                    url: a.url,
                    urlToImage: a.urlToImage || "https://placehold.co/400x225/0b1220/64748b?text=NewsAPI",
                    source: { name: a.source?.name || "NewsAPI" },
                    publishedAt: a.publishedAt,
                    category: isTechnologyText(`${a.title} ${a.description} ${a.source?.name || ""}`) ? "Technology" : "Top",
                  }))
                : []
            )
        );
      }
      if (GNEWS_URL) {
        fetchers.push(
          fetch(GNEWS_URL)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`GNews: ${r.status}`))))
            .then((json) =>
              Array.isArray(json.articles)
                ? json.articles.map((a) => ({
                    title: a.title,
                    description: a.description || "No summary available.",
                    url: a.url,
                    urlToImage: a.image || "",
                    source: { name: a.source?.name || "GNews" },
                    publishedAt: a.publishedAt,
                    category: isTechnologyText(`${a.title} ${a.description} ${a.source?.name || ""}`) ? "Technology" : "Top",
                  }))
                : []
            )
        );
      }
      if (WORLDNEWS_URL) {
        fetchers.push(
          fetch(WORLDNEWS_URL)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`WorldNews: ${r.status}`))))
            .then((json) =>
              Array.isArray(json.news)
                ? json.news.map((a) => ({
                    title: a.title,
                    description: a.text || a.summary || "No summary available.",
                    url: a.url,
                    urlToImage: a.image || a.video_thumbnail || "",
                    source: { name: a.source || "WorldNews" },
                    publishedAt: a.publish_date || a.publishedAt,
                    category:
                      Array.isArray(a.category)
                        ? a.category[0]
                        : a.category || (isTechnologyText(`${a.title} ${a.text || a.summary || ""} ${a.source || ""}`) ? "Technology" : "World"),
                  }))
                : []
            )
        );
      }

      try {
        const results = await Promise.allSettled(fetchers);
        let merged = results
          .filter((r) => r.status === "fulfilled")
          .flatMap((r) => r.value);

        // Compute a single canonical category per article
        merged = merged.map((a) => ({ ...a, canonicalCategory: computeCanonicalCategory(a) }));

        // Deduplicate by URL or title
        const seen = new Set();
        const unique = merged.filter((a) => {
          const key = a.url || a.title;
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });

        if (unique.length === 0) {
          const demo = SAMPLE_ARTICLES.map((a) => ({ ...a, canonicalCategory: computeCanonicalCategory(a) }));
          setArticles(demo);
          setNotice("Showing demo content. Add API keys to load live news.");
        } else {
          setArticles(unique);
        }
      } catch (err) {
        // Fall back to demo content without blocking UI
        const demo = SAMPLE_ARTICLES.map((a) => ({ ...a, canonicalCategory: computeCanonicalCategory(a) }));
        setArticles(demo);
        setNotice("Showing demo content due to a network/API error.");
        setError(null);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, []);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      const matchesQuery =
        !q ||
        a.title?.toLowerCase().includes(q) ||
        a.description?.toLowerCase().includes(q) ||
        a.source?.name?.toLowerCase().includes(q);
      const matchesCategory = matchesSelectedCategory(a, category);
      return matchesQuery && matchesCategory;
    });
  }, [articles, query, category]);

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-900 via-gray-900 to-black">
      {/* Grid Background */}
      <div
        className="absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      ></div>

      {/* Header */}
      <header className="relative z-10 backdrop-blur-md bg-white/5 sticky top-0 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Newspaper className="text-blue-400" size={28} />
              <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                NewsPulse
              </h1>
            </div>

            <div className="flex items-center gap-2 text-sm text-green-400">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span>Live Updates</span>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 px-6 py-20 text-center text-white">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h2 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
            Stay Ahead with
            <br />
            <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Real-Time News
            </span>
          </h2>
          <p className="text-xl text-gray-300 mb-10 max-w-3xl mx-auto">
            Breaking stories from trusted sources around the globe.
          </p>

          {/* Search */}
          <div className="max-w-2xl mx-auto relative">
            <input
              type="text"
              placeholder="Search headlines..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full px-6 py-5 pl-14 bg-white/10 backdrop-blur-sm border border-white/30 rounded-full text-white placeholder:text-gray-400 focus:outline-none focus:ring-4 focus:ring-blue-500/30 text-lg"
            />
            <Search className="absolute left-6 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          </div>
        </motion.div>
      </section>

      {/* News Grid */}
      <main className="relative z-10 px-6 pb-20">
        <div className="max-w-6xl mx-auto mb-6 flex flex-wrap gap-2">
          {["All", "Technology", "Business", "Sports", "Science", "Entertainment", "Health", "World"].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full border text-xs font-medium transition-colors ${
                category === cat
                  ? "bg-blue-500/20 border-blue-500/50 text-blue-300"
                  : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <Zap className="w-16 h-16 text-yellow-400 animate-spin" />
            <p className="mt-6 text-white text-2xl">Fetching updates...</p>
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-8xl mb-4">🔍</div>
            <h3 className="text-2xl font-semibold text-white mb-2">No Results Found</h3>
            <p className="text-gray-400">Try a different keyword.</p>
          </div>
        ) : (
          <motion.div
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: { staggerChildren: 0.1 },
              },
            }}
          >
            {filteredArticles.map((article, index) => (
              <motion.article
                key={index}
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  visible: { opacity: 1, y: 0 },
                }}
                whileHover={{ y: -10 }}
                className="group bg-white/5 backdrop-blur-md rounded-3xl overflow-hidden border border-white/10 shadow-2xl hover:shadow-3xl transition-all duration-500"
              >
                <div className="aspect-video overflow-hidden">
                  <img
                    src={
                      article.urlToImage && article.urlToImage.startsWith("http")
                        ? article.urlToImage
                        : `https://source.unsplash.com/random/800x450/?news,${encodeURIComponent(
                            article.category || article.source?.name || "world"
                          )}`
                    }
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    onError={(e) => {
                      e.currentTarget.src = `https://source.unsplash.com/random/800x450/?headline,${encodeURIComponent(
                        article.source?.name || "breaking"
                      )}`;
                    }}
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="px-3 py-1 bg-blue-500/20 text-blue-300 text-xs font-bold rounded-full border border-blue-500/30">
                      {article.source.name}
                    </span>
                    <time className="text-xs text-gray-500 inline-flex items-center gap-1">
                      <Clock size={12} />
                      {new Date(article.publishedAt).toLocaleString()}
                    </time>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-3 line-clamp-2 group-hover:text-blue-300 transition-colors">
                    {article.title}
                  </h3>
                  <p className="text-gray-400 text-sm mb-4 line-clamp-3">{article.description}</p>
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 font-medium text-sm transition-all"
                  >
                    Read Full Story
                    <ArrowRight size={16} className="transform group-hover:translate-x-1 transition-transform" />
                  </a>
                </div>
              </motion.article>
            ))}
          </motion.div>
        )}
      </main>

      {notice && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-sm shadow-lg">
          {notice}
        </div>
      )}

      {/* Footer */}
      <footer className="relative z-10 backdrop-blur-md bg-white/5 border-t border-white/10 py-8">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <div className="flex justify-center items-center gap-2 mb-2">
            <Zap size={16} className="text-blue-400" />
            <span className="font-semibold text-white">NewsPulse</span>
          </div>
          <p className="text-gray-400 text-sm">
            Powered by Currents API & NewsData.io • Always up to date
          </p>
        </div>
      </footer>
    </div>
  );
}


