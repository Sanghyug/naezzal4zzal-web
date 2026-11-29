import type { Plugin } from 'vite';
import { SEARCH_PAGES, homeInfoHtml, jsonLd, renderSearchPage, sitemapXml } from '../src/content/search';

export function searchPages(): Plugin {
  return {
    name: 'public-search-pages',
    transformIndexHtml(html) {
      return html.replace('<div id="root"></div>', `<div id="root">${homeInfoHtml()}<noscript><p>GIF 제작에는 JavaScript가 필요합니다. 서비스 소개와 사용법은 위 링크에서 읽을 수 있습니다.</p></noscript></div>`).replace('</head>', `${jsonLd()}\n</head>`);
    },
    generateBundle() {
      for (const page of SEARCH_PAGES) this.emitFile({ type: 'asset', fileName: page.path.slice(1) + 'index.html', source: renderSearchPage(page) });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml() });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url || '/').split('?')[0];
        const page = SEARCH_PAGES.find(item => item.path === path || item.path.slice(0, -1) === path);
        if (!page) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(renderSearchPage(page));
      });
    },
  };
}
