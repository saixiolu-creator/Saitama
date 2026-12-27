import * as THREE from 'three';

export class MotoVehicle {
  constructor(scene) {
    this.group = new THREE.Group();
    this.leanGroup = new THREE.Group();
    this.suspGroup = new THREE.Group();
    this.group.add(this.leanGroup);
    this.leanGroup.add(this.suspGroup);

    // Parameter fizik motor yang lebih berat & realistik
    this.x = -2.4;
    this.z = 20;
    this.speed = 0;         // m/s
    this.maxSpeed = 42;     // ~135 km/h
    this.vx = 0;            // halaju sisi (inertia)
    this.lean = 0;          // sudut condong semasa (rad)
    this.pitch = 0;         // squat semasa pecut / dive semasa brek
    this.wheelAngle = 0;
    this.mass = 185;        // kg (motor + penunggang)
    this.blinkTime = 0;

    this._buildMesh();
    scene.add(this.group);
    this._initAudio();
  }

  _buildMesh() {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      metalness: 0.72,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.35 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });

    // Tayar
    const wheelGeo = new THREE.TorusGeometry(0.32, 0.095, 12, 24);
    this.frontWheel = new THREE.Mesh(wheelGeo, darkMat);
    this.frontWheel.rotation.y = Math.PI / 2;
    this.frontWheel.position.set(0, 0.35, -0.82);

    this.rearWheel = this.frontWheel.clone();
    this.rearWheel.position.z = 0.74;
    this.suspGroup.add(this.frontWheel, this.rearWheel);

    // Rim & ekzos
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.78, 12), chromeMat);
    exhaust.rotation.x = Math.PI / 2 - 0.18;
    exhaust.position.set(0.24, 0.48, 0.45);
    this.suspGroup.add(exhaust);

    // Badan kapcai
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 1.38), bodyMat);
    chassis.position.set(0, 0.72, 0);
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.38), bodyMat);
    fairing.position.set(0, 0.98, -0.6);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.84), darkMat);
    seat.position.set(0, 0.95, 0.22);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.82, 8), darkMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 1.18, -0.46);
    this.suspGroup.add(chassis, fairing, seat, handle);

    // Lampu ekor & brek (menyala kuat untuk Bloom)
    this.tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.06), this.tailLightMat);
    tailLight.position.set(0, 0.93, 0.71);
    this.suspGroup.add(tailLight);

    // Signal kiri / kanan
    this.sigLMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    this.sigRMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    const sigL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.06), this.sigLMat);
    sigL.position.set(-0.22, 0.93, 0.71);
    const sigR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.06), this.sigRMat);
    sigR.position.set(0.22, 0.93, 0.71);
    this.suspGroup.add(sigL, sigR);

    // Lampu hadapan
    this.headLight = new THREE.SpotLight(0xfffbeb, 14, 85, Math.PI / 4.5, 0.5, 1.2);
    this.headLight.position.set(0, 1.02, -0.78);
    this.headLight.target.position.set(0, 0.2, -22);
    this.suspGroup.add(this.headLight, this.headLight.target);

    // Penunggang
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const helmetMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, metalness: 0.35, roughness: 0.15, clearcoat: 1.0 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.6, 12), jacketMat);
    torso.position.set(0, 1.33, 0.12);
    torso.rotation.x = 0.24;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 16), helmetMat);
    helmet.position.set(0, 1.74, 0.0);
    this.suspGroup.add(torso, helmet);
  }

  _initAudio() {
    this.audioCtx = null;
    this.audioEnabled = false;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.rainGain = null;
  }

  ensureAudio() {
    if (this.audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.audioCtx = new AC();

    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 280;

    this.engineGain = this.audioCtx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc = this.audioCtx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 54;

    this.engineSub = this.audioCtx.createOscillator();
    this.engineSub.type = 'triangle';
    this.engineSub.frequency.value = 27;

    this.engineOsc.connect(filter);
    this.engineSub.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.audioCtx.destination);
    this.engineOsc.start();
    this.engineSub.start();

    const bufSize = this.audioCtx.sampleRate * 2;
    const buf = this.audioCtx.createBuffer(1, bufSize, this.audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const rainSrc = this.audioCtx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;

    const rainFilter = this.audioCtx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1050;
    rainFilter.Q.value = 0.45;

    this.rainGain = this.audioCtx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.audioCtx.destination);
    rainSrc.start();
  }

  toggleAudio() {
    this.ensureAudio();
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
    this.audioEnabled = !this.audioEnabled;
    return this.audioEnabled;
  }

  update(dt, state, roadWidth) {
    // Fizik pecutan & brek dengan inersia berat
    let accel = 0;
    if (state.keys.gas || state.auto) {
      const targetSpeed = state.auto ? 22 : this.maxSpeed;
      const powerFactor = Math.max(0.25, 1 - (this.speed / (this.maxSpeed * 1.15)));
      accel = ((targetSpeed - this.speed) > 0 ? 11.5 * powerFactor : -2.5);
    } else if (state.keys.brake) {
      accel = -19.5;
    } else {
      // Seretan angin + brek enjin
      accel = -(0.55 + this.speed * 0.045);
    }

    this.speed = Math.max(0, Math.min(this.maxSpeed, this.speed + accel * dt));

    // Steering berinertia (berat semasa laju)
    let steerInput = 0;
    if (state.keys.left) steerInput -= 1;
    if (state.keys.right) steerInput += 1;

    const speedFactor = Math.min(1, this.speed / 8);
    const maxLatSpeed = 7.2 * speedFactor;
    const targetVx = steerInput * maxLatSpeed;
    const grip = state.rain ? 4.2 : 7.5; // Jalan basah lebih sedikit licin
    this.vx += (targetVx - this.vx) * Math.min(1, grip * dt);

    this.x += this.vx * dt;
    this.x = Math.max(-roadWidth / 2 + 1.25, Math.min(roadWidth / 2 - 1.25, this.x));
    this.z -= this.speed * dt;

    // Sudut lean (condong) & suspensi pitch (squat/dive)
    const targetLean = -THREE.MathUtils.clamp(this.vx * 0.055, -0.42, 0.42);
    this.lean += (targetLean - this.lean) * Math.min(1, 6.5 * dt);

    const targetPitch = THREE.MathUtils.clamp(accel * 0.0085, -0.09, 0.075);
    this.pitch += (targetPitch - this.pitch) * Math.min(1, 7.0 * dt);

    // Getaran halus jalan raya
    const roadBump = this.speed > 2 ? Math.sin(this.z * 0.45) * 0.008 * speedFactor : 0;

    this.group.position.set(this.x, 0, this.z);
    this.leanGroup.rotation.z = this.lean;
    this.suspGroup.rotation.x = this.pitch;
    this.suspGroup.position.y = roadBump;

    this.frontWheel.rotation.x -= this.speed * dt * 2.2;
    this.rearWheel.rotation.x -= this.speed * dt * 2.2;

    // Lampu
    this.headLight.visible = state.lights;
    this.tailLightMat.color.setHex(state.keys.brake ? 0xff4444 : (state.lights ? 0xdc2626 : 0x450a0a));

    this.blinkTime += dt;
    const blinkOn = Math.floor(this.blinkTime * 2.5) % 2 === 0;
    this.sigLMat.color.setHex(blinkOn && (state.hazard || state.keys.left) ? 0xfacc15 : 0x334155);
    this.sigRMat.color.setHex(blinkOn && (state.hazard || state.keys.right) ? 0xfacc15 : 0x334155);

    // Kemaskini audio
    if (this.audioCtx && this.engineGain && this.rainGain) {
      const now = this.audioCtx.currentTime;
      const ratio = this.speed / this.maxSpeed;
      if (!this.audioEnabled) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
        this.rainGain.gain.setTargetAtTime(0, now, 0.08);
      } else {
        const freq = 52 + ratio * 155 + (state.keys.gas ? 14 : 0);
        this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
        this.engineSub.frequency.setTargetAtTime(freq * 0.5, now, 0.06);
        this.engineGain.gain.setTargetAtTime(0.03 + ratio * 0.09, now, 0.08);
        this.rainGain.gain.setTargetAtTime(state.rain ? 0.095 : 0.0, now, 0.15);
      }
    }
  }
}
