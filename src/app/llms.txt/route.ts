import { llmsTxt } from '@/data/llms'

// Built once at deploy time, like the static file it replaces.
export const dynamic = 'force-static'

export function GET() {
  return new Response(llmsTxt(), {
    headers: {
      'Content-Type': 'text/plain; charset=UTF-8',
      // A search result should be the page itself, not this summary of the
      // site, so the file stays out of search indexes while assistants can
      // still read it, as Google's John Mueller suggests:
      // https://www.seroundtable.com/google-noindex-llms-txt-39798.html
      'X-Robots-Tag': 'noindex',
    },
  })
}
