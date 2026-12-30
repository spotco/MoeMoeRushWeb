import { SoundAsset } from './SoundManager.js';

const IMAGE_MANIFEST = {
    // Cars
    RESC_CAR1: 'img/car/car1.png',
    RESC_CAR2: 'img/car/car2.png',
    RESC_CAR3: 'img/car/car3.png',
    RESC_CAR4: 'img/car/car4.png',

    // UI
    RESC_COMBOTOAST: 'img/ui/combotoast.png',
    RESC_HEALTHBAR_BACK: 'img/ui/healthbar_back.png',
    RESC_HEALTHBAR_FILL: 'img/ui/healthbar_fill.png',

    // Intro
    RESC_INTRO_0: 'img/intro/intro_0.jpg',
    RESC_INTRO_1: 'img/intro/intro_1.jpg',
    RESC_INTRO_2: 'img/intro/intro_2.jpg',
    RESC_INTRO_3: 'img/intro/intro_3.jpg',

    // Endcard & Main Menu
    RESC_END_CARD: 'img/endcard/endcard.jpg',
    RESC_MAINMENUCARD: 'img/mainmenucard.png',

    // Decorations (exact AS3 typo RESC_BUILING_0..3 preserved)
    RESC_GROUND: 'img/ground.png',
    RESC_GROUND_FILL: 'img/ground_fill.png',
    RESC_SKY: 'img/sky.png',
    RESC_TREE: 'img/tree.png',
    RESC_BUILING_0: 'img/building/building_0.png',
    RESC_BUILING_1: 'img/building/building_1.png',
    RESC_BUILING_2: 'img/building/building_2.png',
    RESC_BUILING_3: 'img/building/building_3.png',
    RESC_LAMPPOST: 'img/building/lamppost.png',

    // Effects & Particles
    RESC_EFFECT_POW: 'img/effects/pow.png',
    RESC_METAL_PARTICLE: 'img/particle/metal_particle.png',
    RESC_STAR: 'img/particle/star.png',
    RESC_POPUP_PERFECT: 'img/effects/perfect.png',
    RESC_POPUP_GREAT: 'img/effects/great.png',
    RESC_POPUP_OK: 'img/effects/ok.png',
    RESC_POPUP_MISS: 'img/effects/miss.png',

    // Girl anim frames
    RESC_GIRL_RUN_0: 'img/girl/run_0.png',
    RESC_GIRL_RUN_1: 'img/girl/run_1.png',
    RESC_GIRL_RUN_2: 'img/girl/run_2.png',
    RESC_GIRL_RUN_3: 'img/girl/run_3.png',
    RESC_GIRL_RUN_4: 'img/girl/run_4.png',
    RESC_GIRL_RUN_5: 'img/girl/run_5.png',
    RESC_GIRL_RUN_6: 'img/girl/run_6.png',
    RESC_GIRL_RUN_7: 'img/girl/run_7.png',
    RESC_GIRL_RUN_8: 'img/girl/run_8.png',
    RESC_GIRL_RUN_9: 'img/girl/run_9.png',
    RESC_GIRL_RUN_10: 'img/girl/run_10.png',
    RESC_GIRL_RUN_11: 'img/girl/run_11.png',
    RESC_GIRL_PUNCH_LEFT_0: 'img/girl/punch_left_0.png',
    RESC_GIRL_PUNCH_RIGHT_0: 'img/girl/punch_right_0.png',
    RESC_GIRL_PUNCH_UP_0: 'img/girl/punch_up_0.png',
    RESC_GIRL_PUNCH_UP_1: 'img/girl/punch_up_1.png',
    RESC_GIRL_HIT_0: 'img/girl/hit.png',

    // Enemies
    RESC_COPTER_0: 'img/enemies/copter_0.png',
    RESC_JET_FIGHTER_0: 'img/enemies/jet_fighter_0.png',
    RESC_NUKE_0: 'img/enemies/nuke_0.png',
    RESC_PARACHUTE_GUY_0: 'img/enemies/parachute_guy_0.png',
};

