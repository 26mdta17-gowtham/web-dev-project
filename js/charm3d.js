import * as THREE from "three";

const canvas = document.querySelector("#customizerCharmCanvas");
const preview = document.querySelector("#customizerPreview");

if (canvas && preview) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  } catch (error) {
    console.warn("3D shoe charms are unavailable in this browser.", error);
  }

  if (renderer) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 20);
    camera.position.z = 8;

    scene.add(new THREE.HemisphereLight(0xfff4d5, 0x342817, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffe6ad, 3.2);
    keyLight.position.set(-2, 3, 5);
    scene.add(keyLight);
    const edgeLight = new THREE.DirectionalLight(0xffffff, 2.4);
    edgeLight.position.set(2, -1, 3);
    scene.add(edgeLight);

    const charmAssembly = new THREE.Group();
    scene.add(charmAssembly);

    const gold = new THREE.MeshStandardMaterial({ color: 0xd2aa58, metalness: 0.94, roughness: 0.22 });
    const highlightGold = new THREE.MeshStandardMaterial({ color: 0xf3d88e, metalness: 0.9, roughness: 0.18 });
    const darkGold = new THREE.MeshStandardMaterial({ color: 0x79541e, metalness: 0.88, roughness: 0.28 });
    const enamel = new THREE.MeshStandardMaterial({ color: 0xf2dfae, metalness: 0.46, roughness: 0.24 });
    const ink = new THREE.MeshStandardMaterial({ color: 0x4c3818, metalness: 0.72, roughness: 0.25 });
    const beadMaterial = new THREE.MeshStandardMaterial({ color: 0xc39a4d, metalness: 0.96, roughness: 0.16 });

    function makeStarShape(radius, innerRadius) {
      const shape = new THREE.Shape();
      for (let index = 0; index < 10; index += 1) {
        const angle = -Math.PI / 2 + (index * Math.PI) / 5;
        const radiusAtPoint = index % 2 === 0 ? radius : innerRadius;
        const x = Math.cos(angle) * radiusAtPoint;
        const y = Math.sin(angle) * radiusAtPoint;
        if (index === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      return shape;
    }

    function makePendant(type) {
      const pendant = new THREE.Group();
      if (type === "bead") {
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.019, 32, 24), beadMaterial);
        bead.scale.set(0.88, 1.05, 0.76);
        pendant.add(bead);
        const cap = new THREE.Mesh(new THREE.TorusGeometry(0.0065, 0.002, 10, 20), highlightGold);
        cap.position.y = 0.018;
        pendant.add(cap);
        return pendant;
      }

      const outerGeometry = new THREE.ExtrudeGeometry(makeStarShape(0.027, 0.013), {
        depth: 0.009,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.0025,
        bevelThickness: 0.0025
      });
      outerGeometry.computeBoundingBox();
      outerGeometry.translate(0, 0, -0.006);
      pendant.add(new THREE.Mesh(outerGeometry, gold));

      const insetGeometry = new THREE.ExtrudeGeometry(makeStarShape(0.0105, 0.005), {
        depth: 0.0015,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.0008,
        bevelThickness: 0.0008
      });
      insetGeometry.translate(0, 0, 0.008);
      const inset = new THREE.Mesh(insetGeometry, ink);
      inset.position.z = 0.002;
      pendant.add(inset);
      return pendant;
    }

    function clearAssembly() {
      while (charmAssembly.children.length) {
        const child = charmAssembly.children.pop();
        charmAssembly.remove(child);
        child.traverse((part) => {
          if (part.geometry) part.geometry.dispose();
        });
      }
    }

    function addLink(position, radius, material, scaleY) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.24, 10, 20), material);
      link.position.copy(position);
      link.scale.y = scaleY;
      charmAssembly.add(link);
      return link;
    }

    function buildCharm(type, anchor) {
      clearAssembly();
      charmAssembly.position.set((anchor.x - 0.5) * (preview.clientWidth / preview.clientHeight), 0.5 - anchor.y, 0.3);
      charmAssembly.rotation.set(0, 0, 0);

      const eyeletLoop = addLink(new THREE.Vector3(0, 0, 0.02), 0.008, highlightGold, 1.25);
      eyeletLoop.rotation.z = -0.25;

      const chainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.002, -0.004, 0.015),
        new THREE.Vector3(0.003, -0.01, 0.015),
        new THREE.Vector3(-0.002, -0.017, 0.014),
        new THREE.Vector3(0.002, -0.024, 0.014)
      ]);
      charmAssembly.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 24, 0.0022, 8, false), gold));

      for (let index = 0; index < 3; index += 1) {
        const link = addLink(new THREE.Vector3(index % 2 ? 0.001 : -0.001, -0.006 - index * 0.006, 0.018), 0.0038, index === 1 ? darkGold : highlightGold, 1.5);
        link.rotation.z = index % 2 ? 0.72 : -0.72;
      }

      addLink(new THREE.Vector3(0.002, -0.026, 0.02), 0.0055, highlightGold, 1.2);
      const pendant = makePendant(type);
      pendant.position.set(0.002, -0.05, 0.025);
      pendant.rotation.set(-0.12, 0.18, 0.12);
      charmAssembly.add(pendant);

      renderer.render(scene, camera);
    }

    let currentType = "none";
    let animationFrame = 0;
    let startTime = 0;

    function resize() {
      const width = Math.max(1, preview.clientWidth);
      const height = Math.max(1, preview.clientHeight);
      const aspect = width / height;
      camera.left = -aspect / 2;
      camera.right = aspect / 2;
      camera.top = 0.5;
      camera.bottom = -0.5;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      if (currentType !== "none") renderer.render(scene, camera);
    }

    function animate(time) {
      if (currentType === "none") {
        animationFrame = 0;
        return;
      }
      if (!startTime) startTime = time;
      const elapsed = (time - startTime) / 1000;
      charmAssembly.rotation.z = Math.sin(elapsed * 1.65) * 0.045;
      charmAssembly.rotation.x = Math.sin(elapsed * 1.1) * 0.025;
      renderer.render(scene, camera);
      animationFrame = window.requestAnimationFrame(animate);
    }

    window.addEventListener("customizer:preview", (event) => {
      const { charm, anchor } = event.detail;
      currentType = charm;
      if (charm === "none") {
        canvas.hidden = true;
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        startTime = 0;
        clearAssembly();
        renderer.clear();
        return;
      }

      canvas.hidden = false;
      resize();
      buildCharm(charm, anchor);
      if (!animationFrame) animationFrame = window.requestAnimationFrame(animate);
    });

    if ("ResizeObserver" in window) {
      new ResizeObserver(resize).observe(preview);
    } else {
      window.addEventListener("resize", resize);
    }
    resize();
  }
}
