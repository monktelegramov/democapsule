import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
type Point = [number, number, number];
export function studio(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.93;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 1, 0.05, 60);
  const pm = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pm.fromScene(room, 0.03);
  room.dispose();
  pm.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 1.05;
  const orbit = new OrbitControls(camera, canvas);
  orbit.target.set(0, 0.64, 0);
  orbit.minPolarAngle = 0.4;
  orbit.maxPolarAngle = Math.PI * 0.49;
  orbit.enableZoom = false;
  orbit.enablePan = false;
  const body = new T.MeshPhysicalMaterial({
    color: "#ff5713",
    metalness: 0.48,
    roughness: 0.24,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    side: T.DoubleSide,
  });
  const metal = (color: string, metalness = 0.6, roughness = 0.32) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: T.DoubleSide,
    });
  const glass = metal("#101724", 0.74, 0.14),
    black = metal("#16171b"),
    tyre = metal("#151519", 0.05, 0.74),
    chrome = metal("#bfc3cc", 0.92, 0.17),
    rim = metal("#bfc3cc", 0.85, 0.22),
    red = metal("#d21d11", 0.4);
  const led = new T.MeshBasicMaterial({ color: 0xffffff }),
    tail = new T.MeshBasicMaterial({ color: 0xff1520 });
  function mesh(
    g: T.BufferGeometry,
    m: T.Material,
    pos: Point = [0, 0, 0],
    parent: T.Object3D = scene,
  ) {
    const obj = new T.Mesh(g, m);
    obj.position.set(...pos);
    parent.add(obj);
    return obj;
  }
  function box(
    p: Point,
    size: Point,
    m: T.Material,
    r = 0.015,
    parent: T.Object3D = scene,
  ) {
    return mesh(new RoundedBoxGeometry(...size, 2, r), m, p, parent);
  }
  function stripe(p: Point[], m: T.Material, r = 0.009) {
    return mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(p.map((v) => new T.Vector3(...v))),
        32,
        r,
        6,
        false,
      ),
      m,
    );
  }
  function skin(rows: Point[][], m: T.Material) {
    const g = new T.BufferGeometry(),
      indices: number[] = [];
    const count = rows[0].length;
    for (let i = 1; i < rows.length; i++)
      for (let j = 1; j < count; j++) {
        const a = i * count + j;
        indices.push(a - count - 1, a - 1, a, a, a - count, a - count - 1);
      }
    g.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return mesh(g, m);
  }
  // Longitudinal stations: axle direction, centre height, fender height, half beam.
  const stations = [
    [-2.35, 0.49, 0.46, 0.74],
    [-2.24, 0.59, 0.63, 0.94],
    [-1.95, 0.678, 0.78, 1.01],
    [-1.48, 0.73, 0.921, 1.054],
    [-1.1, 0.78, 0.88, 1.01],
    [-0.78, 0.798, 0.797, 0.96],
    [0, 0.77, 0.79, 0.96],
    [0.67, 0.82, 0.862, 1.012],
    [1.39, 0.864, 0.98, 1.09],
    [2, 0.846, 0.875, 1.025],
    [2.28, 0.86, 0.848, 0.965],
  ];
  const profile = new T.CatmullRomCurve3(
    stations.map((a) => new T.Vector3(a[0], a[1], a[2])),
  );
  function wheelArch(x: number) {
    const d = Math.min(Math.abs(x + 1.452), Math.abs(x - 1.42));
    return d < 0.465 ? 0.408 + Math.sqrt(0.465 ** 2 - d * d) : 0.19;
  }
  for (const s of [-1, 1]) {
    const rows: Point[][] = [];
    for (let i = 0; i <= 300; i++) {
      const f = i / 30,
        k = Math.min(9, Math.floor(f)),
        v = profile.getPoint(f / 10);
      const x = v.x,
        h = v.y,
        y = v.z,
        w = s * T.MathUtils.lerp(stations[k][3], stations[k + 1][3], f - k);
      const low = wheelArch(x),
        mid = Math.max(y - 0.125, low + 0.02);
      rows.push([
        [x, h, 0],
        [x, h, w * 0.38],
        [x, h - 0.018, w * 0.58],
        [x, y - 0.024, w * 0.774],
        [x, y, w * 0.9],
        [x, y - 0.013, w * 0.966],
        [x, Math.max(y - 0.054, low + 0.015), w],
        [x, mid, w * 1.005],
        [x, low + (mid - low) * 0.22, w * 0.983],
        [x, low, w * 0.99],
        [x, low, w * 0.85],
      ]);
    }
    skin(rows, body);
    const canopy = [
      [-1.04, 0.775, 0.82, 0.76, 0.82],
      [-0.82, 0.862, 0.805, 0.78, 0.85],
      [-0.285, 1.251, 0.644, 0.795, 0.876],
      [-0.135, 1.296, 0.63, 0.81, 0.88],
      [0.46, 1.303, 0.62, 0.854, 0.872],
      [0.72, 1.246, 0.635, 0.88, 0.84],
      [1.32, 0.93, 0.715, 0.895, 0.77],
      [1.58, 0.85, 0.77, 0.85, 0.8],
    ];
    const roof: Point[][] = canopy.map(([x, h, w, y, b]) => [
      [x, h, 0],
      [x, h - 0.01, s * w * 0.62],
      [x, h - 0.042, s * w],
      [x, y, s * b],
    ]);
    skin(roof, glass);
    skin(
      roof
        .slice(2, 6)
        .map((row) =>
          row.slice(0, 3).map(([x, y, z]): Point => [x, y + 0.01, z]),
        ),
      body,
    );
    stripe(
      roof.map((row) => row[2]),
      body,
      0.029,
    );
    stripe(
      roof.map((row) => row[3]),
      black,
      0.022,
    );
    skin(
      [
        [
          [0.45, 1.255, 0.632 * s],
          [0.855, 0.87, 0.875 * s],
          [1.84, 0.83, 0.914 * s],
        ],
        [
          [0.72, 1.227, 0.63 * s],
          [1.33, 0.96, 0.78 * s],
          [1.84, 0.84, 0.899 * s],
        ],
      ],
      body,
    );
    stripe(
      [
        [0.37, 1.254, 0.634 * s],
        [0.51, 1.09, 0.75 * s],
        [0.665, 0.853, 0.882 * s],
      ],
      black,
      0.024,
    );
    stripe(
      [
        [-0.8, 0.775, 0.898 * s],
        [-0.914, 0.63, 0.979 * s],
        [-0.852, 0.294, 0.973 * s],
        [0.24, 0.26, 0.973 * s],
        [0.608, 0.739, 1.001 * s],
        [0.607, 0.825, 0.943 * s],
      ],
      black,
      0.006,
    );
    stripe(
      [
        [-0.88, 0.159, 0.966 * s],
        [0.08, 0.157, 0.992 * s],
        [0.95, 0.19, 1.036 * s],
      ],
      black,
      0.043,
    );
    skin(
      [
        [
          [0.18, 0.27, 0.986 * s],
          [0.66, 0.657, 1.026 * s],
          [0.94, 0.76, 1.044 * s],
        ],
        [
          [0.23, 0.245, 0.986 * s],
          [0.741, 0.31, 1.024 * s],
          [0.881, 0.53, 1.051 * s],
        ],
      ],
      black,
    );
    stripe(
      [
        [0.14, 0.239, 0.99 * s],
        [0.73, 0.332, 1.026 * s],
        [0.941, 0.737, 1.052 * s],
      ],
      body,
      0.026,
    );
    box([0.268, 0.712, 0.989 * s], [0.163, 0.03, 0.021], black);
    stripe(
      [
        [-0.603, 0.81, 0.86 * s],
        [-0.567, 0.887, 1.046 * s],
      ],
      black,
      0.024,
    );
    box([-0.54, 0.923, 1.079 * s], [0.215, 0.103, 0.155], body, 0.05);
    box([-0.437, 0.918, 1.082 * s], [0.02, 0.079, 0.123], glass);
    stripe(
      [
        [-2.296, 0.538, 0.525 * s],
        [-1.864, 0.684, 0.621 * s],
        [-1.026, 0.766, 0.772 * s],
      ],
      black,
      0.004,
    );
    const head: Point[] = [
      [-2.314, 0.554, 0.508 * s],
      [-2.243, 0.617, 0.764 * s],
      [-2.043, 0.731, 0.904 * s],
    ];
    stripe(head, glass, 0.058);
    stripe(
      head.map(([x, y, z]) => [x - 0.044, y + 0.038, z]),
      led,
      0.014,
    );
    stripe(
      head.map(([x, y, z]) => [x - 0.057, y + 0.01, z]),
      led,
      0.008,
    );
    for (const x of [-1.452, 1.42]) {
      const y = 0.421,
        z = s * 1.005;
      function disc(
        radius: number,
        depth: number,
        offset: number,
        m: T.Material,
      ) {
        const o = mesh(new T.CylinderGeometry(radius, radius, depth, 64), m, [
          x,
          y,
          z + s * offset,
        ]);
        o.rotation.x = Math.PI / 2;
      }
      disc(0.401, 0.244, -0.073, tyre);
      mesh(new T.TorusGeometry(0.35, 0.07, 18, 80), tyre, [x, y, z]);
      disc(0.326, 0.047, 0.049, black);
      disc(0.258, 0.02, 0.078, chrome);
      box([x + 0.175, y, z + s * 0.087], [0.098, 0.246, 0.046], red);
      mesh(new T.TorusGeometry(0.311, 0.014, 8, 64), rim, [
        x,
        y,
        z + s * 0.099,
      ]);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const spoke = box(
          [x + Math.cos(a) * 0.172, y + Math.sin(a) * 0.172, z + s * 0.107],
          [0.281, 0.029, 0.033],
          rim,
          0.01,
        );
        spoke.rotation.z = a + 0.13;
        const lug = a * 2;
        if (i < 5)
          mesh(new T.SphereGeometry(0.012, 8, 8), chrome, [
            x + 0.052 * Math.cos(lug),
            y + 0.052 * Math.sin(lug),
            z + s * 0.139,
          ]);
      }
      disc(0.079, 0.041, 0.115, black);
      disc(0.031, 0.01, 0.14, chrome);
    }
  }
  box([-2.241, 0.33, 0], [0.218, 0.352, 1.795], body, 0.082);
  box([-2.349, 0.303, 0], [0.04, 0.238, 0.942], black, 0.018);
  box([-2.239, 0.156, 0], [0.295, 0.055, 1.894], black);
  box([2.191, 0.5, 0], [0.176, 0.69, 1.929], body, 0.065);
  box([2.284, 0.651, 0], [0.039, 0.245, 1.87], black);
  box([2.309, 0.714, 0], [0.02, 0.031, 1.794], tail);
  box([2.272, 0.252, 0], [0.11, 0.204, 1.895], black);
  for (const s of [-1, 1]) {
    box([-2.34, 0.329, s * 0.699], [0.042, 0.239, 0.286], black);
    for (let i = 0; i < 4; i++)
      box([-2.364, 0.247 + 0.051 * i, s * 0.699], [0.017, 0.009, 0.256], glass);
    for (let i = 0; i < 5; i++)
      box([2.31, 0.239, s * (0.045 + 0.134 * i)], [0.14, 0.173, 0.018], tyre);
    const pipe = mesh(new T.TorusGeometry(0.063, 0.015, 8, 36), chrome, [
      2.335,
      0.277,
      s * 0.77,
    ]);
    pipe.rotation.y = Math.PI / 2;
  }
  for (let i = 0; i < 20; i++)
    box([-2.372, 0.31, -0.43 + i * 0.045], [0.01, 0.176, 0.007], glass);
  const wing = new T.Group();
  scene.add(wing);
  box([2.028, 1.046, 0], [0.234, 0.053, 2.1], black, 0.02, wing);
  for (const s of [-1, 1])
    box([1.98, 0.93, s * 0.568], [0.09, 0.208, 0.037], black, 0.008, wing);
  const map = document.createElement("canvas");
  map.width = map.height = 256;
  const ctx = map.getContext("2d")!,
    grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
  grad.addColorStop(0, "#000d");
  grad.addColorStop(0.64, "#0009");
  grad.addColorStop(1, "#0000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new T.CanvasTexture(map);
  const shadow = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  mesh(new T.PlaneGeometry(6.65, 3.28), shadow).rotation.x = -Math.PI / 2;
  for (const x of [-1.452, 1.42])
    for (const z of [-1, 1])
      mesh(new T.PlaneGeometry(1.3, 0.77), shadow, [x, 0.004, z]).rotation.x =
        -Math.PI / 2;
  const light = new T.DirectionalLight("#fff5e3", 2.2);
  light.position.set(-4, 7, 3);
  scene.add(light);
  function draw() {
    renderer.render(scene, camera);
    canvas.dataset.triangles = String(renderer.info.render.triangles);
    canvas.dataset.calls = String(renderer.info.render.calls);
  }
  function reset() {
    camera.position.set(-4.83, 2.23, 6.53);
    orbit.update();
    draw();
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = Math.max(
      22,
      (2 * Math.atan(0.385 / camera.aspect) * 180) / Math.PI,
    );
    camera.updateProjectionMatrix();
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  orbit.addEventListener("change", draw);
  reset();
  resize();
  return {
    reset,
    update(color: string, dark: boolean, track: boolean) {
      body.color.set(color);
      rim.color.set(dark ? "#393a40" : "#c3c5ca");
      wing.visible = track;
      draw();
    },
    dispose() {
      observer.disconnect();
      orbit.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      texture.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
