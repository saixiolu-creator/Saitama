import * as THREE from 'three';

export const ROAD_WIDTH = 14;

export const LEPAK_SPOTS = [
  { name: 'Gerai Teh Tarik Chow Kit', z: -120, x: ROAD_WIDTH / 2 - 2.2 },
  { name: 'Port Burger Bukit Bintang', z: -320, x: -ROAD_WIDTH / 2 + 2.2 },
  { name: 'Spot View KLCC', z: -540, x: ROAD_WIDTH / 2 - 2.2 }
];

export function buildWorld(scene) {
  // Jalan raya basah reflektif (MeshPhysicalMaterial untuk pantulan cahaya)
  const roadMat = new THREE.MeshPhysicalMaterial({
    color: 0x151922,
    roughness: 0.18,
    metalness: 0.35,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 1200), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.z = -400;
  road.receiveShadow = true;
  scene.add(road);

  // Tanah
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x0f1715, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 1200), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.04, -400);
  scene.add(ground);

  // Garis jalan
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (let z = 60; z > -980; z -= 10) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 4.5), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.02, z);
    scene.add(dash);
  }
  [-ROAD_WIDTH / 2 + 0.35, ROAD_WIDTH / 2 - 0.35].forEach(x => {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1200), whiteMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(x, 0.02, -400);
    scene.add(edge);
  });

  // Guardrail
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.35 });
  [-ROAD_WIDTH / 2 - 0.8, ROAD_WIDTH / 2 + 0.8].forEach(x => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 1200), railMat);
    rail.position.set(x, 0.55, -400);
    scene.add(rail);
  });

  // Tiang lampu & mentol menyala (untuk kesan Bloom)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.45 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  for (let z = 40; z > -900; z -= 36) {
    [-ROAD_WIDTH / 2 - 1.2, ROAD_WIDTH / 2 + 1.2].forEach(x => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 7.2, 8), poleMat);
      pole.position.set(x, 3.6, z);
      scene.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.1), poleMat);
      arm.position.set(x > 0 ? x - 1 : x + 1, 7.05, z);
      scene.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.3), bulbMat);
      bulb.position.set(x > 0 ? x - 1.9 : x + 1.9, 6.95, z);
      scene.add(bulb);
    });
  }

  // Bangunan Kuala Lumpur
  const bColors = [0x1e293b, 0x0f172a, 0x263349, 0x172554];
  for (let z = 20; z > -920; z -= 28) {
    [-1, 1].forEach(side => {
      const h = 16 + Math.random() * 44;
      const w = 10 + Math.random() * 10;
      const d = 12 + Math.random() * 10;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({
          color: bColors[Math.floor(Math.random() * bColors.length)],
          roughness: 0.45,
          metalness: 0.35
        })
      );
      mesh.position.set(side * (ROAD_WIDTH / 2 + 13 + w / 2 + Math.random() * 8), h / 2, z);
      scene.add(mesh);
    });
  }

  // Menara Berkembar KLCC
  const klcc = new THREE.Group();
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.18
  });
  [-12, 12].forEach(x => {
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 6.2, 110, 12), towerMat);
    t1.position.set(x, 55, 0);
    klcc.add(t1);
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.4, 34, 12), towerMat);
    t2.position.set(x, 120, 0);
    klcc.add(t2);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.8, 28, 8), towerMat);
    spire.position.set(x, 148, 0);
    klcc.add(spire);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(20, 2.2, 3), towerMat);
  bridge.position.set(0, 62, 0);
  klcc.add(bridge);
  klcc.position.set(0, 0, -340);
  scene.add(klcc);

  // Zon Lepak
  LEPAK_SPOTS.forEach(s => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.6, 2.1, 32),
      new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(s.x, 0.04, s.z);
    scene.add(ring);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.25, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x059669 })
    );
    canopy.position.set(s.x + (s.x > 0 ? 3.5 : -3.5), 3.1, s.z);
    scene.add(canopy);
  });

  // Hujan 3D
  const rainCount = 1200;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 60;
    rainPos[i * 3 + 1] = Math.random() * 32;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 80;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.16, transparent: true, opacity: 0.65 });
  const rain = new THREE.Points(rainGeo, rainMat);
  scene.add(rain);

  return { roadMat, klcc, rain, rainGeo, rainCount };
}
