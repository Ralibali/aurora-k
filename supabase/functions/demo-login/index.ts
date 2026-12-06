// The public demo uses static fictional data. Published clients on an older
// bundle receive a migration signal without creating or signing into any account.
Deno.serve((req) => new Response(req.method === "OPTIONS" ? null : JSON.stringify({error:"demo_moved", path:"/demo"}), {
  status: req.method === "OPTIONS" ? 204 : 410,
  headers: {"Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info", "Content-Type":"application/json", "Cache-Control":"no-store"},
}));
