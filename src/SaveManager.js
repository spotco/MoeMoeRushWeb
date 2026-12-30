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

        const plays = (prev.plays || 0) + 1;
        let updated;

        if (didFail) {
            updated = {
                bestScore: prev.bestScore || 0,
                maxCombo: prev.maxCombo || 0,
                bestRank: prev.bestRank || 'Failed',
                plays,
            };
        } else {
            const nextRank =
                rankIndex(rank) > rankIndex(prev.bestRank)
                    ? rank
                    : prev.bestRank;

            updated = {
                bestScore: Math.max(prev.bestScore || 0, Math.floor(score || 0)),
                maxCombo: Math.max(prev.maxCombo || 0, Math.floor(maxCombo || 0)),
                bestRank: nextRank,
                plays,
            };
        }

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
