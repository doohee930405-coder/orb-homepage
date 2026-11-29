import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Patch prerender-output-paths.js: decodeURI for Korean slugs to prevent exceeding 255-byte path limits
const targetFile = path.resolve(
  __dirname,
  '../node_modules/vinext/dist/utils/prerender-output-paths.js'
);

if (fs.existsSync(targetFile)) {
  let content = fs.readFileSync(targetFile, 'utf-8');
  let changed = false;

  if (!content.includes('decodeURI(urlPath)')) {
    content = content.replace(
      'const clean = urlPath.replace(/^\\//, "");',
      'let clean; try { clean = decodeURI(urlPath).replace(/^\\//, ""); } catch { clean = urlPath.replace(/^\\//, ""); }'
    );
    content = content.replace(
      'return urlPath.replace(/^\\//, "") + ".rsc";',
      'let clean; try { clean = decodeURI(urlPath).replace(/^\\//, ""); } catch { clean = urlPath.replace(/^\\//, ""); } return clean + ".rsc";'
    );
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(targetFile, content, 'utf-8');
    console.log('[patch-vinext] Successfully patched vinext prerender-output-paths.js');
  } else {
    console.log('[patch-vinext] vinext prerender-output-paths.js already patched');
  }
}

// 2. Patch prod-server.js: unref the server and sockets when purpose === 'prerender' so it never prevents process exit
const prodServerJs = path.resolve(
  __dirname,
  '../node_modules/vinext/dist/server/prod-server.js'
);

if (fs.existsSync(prodServerJs)) {
  let sContent = fs.readFileSync(prodServerJs, 'utf-8');
  let sChanged = false;
  const targetPattern = 'if (!silent) logProdServerStarted(host, actualPort, purpose);';
  const unrefReplacement = 'if (!silent) logProdServerStarted(host, actualPort, purpose);\n\t\t\tif (purpose === "prerender") { try { server.unref(); server.on("connection", (sock) => { try { sock.unref(); } catch {} }); } catch {} } // [patch-vinext] unref prerender server';

  if (!sContent.includes('[patch-vinext] unref prerender server')) {
    sContent = sContent.replaceAll(targetPattern, unrefReplacement);
    sChanged = true;
  }

  if (sChanged) {
    fs.writeFileSync(prodServerJs, sContent, 'utf-8');
    console.log('[patch-vinext] Successfully patched unref prerender server in prod-server.js');
  } else {
    console.log('[patch-vinext] vinext prod-server.js already patched for unref');
  }
}

// 3. Patch prerender.js: closeAllConnections + unref + timeout to prevent hanging on server.close() in Windows
const prerenderJs = path.resolve(
  __dirname,
  '../node_modules/vinext/dist/build/prerender.js'
);

if (fs.existsSync(prerenderJs)) {
  let pContent = fs.readFileSync(prerenderJs, 'utf-8');
  let pChanged = false;

  const robustCloseSnippet = `if (ownedProdServerHandle) {
\t\t\ttry { ownedProdServerHandle.server.closeAllConnections?.(); } catch {}
\t\t\ttry { ownedProdServerHandle.server.unref?.(); } catch {}
\t\t\tawait new Promise((resolve) => {
\t\t\t\tconst t = setTimeout(resolve, 200);
\t\t\t\tif (t.unref) t.unref();
\t\t\t\ttry {
\t\t\t\t\townedProdServerHandle.server.close(() => {
\t\t\t\t\t\tclearTimeout(t);
\t\t\t\t\t\tresolve();
\t\t\t\t\t});
\t\t\t\t} catch {
\t\t\t\t\tclearTimeout(t);
\t\t\t\t\tresolve();
\t\t\t\t}
\t\t\t});
\t\t}`;

  if (!pContent.includes('setTimeout(resolve, 200)')) {
    // Replace previously patched version if present
    const prevPatched = 'if (ownedProdServerHandle) { try { ownedProdServerHandle.server.closeAllConnections(); } catch {} await new Promise((resolve) => ownedProdServerHandle.server.close(() => resolve())); }';
    // Replace original unpatched version if present
    const original = 'if (ownedProdServerHandle) await new Promise((resolve) => ownedProdServerHandle.server.close(() => resolve()));';

    if (pContent.includes(prevPatched)) {
      pContent = pContent.replaceAll(prevPatched, robustCloseSnippet);
      pChanged = true;
    } else if (pContent.includes(original)) {
      pContent = pContent.replaceAll(original, robustCloseSnippet);
      pChanged = true;
    }

    if (pChanged) {
      fs.writeFileSync(prerenderJs, pContent, 'utf-8');
      console.log('[patch-vinext] Successfully patched robust server shutdown in prerender.js');
    }
  } else {
    console.log('[patch-vinext] vinext prerender.js already patched with robust shutdown');
  }
}

// 4. Patch run-prerender.js: closeAllConnections + unref + timeout for sharedProdServer
const runPrerenderJs = path.resolve(
  __dirname,
  '../node_modules/vinext/dist/build/run-prerender.js'
);

if (fs.existsSync(runPrerenderJs)) {
  let rContent = fs.readFileSync(runPrerenderJs, 'utf-8');
  let rChanged = false;

  const robustSharedCloseSnippet = `if (sharedProdServer) {
\t\t\ttry { sharedProdServer.server.closeAllConnections?.(); } catch {}
\t\t\ttry { sharedProdServer.server.unref?.(); } catch {}
\t\t\tawait new Promise((resolve) => {
\t\t\t\tconst t = setTimeout(resolve, 200);
\t\t\t\tif (t.unref) t.unref();
\t\t\t\ttry {
\t\t\t\t\tsharedProdServer.server.close(() => {
\t\t\t\t\t\tclearTimeout(t);
\t\t\t\t\t\tresolve();
\t\t\t\t\t});
\t\t\t\t} catch {
\t\t\t\t\tclearTimeout(t);
\t\t\t\t\tresolve();
\t\t\t\t}
\t\t\t});
\t\t}`;

  const originalShared = 'if (sharedProdServer) await new Promise((resolve) => sharedProdServer.server.close(() => resolve()));';

  if (!rContent.includes('setTimeout(resolve, 200)') && rContent.includes(originalShared)) {
    rContent = rContent.replaceAll(originalShared, robustSharedCloseSnippet);
    rChanged = true;
  }

  if (rChanged) {
    fs.writeFileSync(runPrerenderJs, rContent, 'utf-8');
    console.log('[patch-vinext] Successfully patched sharedProdServer shutdown in run-prerender.js');
  } else {
    console.log('[patch-vinext] vinext run-prerender.js already patched or not needed');
  }
}
