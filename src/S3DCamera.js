import { Vector3D } from './Util.js';
import { Matrix3D, PerspectiveMatrix3D } from './Matrix3D.js';

export class S3DCamera {
    static CAM_FACING = new Vector3D(0, 0, -1);
    static CAM_UP = new Vector3D(0, -1, 0);

    constructor(aspect_ratio) {
        this._projection = new PerspectiveMatrix3D();
        this._world = new Matrix3D();
        this._view = new Matrix3D();

        this._x = 0;
        this._y = 0;
        this._z = 0;

        this._look_at_target = new Vector3D(0, 0, 0);

        this._projection.perspectiveFieldOfViewRH(45, aspect_ratio, 0.1, 10000);
    }

    set_position(x, y, z) {
        this._x = x;
        this._y = y;
        this._z = z;
    }

    look_at(l_x, l_y, l_z) {
        this._look_at_target.x = l_x;
        this._look_at_target.y = l_y;
        this._look_at_target.z = l_z;
    }

    get_view_matrix() {
        this._view.identity();
        this._view.appendTranslation(this._x, this._y, this._z);
        this._view.pointAt(this._look_at_target, S3DCamera.CAM_FACING, S3DCamera.CAM_UP);
        return this._view;
    }

    update() {}
}
