import * as THREE from 'three';

export function createTraffic(scene) {
  const npcs = [];
  const colors = [0xef4444, 0x3b82f6, 0xf8fafc, 0x64748b, 0x10b981, 0xf59e0b];

  for (let i = 0; i < 8; i++) {
    const car = new THREE.Group();
    const cMat = new THREE.MeshPhysicalMaterial({
      color: colors[i % colors.length],
      metalness: 0.55,
      roughness: 0.22,
      clearcoat: 0.9
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 3.85), cMat);
    base.position.y = 0.64;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.58, 1.9), cMat);
    top.position.set(0, 1.18, 0.15);

    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
    const tL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.06), tailMat);
    tL.position.set(-0.56, 0.72, 1.94);
    const tR = tL.clone();
    tR.position.x = 0.56;

    car.add(base, top, tL, tR);
    const laneX = i % 2 === 0 ? -3.3 : 3.3;
    car.position.set(laneX, 0, -50 - i * 85);
    scene.add(car);

    npcs.push({ mesh: car, speed: 12 + Math.random() * 9 });
  }

  return {
    update(dt, playerZ) {
      npcs.forEach(n => {
        n.mesh.position.z -= n.speed * dt;
        if (n.mesh.position.z < playerZ - 240) n.mesh.position.z = playerZ + 55;
        if (n.mesh.position.z > playerZ + 80) n.mesh.position.z = playerZ - 220;
      });
    }
  };
}
