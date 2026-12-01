export const revalidate = 3600;

export async function GET(_request: Request, { params }: { params: Promise<{ host: string }> }) {
  const { host } = await params;
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: https://${decodeURIComponent(host)}/sitemap.xml\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
