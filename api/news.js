const hasConfiguredKey = (key) =>
  Boolean(key && typeof key === 'string' && !key.startsWith('YOUR_') && key !== 'REDACTED_FOR_SECURITY');

const normalizeArticles = (articles, defaultSource, prefix, extractUrl, extractSummary, extractDate, extractSource) =>
  articles.map((article, index) => ({
    id: `${prefix}-${index}-${Date.now()}`,
    title: article?.title || 'Career Update',
    summary: extractSummary(article) || article?.title || 'Career Update',
    date: extractDate(article) || new Date().toISOString(),
    source: extractSource(article) || defaultSource,
    url: extractUrl(article) || '',
    trending: index < 3,
    featured: index === 0,
  }));

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const gnewsKey = process.env.GNEWS_API_KEY || process.env.VITE_GNEWS_API_KEY || '';
  const newsApiKey = process.env.NEWSAPI_KEY || process.env.VITE_NEWSAPI_KEY || '';
  const newsDataKey = process.env.NEWSDATA_KEY || process.env.VITE_NEWSDATA_KEY || '';

  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');

  try {
    if (hasConfiguredKey(gnewsKey)) {
      const query = 'career OR jobs OR education OR scholarship OR exam';
      const upstream = await fetch(
        `https://gnews.io/api/v4/search?q=${encodeURIComponent(query)}&lang=en&country=in&max=10&apikey=${encodeURIComponent(gnewsKey)}`
      );
      if (upstream.ok) {
        const data = await upstream.json();
        if (Array.isArray(data?.articles) && data.articles.length > 0) {
          return res.status(200).json({
            articles: normalizeArticles(
              data.articles,
              'GNews',
              'gnews',
              (a) => a?.url,
              (a) => a?.description,
              (a) => a?.publishedAt,
              (a) => a?.source?.name
            ),
          });
        }
      }
    }

    if (hasConfiguredKey(newsApiKey)) {
      const query = '(career OR jobs OR education OR scholarship) AND (India OR IIT OR engineering)';
      const upstream = await fetch(
        `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&language=en&sortBy=publishedAt&pageSize=10&apiKey=${encodeURIComponent(newsApiKey)}`
      );
      if (upstream.ok) {
        const data = await upstream.json();
        if (Array.isArray(data?.articles) && data.articles.length > 0) {
          return res.status(200).json({
            articles: normalizeArticles(
              data.articles,
              'NewsAPI',
              'newsapi',
              (a) => a?.url,
              (a) => a?.description || a?.content,
              (a) => a?.publishedAt,
              (a) => a?.source?.name
            ),
          });
        }
      }
    }

    if (hasConfiguredKey(newsDataKey)) {
      const query = 'career jobs education scholarship exam';
      const upstream = await fetch(
        `https://newsdata.io/api/1/news?apikey=${encodeURIComponent(newsDataKey)}&q=${encodeURIComponent(query)}&language=en&country=in`
      );
      if (upstream.ok) {
        const data = await upstream.json();
        if (Array.isArray(data?.results) && data.results.length > 0) {
          return res.status(200).json({
            articles: normalizeArticles(
              data.results,
              'NewsData',
              'newsdata',
              (a) => a?.link,
              (a) => a?.description || a?.content,
              (a) => a?.pubDate,
              (a) => a?.source_id
            ),
          });
        }
      }
    }
  } catch {
    // Gracefully return empty articles list so frontend displays curated updates
  }

  return res.status(200).json({ articles: [] });
}