const PRELOAD_AUDIO_MANIFEST = [
    // Voice
    ['RESC_FIRST_GIRL', 'snd/voice/first_girl.mp3', 'voice'],
    ['RESC_GIRL_END', 'snd/voice/girl_end.mp3', 'end'],
    ['RESC_ITAI', 'snd/voice/itai.mp3', 'voice'],
    ['RESC_ILOVEYOUMOMMY', 'snd/voice/iloveyoumommy.mp3', 'voice'],
    ['RESC_ILOVEYOUMOMMY_TWO', 'snd/voice/iloveyoumommy2.mp3', 'voice'],
    ['RESC_MAYDAY', 'snd/voice/mayday.mp3', 'voice'],
    ['RESC_SERGEANT', 'snd/voice/sergeant.mp3', 'voice'],
    // SFX
    ['RESC_SFX_HIT', 'snd/sfx/hit.mp3', 'sfx'],
    ['RESC_SFX_HIT_OK', 'snd/sfx/hit_ok.mp3', 'sfx'],
    ['RESC_SFX_CROWD', 'snd/sfx/crowd.mp3', 'sfx'],
    ['RESC_SFX_MISS', 'snd/sfx/miss.mp3', 'sfx'],
    ['RESC_SFX_EXPLOSION', 'snd/sfx/explosion.mp3', 'sfx'],
    ['RESC_SFX_WHATTHEHELL', 'snd/sfx/whatthehell.mp3', 'sfx'],
    ['RESC_SFX_HAI', 'snd/sfx/hai.mp3', 'sfx'],
    ['RESC_SFX_END_JINGLE', 'snd/sfx/end_jingle.mp3', 'end'],
];

const BEATMAP_MANIFEST = [
    ['RESC_SONG_DAYSOFDASH_BEATMAP', 'data/days-of-dash.osu'],
    ['RESC_SONG_WEEDCIRCULATION_BEATMAP', 'data/weed-circulation.osu'],
    ['RESC_SONG_IKIMASHOU_BEATMAP', 'data/my-pace-de-ikimashou.osu'],
    ['RESC_SONG_DROP_BEATMAP', 'data/drop.osu'],
];

export class Resource {
    // Cars
    static RESC_CAR1 = null;
    static RESC_CAR2 = null;
    static RESC_CAR3 = null;
    static RESC_CAR4 = null;

    // UI
    static RESC_COMBOTOAST = null;
    static RESC_HEALTHBAR_BACK = null;
    static RESC_HEALTHBAR_FILL = null;

    // Voice
    static RESC_FIRST_GIRL = null;
    static RESC_GIRL_END = null;
    static RESC_ITAI = null;
    static RESC_ILOVEYOUMOMMY = null;
    static RESC_ILOVEYOUMOMMY_TWO = null;
    static RESC_MAYDAY = null;
    static RESC_SERGEANT = null;

    // Intro
    static RESC_INTRO_0 = null;
    static RESC_INTRO_1 = null;
    static RESC_INTRO_2 = null;
    static RESC_INTRO_3 = null;

    // Endcard & Main Menu
    static RESC_END_CARD = null;
    static RESC_MAINMENUCARD = null;

    // Decorations
    static RESC_GROUND = null;
    static RESC_GROUND_FILL = null;
    static RESC_SKY = null;
    static RESC_TREE = null;
    static RESC_BUILING_0 = null;
    static RESC_BUILING_1 = null;
    static RESC_BUILING_2 = null;
    static RESC_BUILING_3 = null;
    static RESC_LAMPPOST = null;

    // Effects & Particles
    static RESC_EFFECT_POW = null;
    static RESC_METAL_PARTICLE = null;
    static RESC_STAR = null;
    static RESC_POPUP_PERFECT = null;
    static RESC_POPUP_GREAT = null;
    static RESC_POPUP_OK = null;
    static RESC_POPUP_MISS = null;

