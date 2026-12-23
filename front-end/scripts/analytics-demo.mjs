import { createServer } from "vite";
import seed from "../../back-end/scripts/analytics-seed.js";

const server = await createServer({
  server: { host: "localhost", port: 3000, strictPort: true },
  plugins: [
    {
      name: "analytics-preview",
      configureServer(vite) {
        vite.middlewares.use("/sample-data", (_req, res) => {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(seed()));
        });
        vite.middlewares.use(async (req, res, next) => {
          if (req.url.split("?")[0] !== "/analytics-demo") return next();
          const html = await vite.transformIndexHtml(
            "/analytics-demo.html",
            `<!doctype html>
          <html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
          <title>WiNGHacks • Analytics preview</title></head><body style="margin:0"><div id="root"></div>
          <script type="module">
            import {createElement} from 'react';
            import {createRoot} from 'react-dom/client';
            import {MemoryRouter} from 'react-router-dom';
            import {PortalWorkspace} from '/src/components/pages/applications/UserPortal.js';
            const session={
              user:{admin:true,firstName:'Alex',email:'alex@example.org',status:'Not Applied'},
              api:{get:async (_, {signal})=>({data:await (await fetch('/sample-data',{signal})).json()})},
              signOut:()=>location.assign('/')
            };
            createRoot(document.getElementById('root')).render(createElement(MemoryRouter,
              {initialEntries:['/portal?tab=analytics']},createElement(PortalWorkspace,{session,demo:true})));
          </script></body></html>`,
          );
          res.setHeader("Content-Type", "text/html");
          res.end(html);
        });
      },
    },
  ],
});
await server.listen();
server.printUrls();
