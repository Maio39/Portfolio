import * as THREE from 'three';

// Dove mettere la telecamera per vedere "point" alla distanza ahead, nel punto x,y dello schermo (-1..1), girata di yaw e pitch.
export function frameOn(point, { ahead, x, y, pitch }, yaw, camera, out) {
  const tall = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * ahead, wide = tall * camera.aspect;
  out.yaw = yaw; out.pitch = pitch; out.at.set(x * wide, y * tall, -ahead).applyEuler(out.turn.set(pitch, yaw, 0, 'YXZ')).negate().add(point); return out;
}
