import Fastify from "fastify";

const app = Fastify({ logger: false });

app.get("/health", async () => ({
  status: "ok",
  service: "dashboard-web",
  timestamp: new Date().toISOString()
}));

app.get("/", async (_, reply) => {
  reply.type("text/html");
  return `<!doctype html>
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>Clawtrade Operator Dashboard</title>
      <style>
        body { font-family: ui-monospace, SFMono-Regular, monospace; background: #0f172a; color: #e2e8f0; margin: 0; padding: 24px; }
        h1 { margin-top: 0; }
        .grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
        .card { border: 1px solid #334155; border-radius: 12px; padding: 16px; background: #111827; }
        pre { white-space: pre-wrap; font-size: 12px; }
      </style>
    </head>
    <body>
      <h1>Clawtrade Dashboard</h1>
      <div class="grid">
        <div class="card"><h2>Mode</h2><pre id="mode">loading</pre></div>
        <div class="card"><h2>Orders</h2><pre id="orders">loading</pre></div>
        <div class="card"><h2>Positions</h2><pre id="positions">loading</pre></div>
        <div class="card"><h2>Signals</h2><pre id="signals">loading</pre></div>
        <div class="card"><h2>Incidents</h2><pre id="incidents">loading</pre></div>
      </div>
      <script>
        const token = localStorage.getItem("operator_token") || "change-me";
        async function load(path, target) {
          const response = await fetch("http://localhost:4006" + path, { headers: { Authorization: "Bearer " + token } });
          const data = await response.json();
          document.getElementById(target).textContent = JSON.stringify(data, null, 2);
        }
        load("/mode", "mode");
        load("/orders", "orders");
        load("/positions", "positions");
        load("/signals", "signals");
        load("/incidents", "incidents");
      </script>
    </body>
  </html>`;
});

const port = Number(process.env.PORT ?? 4008);
await app.listen({ host: "0.0.0.0", port });
