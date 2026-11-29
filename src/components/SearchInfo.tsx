import { homeInfoHtml } from '../content/search';

export default function SearchInfo() {
  // Trusted, source-controlled copy; the same markup is emitted in index.html.
  return <div dangerouslySetInnerHTML={{ __html: homeInfoHtml() }} />;
}
