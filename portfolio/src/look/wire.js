import * as THREE from 'three';

// Un filo di metallo piegato lungo alcuni punti (manico e bracci della lanterna).
export const wire = (points, radius) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 40, radius, 8);
