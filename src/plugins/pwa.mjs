// Makes the built site installable and usable offline.
// On build, every file in dist is listed in sw.js and precached when the
// service worker installs, so the whole site works without a connection after
// the first visit. The cache name is a hash of the files, so each deploy that
// changes anything replaces the old cache.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

async function listFiles(dir) {
	const entries = await readdir(dir, { withFileTypes: true, recursive: true });
	return entries.filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));
}

/** @returns {import('astro').AstroIntegration} */
export default function pwa() {
	let base = '/';
	return {
		name: 'pwa',
		hooks: {
			'astro:config:setup': ({ config, command, injectScript }) => {
				base = config.base.endsWith('/') ? config.base : `${config.base}/`;
				// sw.js only exists in a build; registering it in dev would just 404
				if (command !== 'build') return;
				injectScript(
					'head-inline',
					`if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('${base}sw.js', { scope: '${base}' }));`,
				);
			},
			'astro:build:done': async ({ dir, logger }) => {
				const root = fileURLToPath(dir);
				const files = (await listFiles(root))
					.map((f) => path.relative(root, f).split(path.sep).join('/'))
					.filter((f) => f !== 'sw.js' && !f.endsWith('.xml'))
					.sort();

				const hash = createHash('sha256').update(SW_TEMPLATE);
				for (const f of files) hash.update(f).update(await readFile(path.join(root, f)));
				const version = hash.digest('hex').slice(0, 12);

				// index.html files are cached under their directory URL too, which is how pages are linked
				const urls = files.map((f) => base + f.replace(/(^|\/)index\.html$/, '$1'));

				const sw = SW_TEMPLATE.replace('__VERSION__', version).replace('__BASE__', base).replace('__URLS__', JSON.stringify(urls));
				await writeFile(path.join(root, 'sw.js'), sw);
				logger.info(`sw.js precaches ${urls.length} files (cache ${version})`);
			},
		},
	};
}

const SW_TEMPLATE = `const CACHE = 'site-__VERSION__';
const FONTS = 'fonts-v1';
const PRECACHE = __URLS__;

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
			.then(() => self.clients.claim()),
	);
});

self.addEventListener('fetch', (event) => {
	const req = event.request;
	if (req.method !== 'GET') return;
	const url = new URL(req.url);

	// Google Fonts: serve the cached copy, refresh it in the background
	if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
		event.respondWith(
			caches.open(FONTS).then(async (cache) => {
				const cached = await cache.match(req);
				const fresh = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') cache.put(req, res.clone()); return res; }).catch(() => cached);
				return cached || fresh;
			}),
		);
		return;
	}

	if (url.origin !== location.origin || !url.pathname.startsWith(registration.scope.replace(location.origin, ''))) return;

	// Pages: network first so updates show when online, cache when offline
	if (req.mode === 'navigate') {
		event.respondWith(
			fetch(req)
				.then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
				.catch(async () => (await caches.match(req, { ignoreSearch: true, ignoreVary: true })) || caches.match('__BASE__404.html')),
		);
		return;
	}

	// Everything else (hashed assets, images, search index): cache first
	event.respondWith(caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((cached) => cached || fetch(req)));
});
`;