    // Girl anim frames
    static RESC_GIRL_RUN_0 = null;
    static RESC_GIRL_RUN_1 = null;
    static RESC_GIRL_RUN_2 = null;
    static RESC_GIRL_RUN_3 = null;
    static RESC_GIRL_RUN_4 = null;
    static RESC_GIRL_RUN_5 = null;
    static RESC_GIRL_RUN_6 = null;
    static RESC_GIRL_RUN_7 = null;
    static RESC_GIRL_RUN_8 = null;
    static RESC_GIRL_RUN_9 = null;
    static RESC_GIRL_RUN_10 = null;
    static RESC_GIRL_RUN_11 = null;
    static RESC_GIRL_PUNCH_LEFT_0 = null;
    static RESC_GIRL_PUNCH_RIGHT_0 = null;
    static RESC_GIRL_PUNCH_UP_0 = null;
    static RESC_GIRL_PUNCH_UP_1 = null;
    static RESC_GIRL_HIT_0 = null;

    // Enemies
    static RESC_COPTER_0 = null;
    static RESC_JET_FIGHTER_0 = null;
    static RESC_NUKE_0 = null;
    static RESC_PARACHUTE_GUY_0 = null;

    // SFX
    static RESC_SFX_HIT = null;
    static RESC_SFX_HIT_OK = null;
    static RESC_SFX_CROWD = null;
    static RESC_SFX_MISS = null;
    static RESC_SFX_EXPLOSION = null;
    static RESC_SFX_WHATTHEHELL = null;
    static RESC_SFX_HAI = null;
    static RESC_SFX_END_JINGLE = null;

    // Active song selection
    static TAR_SONG_KEY = null;
    static TAR_SONG_SOUND = null;
    static TAR_SONG_BEATMAP = null;

    // Songs (lazy SoundAsset + beatmap text)
    static RESC_SONG_WEEDCIRCULATION = new SoundAsset('snd/song/weed-circulation.mp3', 'music', false);
    static RESC_SONG_WEEDCIRCULATION_BEATMAP = '';

    static RESC_SONG_IKIMASHOU = new SoundAsset('snd/song/my-pace-de-ikimashou.mp3', 'music', false);
    static RESC_SONG_IKIMASHOU_BEATMAP = '';

    static RESC_SONG_DAYSOFDASH = new SoundAsset('snd/song/days-of-dash.mp3', 'music', false);
    static RESC_SONG_DAYSOFDASH_BEATMAP = '';

    static RESC_SONG_DROP = new SoundAsset('snd/song/drop.mp3', 'music', false);
    static RESC_SONG_DROP_BEATMAP = '';

    static SONGS = {
        'days-of-dash': {
            key: 'days-of-dash',
            title: 'Days of Dash',
            artist: 'Konomi Suzuki',
            diff: '(Easy)',
            color: 0xDEC776,
            mp3: 'snd/song/days-of-dash.mp3',
            osu: 'data/days-of-dash.osu',
        },
        'weed-circulation': {
            key: 'weed-circulation',
            title: 'Weed Circulation',
            artist: 'Hanazawa Kana ft. Snoop Dogg',
            diff: '(Normal)',
            color: 0x00FF00,
            mp3: 'snd/song/weed-circulation.mp3',
            osu: 'data/weed-circulation.osu',
        },
        'my-pace-de-ikimashou': {
            key: 'my-pace-de-ikimashou',
            title: 'Ikimashou',
            artist: 'YuriYuri',
            diff: '(Hard)',
            color: 0xFF0000,
            mp3: 'snd/song/my-pace-de-ikimashou.mp3',
            osu: 'data/my-pace-de-ikimashou.osu',
        },
        'drop': {
            key: 'drop',
            title: 'Irony',
            artist: 'Claris',
            diff: '(Insane)',
            color: 0xEF843C,
            mp3: 'snd/song/drop.mp3',
            osu: 'data/drop.osu',
        },
    };

