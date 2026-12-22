// The crawlers behind AI assistants and AI search, by the robots.txt token
// each company documents, as of December 2026. Oriol wants these assistants to
// read and cite the site, so robots.txt names every one of them and lets it in
// (src/app/robots.ts). Microsoft Copilot answers from Bing's index, which
// Bingbot builds, so it has no token of its own here and the wildcard group
// covers it.
export const AI_CRAWLERS = [
  // OpenAI: GPTBot gathers training data, OAI-SearchBot builds ChatGPT search,
  // and ChatGPT-User opens a page a person asked about.
  // https://developers.openai.com/api/docs/bots
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  // Anthropic: the same three roles for Claude.
  // https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  // Perplexity: its search index, and pages a person asked about.
  // https://docs.perplexity.ai/guides/bots
  'PerplexityBot',
  'Perplexity-User',
  // Google: Gemini's training and grounding outside Search. It is a token,
  // not a crawler: Googlebot does the fetching, and Search ignores it.
  // https://developers.google.com/crawling/docs/google-extended
  'Google-Extended',
  // Apple: the same kind of token for Apple's models. Applebot fetches.
  // https://support.apple.com/en-us/119829
  'Applebot-Extended',
  // Common Crawl, the open archive of the web that many models learn from.
  // https://commoncrawl.org/ccbot
  'CCBot',
  // Meta: training and Meta AI's search, which cites and links its sources.
  // https://developers.facebook.com/docs/sharing/webmasters/web-crawlers/
  'meta-externalagent',
  'meta-webindexer',
  // Amazon: Amazonbot, and the search behind Alexa.
  // https://developer.amazon.com/amazonbot
  'Amazonbot',
  'Amzn-SearchBot',
  // DuckDuckGo's AI-assisted answers.
  // https://duckduckgo.com/duckduckgo-help-pages/results/duckassistbot
  'DuckAssistBot',
  // Mistral: its search index, and pages a person asked about.
  // https://docs.mistral.ai/robots
  'MistralAI-Index',
  'MistralAI-User',
] as const
