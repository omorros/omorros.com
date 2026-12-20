import { llmsFullTxt } from '@/data/llms-full'

// Built once at deploy time, like /llms.txt.
export const dynamic = 'force-static'

export function GET() {
  return new Response(llmsFullTxt(), {
    headers: {
      'Content-Type': 'text/plain; charset=UTF-8',
      // A search result should be the page itself, not this copy of it, so
      // the file stays out of search indexes while assistants can still
      // read it. Google suggests the same for llms.txt:
      // https://www.seroundtable.com/google-noindex-llms-txt-39798.html
      'X-Robots-Tag': 'noindex',
    },
  })
}
