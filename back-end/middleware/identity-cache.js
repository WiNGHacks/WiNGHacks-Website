// Cache identity data only. Session verification and Mongo permissions remain live.
function createIdentityCache({ load, now = Date.now, ttlMs = 30000, maxEntries = 2000 } = {}) {
    const entries = new Map();
    const pending = new Map();
    return async id => {
        const cached = entries.get(id);
        if (cached && cached.expires > now()) return cached.value;
        entries.delete(id);
        if (pending.has(id)) return pending.get(id);
        const lookup = Promise.resolve().then(() => load(id)).then(value => {
            if (entries.size >= maxEntries) entries.delete(entries.keys().next().value);
            entries.set(id, { value, expires: now() + ttlMs });
            return value;
        }).finally(() => pending.delete(id));
        pending.set(id, lookup);
        return lookup;
    };
}
module.exports = { createIdentityCache };
