// Animated Three.js backdrop for the book's cover face only (#bg-canvas lives
// inside .cover-face): a wireframe icosphere lattice (with a smaller
// counter-rotating shell inside it) wrapped around a small glowing core,
// plus a calm starfield. The lattice tilts toward the cursor in addition to
// its own slow auto-spin, so it reads as interactive rather than a fixed
// background loop. Kept to one focal shape - a scattered field of many
// flat-shaded gems read as cluttered, so this stays deliberately minimal.
(function () {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const container = document.querySelector('.cover-face');
  let width = container.clientWidth;
  let height = container.clientHeight;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
  camera.position.z = 52;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);

  const orb = new THREE.Group();
  orb.position.set(26, 0, -10);
  scene.add(orb);

  const outer = new THREE.Mesh(
    new THREE.IcosahedronGeometry(15, 1),
    new THREE.MeshBasicMaterial({ color: 0x00abf0, wireframe: true, transparent: true, opacity: 0.5 })
  );
  orb.add(outer);

  const inner = new THREE.Mesh(
    new THREE.IcosahedronGeometry(8, 0),
    new THREE.MeshBasicMaterial({ color: 0x7df9ff, wireframe: true, transparent: true, opacity: 0.35 })
  );
  orb.add(inner);

  // Small glowing core at the centre of the lattice - the eye-catching focal
  // point, faked with a bright nucleus plus two oversized back-faced shells
  // using additive blending (cheap stand-in for a real bloom pass).
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(2, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xeafffd })
  );
  orb.add(core);

  const coreGlow = new THREE.Mesh(
    new THREE.SphereGeometry(4, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0x00abf0, transparent: true, opacity: 0.35, side: THREE.BackSide, blending: THREE.AdditiveBlending })
  );
  orb.add(coreGlow);

  const coreGlowOuter = new THREE.Mesh(
    new THREE.SphereGeometry(6.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.15, side: THREE.BackSide, blending: THREE.AdditiveBlending })
  );
  orb.add(coreGlowOuter);

  // Calm starfield: low density and monochrome so it reads as atmosphere,
  // not clutter.
  const particleCount = 130;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 90;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 60 - 20;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({ color: 0x7df9ff, size: 0.35, transparent: true, opacity: 0.4 });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // mouseX/Y: normalised -1..1 cursor position, used both for camera
  // parallax and to tilt the lattice itself toward the cursor.
  let mouseX = 0, mouseY = 0;
  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  const clock = new THREE.Clock();

  function animate() {
    const t = clock.getElapsedTime();

    const autoY = t * 0.18;
    const autoX = Math.sin(t * 0.3) * 0.15;
    outer.rotation.y += (autoY + mouseX * 0.6 - outer.rotation.y) * 0.06;
    outer.rotation.x += (autoX - mouseY * 0.4 - outer.rotation.x) * 0.06;
    inner.rotation.y = -t * 0.25 - mouseX * 0.3;
    inner.rotation.x = -t * 0.1 + mouseY * 0.2;
    orb.position.y = Math.sin(t * 0.5) * 1.5;

    const pulse = 1 + Math.sin(t * 1.6) * 0.06;
    core.scale.setScalar(pulse);
    coreGlow.scale.setScalar(pulse);

    particles.rotation.y = t * 0.015;

    camera.position.x += (mouseX * 10 - camera.position.x) * 0.04;
    camera.position.y += (-mouseY * 10 - camera.position.y) * 0.04;
    camera.lookAt(scene.position);

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();

  function onResize() {
    width = container.clientWidth;
    height = container.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }
  window.addEventListener('resize', onResize);
})();
