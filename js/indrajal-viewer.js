(() => {
  const viewer = document.querySelector('[data-airframe-viewer]');
  const meshes = window.indrajalMeshes;
  if (!viewer || !meshes) return;

  const canvas = viewer.querySelector('canvas');
  const panel = viewer.querySelector('.airframe-panel');
  const tourContent = viewer.querySelector('.airframe-tour-content');
  const mission = viewer.querySelector('.airframe-mission');
  const missionAnchor = viewer.querySelector('.airframe-mission-anchor');
  const controls = viewer.querySelector('.airframe-controls');
  const help = viewer.querySelector('.airframe-help');
  const marker = viewer.querySelector('.airframe-view-name');
  const tourButton = viewer.querySelector('[data-mode="tour"]');
  const orbitButton = viewer.querySelector('[data-mode="orbit"]');
  const resetButton = viewer.querySelector('[data-reset-view]');
  const zoomButtons = [...viewer.querySelectorAll('[data-zoom]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const tourViews = [
    { title: 'Airframe overview', camera: [-0.48, 0.32, 1] },
    { title: 'Propeller stations', camera: [-0.11, 0.04, 1.1] },
    { title: 'Fuselage and payload bay', camera: [-1.24, 0.16, 1.08] },
    { title: 'Undercarriage', camera: [0.46, -0.5, 1.12] },
    { title: 'Tail assembly', camera: [-2.52, 0.55, 1.02] },
  ];
  const home = tourViews[0].camera;
  let pose = [...home];
  let target = [...home];
  let mode = 'tour';
  let activeStep = -1;
  let frame = 0;
  let drag = null;

  const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) return;

  const vertexSource = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    uniform vec3 uRight;
    uniform vec3 uUp;
    uniform mediump vec3 uCamera;
    uniform vec2 uScale;
    varying mediump vec3 vNormal;
    void main() {
      vec3 p = aPosition - vec3(0.0, -0.1, 3.25);
      float depth = dot(p, uCamera);
      float perspective = 1.0 - 0.018 * depth;
      gl_Position = vec4(dot(p, uRight) * uScale.x, dot(p, uUp) * uScale.y,
                        -0.042 * depth, perspective);
      vNormal = aNormal;
    }`;
  const fragmentSource = `
    precision mediump float;
    uniform vec3 uColor;
    uniform vec3 uCamera;
    varying mediump vec3 vNormal;
    void main() {
      vec3 normal = normalize(vNormal);
      vec3 light = normalize(vec3(-0.55, 0.85, -0.6));
      float diffuse = max(dot(normal, light), 0.0);
      float fill = max(dot(normal, normalize(vec3(0.65, 0.25, 1.0))), 0.0);
      float specular = pow(max(dot(normal, normalize(light + uCamera)), 0.0), 28.0);
      gl_FragColor = vec4(uColor * (0.49 + 0.52 * diffuse + 0.14 * fill)
                    + vec3(0.14 * specular), 1.0);
    }`;

  function shader(type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
    return result;
  }

  function buildProgram() {
    const result = gl.createProgram();
    const vertex = shader(gl.VERTEX_SHADER, vertexSource);
    const fragment = shader(gl.FRAGMENT_SHADER, fragmentSource);
    gl.attachShader(result, vertex);
    gl.attachShader(result, fragment);
    gl.linkProgram(result);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(result));
    return result;
  }

  function vertexNormals(positions, indices) {
    const normals = new Float32Array(positions.length);
    for (let i = 0; i < indices.length; i += 3) {
      const a = 3 * indices[i];
      const b = 3 * indices[i + 1];
      const c = 3 * indices[i + 2];
      const x1 = positions[b] - positions[a];
      const y1 = positions[b + 1] - positions[a + 1];
      const z1 = positions[b + 2] - positions[a + 2];
      const x2 = positions[c] - positions[a];
      const y2 = positions[c + 1] - positions[a + 1];
      const z2 = positions[c + 2] - positions[a + 2];
      for (const index of [a, b, c]) {
        normals[index] += y1 * z2 - z1 * y2;
        normals[index + 1] += z1 * x2 - x1 * z2;
        normals[index + 2] += x1 * y2 - y1 * x2;
      }
    }
    for (let i = 0; i < normals.length; i += 3) {
      const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      for (let axis = 0; axis < 3; axis += 1) normals[i + axis] /= length;
    }
    return normals;
  }

  function buffer(type, data) {
    const result = gl.createBuffer();
    gl.bindBuffer(type, result);
    gl.bufferData(type, data, gl.STATIC_DRAW);
    return result;
  }

  let program;
  let objects;
  let position;
  let normal;
  let uniforms;
  function initialize() {
    program = buildProgram();
    position = gl.getAttribLocation(program, 'aPosition');
    normal = gl.getAttribLocation(program, 'aNormal');
    uniforms = Object.fromEntries(
      ['uColor', 'uRight', 'uUp', 'uCamera', 'uScale'].map(name => [name, gl.getUniformLocation(program, name)])
    );
    objects = meshes.map(({ vertices, indices, color }) => ({
      position: buffer(gl.ARRAY_BUFFER, new Float32Array(vertices)),
      normal: buffer(gl.ARRAY_BUFFER, vertexNormals(vertices, indices)),
      indices: buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices)),
      color: [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16) / 255),
      count: indices.length,
    }));
    gl.useProgram(program);
    gl.enableVertexAttribArray(position);
    gl.enableVertexAttribArray(normal);
    gl.enable(gl.DEPTH_TEST);
  }

  function draw() {
    frame = 0;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * scale));
    const height = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    let moving = false;
    pose = pose.map((value, index) => {
      const delta = target[index] - value;
      if (reducedMotion.matches || drag || Math.abs(delta) < 0.001) return target[index];
      moving = true;
      return value + delta * 0.18;
    });
    const [azimuth, elevation, zoom] = pose;
    const sx = Math.sin(azimuth);
    const cx = Math.cos(azimuth);
    const sy = Math.sin(elevation);
    const cy = Math.cos(elevation);
    const fit = zoom * Math.min(width / 13.1, height / 9.1);
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(uniforms.uRight, -cx, 0, -sx);
    gl.uniform3f(uniforms.uUp, -sx * sy, cy, cx * sy);
    gl.uniform3f(uniforms.uCamera, sx * cy, sy, -cx * cy);
    gl.uniform2f(uniforms.uScale, fit / width, fit / height);
    for (const object of objects) {
      gl.bindBuffer(gl.ARRAY_BUFFER, object.position);
      gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, object.normal);
      gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, object.indices);
      gl.uniform3fv(uniforms.uColor, object.color);
      gl.drawElements(gl.TRIANGLES, object.count, gl.UNSIGNED_SHORT, 0);
    }
    if (moving) requestDraw();
  }

  function requestDraw() {
    if (!frame && !gl.isContextLost()) frame = requestAnimationFrame(draw);
  }

  function selectStep(index) {
    if (index === activeStep) return;
    activeStep = index;
    const view = tourViews[index];
    marker.textContent = view.title;
    target = [...view.camera];
    requestDraw();
  }

  function scrollTour() {
    if (mode !== 'tour' || gl.isContextLost()) return;
    const tourDistance = viewer.offsetHeight - tourContent.offsetHeight;
    const stickyTop = parseFloat(getComputedStyle(tourContent).top);
    const traveled = stickyTop - viewer.getBoundingClientRect().top;
    const progress = Math.max(0, Math.min(traveled / tourDistance, 1));
    const index = Math.min(Math.floor(progress * tourViews.length), tourViews.length - 1);
    selectStep(index);
  }

  function updateMissionAnchor() {
    // Keep fragment navigation attached to the mission's position after the sticky tour.
    const offset = mission.getBoundingClientRect().top - tourContent.getBoundingClientRect().top;
    viewer.style.setProperty('--airframe-mission-offset', `${offset}px`);
  }

  function setMode(next) {
    if (gl.isContextLost()) return;
    mode = next;
    viewer.dataset.mode = mode;
    tourButton.setAttribute('aria-pressed', String(mode === 'tour'));
    orbitButton.setAttribute('aria-pressed', String(mode === 'orbit'));
    resetButton.hidden = mode !== 'orbit';
    zoomButtons.forEach(button => { button.hidden = mode !== 'orbit'; });
    canvas.tabIndex = mode === 'orbit' ? 0 : -1;
    activeStep = -1;
    if (mode === 'tour') {
      help.hidden = true;
      scrollTour();
    } else {
      marker.textContent = 'Free orbit';
      help.textContent = 'Drag or use arrow keys to rotate. Use + and − to zoom.';
      help.hidden = false;
      requestDraw();
    }
  }

  function rotate(dx, dy) {
    target[0] += dx;
    target[1] = Math.min(1.48, Math.max(-1.48, target[1] + dy));
    requestDraw();
  }

  function zoom(factor) {
    target[2] = Math.min(2.65, Math.max(0.65, target[2] * factor));
    requestDraw();
  }

  try {
    initialize();
  } catch (error) {
    console.warn('Unable to initialize Indrajal viewer', error);
    return;
  }

  viewer.classList.add('has-3d');
  controls.hidden = false;
  help.hidden = false;
  canvas.hidden = false;
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    viewer.classList.remove('has-3d');
    controls.hidden = true;
    help.hidden = true;
    canvas.hidden = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    initialize();
    viewer.classList.add('has-3d');
    controls.hidden = false;
    help.hidden = false;
    canvas.hidden = false;
    requestDraw();
    setMode(mode);
  });

  tourButton.addEventListener('click', () => setMode('tour'));
  orbitButton.addEventListener('click', () => {
    setMode('orbit');
    panel.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    canvas.focus({ preventScroll: true });
  });
  resetButton.addEventListener('click', () => {
    target = [...home];
    requestDraw();
  });
  zoomButtons.forEach(button => {
    button.addEventListener('click', () => zoom(button.dataset.zoom === 'in' ? 1.18 : 1 / 1.18));
  });

  canvas.addEventListener('pointerdown', event => {
    if (mode !== 'orbit' || drag || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    rotate((event.clientX - drag.x) * 0.008, (event.clientY - drag.y) * 0.008);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (drag && drag.id === event.pointerId) drag = null;
  });
  canvas.addEventListener('wheel', event => {
    if (mode !== 'orbit' || event.ctrlKey) return;
    event.preventDefault();
    zoom(event.deltaY < 0 ? 1.1 : 1 / 1.1);
  }, { passive: false });
  canvas.addEventListener('keydown', event => {
    if (mode !== 'orbit' || event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case 'ArrowLeft': rotate(-0.14, 0); break;
      case 'ArrowRight': rotate(0.14, 0); break;
      case 'ArrowUp': rotate(0, -0.12); break;
      case 'ArrowDown': rotate(0, 0.12); break;
      case '+':
      case '=': zoom(1.18); break;
      case '-': zoom(1 / 1.18); break;
      case 'Home': target = [...home]; requestDraw(); break;
      default: return;
    }
    event.preventDefault();
  });

  window.addEventListener('scroll', scrollTour, { passive: true });
  new ResizeObserver(() => {
    updateMissionAnchor();
    scrollTour();
    requestDraw();
  }).observe(panel);
  setMode('tour');
  updateMissionAnchor();
  missionAnchor.id = mission.id;
  mission.removeAttribute('id');
})();
