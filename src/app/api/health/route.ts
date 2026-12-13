// Liveness/readiness probe for Docker HEALTHCHECK and Kubernetes (KAN-73).
// Never cached, no external calls: it only says "this Node process can serve requests".
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } });
}
