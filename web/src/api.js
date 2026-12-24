export async function api(path, body) {
  let res, data;
  try {
    res = await fetch(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    data = await res.json();
  } catch { throw Object.assign(new Error('We could not reach the gym system. Please try again.'), { offline: true }); }
  if (!res.ok || !data.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { status: res.status, offline: res.status >= 500 });
  return data;
}
