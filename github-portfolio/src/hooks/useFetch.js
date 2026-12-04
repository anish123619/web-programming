import { useState, useEffect } from 'react';

// Reusable data-fetching hook: const { data, loading, error } = useFetch(url)
// Pass null as the url to skip fetching.
function useFetch(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!url) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null); // reset before each fetch, so an old error does not stick

    fetch(url, { signal: controller.signal })
      .then(res => {
        if (!res.ok) {
          if (res.status === 404) throw new Error('Not found (404)');
          if (res.status === 403 || res.status === 429) {
            throw new Error('GitHub rate limit reached (' + res.status + '). Please try again later.');
          }
          throw new Error(`${res.status}: ${res.statusText}`);
        }
        return res.json();
      })
      .then(json => {
        setData(json);
        setLoading(false);
      })
      .catch(err => {
        if (err.name === 'AbortError') return; // intentional cancel, ignore
        setError(err.message);
        setLoading(false);
      });

    return () => controller.abort(); // cleanup: cancel the old request
  }, [url]);

  return { data, loading, error };
}

export default useFetch;