    static selectSong(songKey) {
        Resource.TAR_SONG_KEY = songKey;
        if (songKey === 'days-of-dash') {
            Resource.TAR_SONG_SOUND = Resource.RESC_SONG_DAYSOFDASH;
            Resource.TAR_SONG_BEATMAP = Resource.RESC_SONG_DAYSOFDASH_BEATMAP;
        } else if (songKey === 'weed-circulation') {
            Resource.TAR_SONG_SOUND = Resource.RESC_SONG_WEEDCIRCULATION;
            Resource.TAR_SONG_BEATMAP = Resource.RESC_SONG_WEEDCIRCULATION_BEATMAP;
        } else if (songKey === 'my-pace-de-ikimashou') {
            Resource.TAR_SONG_SOUND = Resource.RESC_SONG_IKIMASHOU;
            Resource.TAR_SONG_BEATMAP = Resource.RESC_SONG_IKIMASHOU_BEATMAP;
        } else if (songKey === 'drop') {
            Resource.TAR_SONG_SOUND = Resource.RESC_SONG_DROP;
            Resource.TAR_SONG_BEATMAP = Resource.RESC_SONG_DROP_BEATMAP;
        }
    }

    static _PRELOAD_AUDIO_ASSETS = [];

    static getSongAssets() {
        return [
            Resource.RESC_SONG_DAYSOFDASH,
            Resource.RESC_SONG_WEEDCIRCULATION,
            Resource.RESC_SONG_IKIMASHOU,
            Resource.RESC_SONG_DROP,
        ];
    }

    static ensureAllSfxDecoded() {
        return Promise.all(
            Resource._PRELOAD_AUDIO_ASSETS.map((asset) =>
                asset && typeof asset.ensureLoaded === 'function'
                    ? asset.ensureLoaded().catch(() => null)
                    : Promise.resolve(null)
            )
        );
    }

    static async loadAll(onProgress = null) {
        const imageEntries = Object.entries(IMAGE_MANIFEST);
        const songAssets = Resource.getSongAssets();
        const total =
            imageEntries.length +
            BEATMAP_MANIFEST.length +
            PRELOAD_AUDIO_MANIFEST.length +
            songAssets.length +
            1;
        let completed = 0;

        const tick = () => {
            completed++;
            if (typeof onProgress === 'function') {
                onProgress(completed / total, completed, total);
            }
        };

        // Load all images
        const imagePromises = imageEntries.map(([key, src]) => {
            return new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                    Resource[key] = img;
                    tick();
                    resolve(img);
                };
                img.onerror = () => {
                    Resource[key] = img;
                    tick();
                    resolve(img);
                };
                img.src = src;
            });
        });

        // Load all 4 beatmap .osu text files
        const beatmapPromises = BEATMAP_MANIFEST.map(([key, url]) => {
            return fetch(url)
                .then((res) => res.text())
                .then((txt) => {
                    Resource[key] = txt;
                    tick();
                })
                .catch(() => {
                    Resource[key] = '';
                    tick();
                });
        });

        // Preload SFX & voice audio buffers
        Resource._PRELOAD_AUDIO_ASSETS = [];
        const audioPromises = PRELOAD_AUDIO_MANIFEST.map(([key, url, group]) => {
            const asset = new SoundAsset(url, group, true);
            Resource[key] = asset;
            Resource._PRELOAD_AUDIO_ASSETS.push(asset);
            return asset.load().then(() => {
                tick();
            });
        });

        // Preload all 4 song MP3s before showing menu so first playthrough has instant audio
        const songPromises = songAssets.map((asset) => {
            return asset.load().then(() => {
                tick();
            });
        });

        // Load 'Game' font with timeout fallback
        const fontPromise = (async () => {
            try {
                if (typeof document !== 'undefined' && document.fonts && typeof document.fonts.load === 'function') {
                    await Promise.race([
                        document.fonts.load('24px Game'),
                        new Promise((resolve) => setTimeout(resolve, 2000)),
                    ]);
                }
            } catch (_) {
                // Ignore font load errors
            }
            tick();
        })();

        await Promise.all([
            ...imagePromises,
            ...beatmapPromises,
            ...audioPromises,
            ...songPromises,
            fontPromise,
        ]);
    }
}
