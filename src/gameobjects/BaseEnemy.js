import { S3DObj } from '../S3DObj.js';
import { Util, Vector3D } from '../Util.js';
import { Resource } from '../Resource.js';
import { FadeoutUIParticle } from '../uiparticle/FadeoutUIParticle.js';
import { S3DGameEngine } from '../S3DGameEngine.js';

export class BaseEnemy extends S3DObj {
    static SIDE_LEFT = 'side_left';
    static SIDE_RIGHT = 'side_right';
    static SIDE_TOP = 'side_top';

    static POS_LEFT_HIT = new Vector3D(-2, 7, 0);
    static POS_RIGHT_HIT = new Vector3D(2, 7, 0);
    static POS_TOP_HIT = new Vector3D(0, 9, 0);

    static TYPE_EXAMPLE_FOR_TEST_PURPOSES = 'TYPE_EXAMPLE_FOR_TEST_PURPOSES';
    static TYPE_HELICOPTER = 'TYPE_HELICOPTER';
    static TYPE_JET_FIGHTER = 'TYPE_JET_FIGHTER';
    static TYPE_NUKE = 'TYPE_NUKE';

    constructor(context, type) {
        super(context, Resource.RESC_COPTER_0);
        this._type = type;
        this._spawn_time = 0;
        this._end_time = 0;
        this._parametric_start = 0;
        this._parametric_end = 0;
        this._pos_start = null;
        this._pos_end = null;
        this._enemy = null;
        this._side = null;
        this._should_remove = false;
    }

    flip() {
        this.update_vertex(0, S3DObj.I_ELE_U, 1);
        this.update_vertex(1, S3DObj.I_ELE_U, 1);
        this.update_vertex(2, S3DObj.I_ELE_U, 0);
        this.update_vertex(3, S3DObj.I_ELE_U, 0);
        this.upload_vertex_uv_buffers();
    }

    init(cur_time, end_time, side) {
        this._scale = Util.rand_range(5, 6);
        this.set_anchor_point(0.5, 0.5);

        if (side === BaseEnemy.SIDE_LEFT) {
            this._pos_start = new Vector3D(Util.rand_range(-130, -80), Util.rand_range(40, 80), -120);
            this._pos_end = BaseEnemy.POS_LEFT_HIT.clone();
            this.set_texture(Resource.RESC_COPTER_0);
        } else if (side === BaseEnemy.SIDE_RIGHT) {
            this._pos_start = new Vector3D(Util.rand_range(80, 130), Util.rand_range(40, 80), -120);
            this._pos_end = BaseEnemy.POS_RIGHT_HIT.clone();
            this.set_texture(Resource.RESC_JET_FIGHTER_0);
        } else if (side === BaseEnemy.SIDE_TOP) {
            this._pos_start = new Vector3D(Util.rand_range(-80, 80), Util.rand_range(50, 80), -120);
            this._pos_end = BaseEnemy.POS_TOP_HIT.clone();
            this.set_texture(Resource.RESC_NUKE_0);
        }

        this._side = side;
        this.set_position(this._pos_start.x, this._pos_start.y, this._pos_start.z);
        if (this._pos_start.x < 0) {
            this.flip();
        }

        this._spawn_time = cur_time;
        this._end_time = end_time;

        return this;
    }

    update(game) {
        const denom = this._end_time - this._spawn_time;
        const time_pct = denom !== 0 ? (game._last_time - this._spawn_time) / denom : 1.02;

        if (time_pct >= 1.02 && !this._should_remove) {
            this._should_remove = true;
            game._song.markEnemyMiss(this._enemy);
            game._player.push_tmp_anim(game._player.ANIM_HIT, 30);
            game._song.damageHealth();
            Resource.RESC_SFX_EXPLOSION.play();
            Resource.RESC_ITAI.play(0, 0, 0.4);
            S3DGameEngine.CT_MISS++;

            const neu = new FadeoutUIParticle(
                game._player.x,
                game._player.y - 126,
                20,
                Resource.RESC_EFFECT_POW
            );
            game._ui_particles.push(neu);
        }

        this._x = time_pct * (this._pos_end.x - this._pos_start.x) + this._pos_start.x;
        this._y = time_pct * (this._pos_end.y - this._pos_start.y) + this._pos_start.y;
        this._z = time_pct * (this._pos_end.z - this._pos_start.z) + this._pos_start.z;
    }

    force_remove() {
        this._should_remove = true;
    }

    should_remove() {
        return this._should_remove;
    }

    do_remove() {
        super.dispose();
    }
}
