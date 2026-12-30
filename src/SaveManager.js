const STORAGE_KEY = 'moemoerush_save_v1';
const RANK_PRIORITY = ['Failed', 'F', 'C', 'B', 'A', 'A+'];

function rankIndex(rank) {
    const idx = RANK_PRIORITY.indexOf(rank);
    return idx === -1 ? 0 : idx;
}

export class SaveManager {
    static loadAll() {
        try {
            if (typeof localStorage === 'undefined') return {};
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (_) {
            return {};
        }
    }

    static _saveAll(data) {
        try {
            if (typeof localStorage === 'undefined') return;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (_) {
            // Ignore quota / privacy mode errors
        }
    }

    static getRecord(songKey) {
        if (!songKey) return null;
        const all = SaveManager.loadAll();
        return all[songKey] || null;
    }

    static recordResult(songKey, { score = 0, maxCombo = 0, rank = 'Failed', didFail = false } = {}) {
        if (!songKey) return null;
        const all = SaveManager.loadAll();
        const prev = all[songKey] || {
            bestScore: 0,
            maxCombo: 0,
            bestRank: 'Failed',
            plays: 0,
        };

        const effectiveRank = didFail ? 'Failed' : rank;
        const nextRank =
            rankIndex(effectiveRank) > rankIndex(prev.bestRank)
                ? effectiveRank
                : prev.bestRank;

        const updated = {
            bestScore: Math.max(prev.bestScore || 0, Math.floor(score || 0)),
            maxCombo: Math.max(prev.maxCombo || 0, Math.floor(maxCombo || 0)),
            bestRank: nextRank,
            plays: (prev.plays || 0) + 1,
        };

        all[songKey] = updated;
        SaveManager._saveAll(all);
        return updated;
    }

    static clearAll() {
        try {
            if (typeof localStorage === 'undefined') return;
            localStorage.removeItem(STORAGE_KEY);
        } catch (_) {
            // Ignore storage errors
        }
    }
}
