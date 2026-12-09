'use client';
import { useEffect, useRef } from 'react';
import type * as T from 'three';

/**
 * Procedural 3D model of a 360 video booth: LED-rimmed platform, orbiting arm with phone, banner stand.
 * It is a stylised model built in code, NOT a scan or render of the client's actual equipment.
 */
export default function BoothScene({ onFail, still }: { onFail: () => void; still: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let stop = () => {}; let dead = false;
    (async () => {
      let THREE: typeof T; let OrbitControls: typeof import('three/examples/jsm/controls/OrbitControls.js').OrbitControls;
      try { THREE = await import('three'); ({ OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js')); } catch { onFail(); return; }
      if (dead) return;
      let renderer: T.WebGLRenderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { onFail(); return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.appendChild(renderer.domElement);
      renderer.domElement.setAttribute('aria-hidden', 'true');
      renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
      camera.position.set(6.2, 3.6, 7.4);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 1.05, 0); controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true;
      controls.minPolarAngle = 0.9; controls.maxPolarAngle = 1.52; controls.autoRotate = !still; controls.autoRotateSpeed = 0.9;
      controls.addEventListener('start', () => { renderer.domElement.style.cursor = 'grabbing'; controls.autoRotate = false; });
      controls.addEventListener('end', () => { renderer.domElement.style.cursor = 'grab'; });

      // lights
      scene.add(new THREE.HemisphereLight(0x8c78ff, 0x120a1c, 0.7));
      const key = new THREE.SpotLight(0xffe2a8, 90, 0, 0.55, 0.6, 1.4); key.position.set(3, 9, 4); key.target.position.set(0, 0.4, 0); scene.add(key, key.target);
      const rim = new THREE.PointLight(0xb040ff, 30, 16, 1.6); rim.position.set(-5, 2.5, -3); scene.add(rim);
      const fill = new THREE.PointLight(0xffc34d, 12, 14, 1.8); fill.position.set(5, 1.2, -4); scene.add(fill);

      // canvas textures
      const tex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
      };
      const goldGrad = (c: CanvasRenderingContext2D, w: number) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#a9741a'); g.addColorStop(.45, '#f6dd93'); g.addColorStop(1, '#d9a63b'); return g; };
      const deckTex = tex(1024, 1024, (c) => {
        const g = c.createRadialGradient(512, 512, 40, 512, 512, 512); g.addColorStop(0, '#fbf7ee'); g.addColorStop(1, '#d9d3c6'); c.fillStyle = g; c.fillRect(0, 0, 1024, 1024);
        c.strokeStyle = goldGrad(c, 1024); c.lineWidth = 10; c.beginPath(); c.arc(512, 512, 470, 0, 7); c.stroke();
        c.lineWidth = 3; c.beginPath(); c.arc(512, 512, 440, 0, 7); c.stroke();
        c.fillStyle = goldGrad(c, 1024); c.textAlign = 'center'; c.font = '600 250px "Bricolage Grotesque Variable", Arial Black, sans-serif'; c.fillText('360°', 512, 560);
        c.fillStyle = '#16101f'; c.font = '700 54px Arial, sans-serif'; (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '18px'; c.fillText('CAPTURES', 512, 650);
      });
      const bannerTex = tex(512, 1536, (c) => {
        c.fillStyle = '#0b0710'; c.fillRect(0, 0, 512, 1536);
        c.strokeStyle = goldGrad(c, 512); c.lineWidth = 6; c.strokeRect(24, 24, 464, 1488);
        c.fillStyle = goldGrad(c, 512); c.textAlign = 'center'; c.font = '300 170px "Bricolage Grotesque Variable", Arial, sans-serif'; c.fillText('360°', 256, 330);
        c.fillStyle = '#f4efe6'; c.font = '700 66px Arial, sans-serif'; (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '12px'; c.fillText('CAPTURES', 256, 420);
        c.fillStyle = goldGrad(c, 512); c.font = 'italic 70px Georgia, serif'; (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px'; c.fillText('& Events', 256, 500);
      });

      deckTex.center.set(0.5, 0.5); deckTex.rotation = Math.PI / 2;
      const black = new THREE.MeshPhysicalMaterial({ color: 0x0d0a12, metalness: 0.7, roughness: 0.28, clearcoat: 0.6 });
      const rig = new THREE.Group(); scene.add(rig);

      // platform
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.06, 0.26, 128), black); base.position.y = 0.13; rig.add(base);
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.86, 1.86, 0.05, 128), [new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.5 }), new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.5 })]);
      deck.position.y = 0.285; rig.add(deck);
      // LED rim (instanced emissive beads whose hue travels around the platform)
      const N = 96; const bead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 12, 12), new THREE.MeshBasicMaterial({ toneMapped: false }), N);
      const m4 = new THREE.Matrix4(); const col = new THREE.Color();
      for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; m4.setPosition(Math.cos(a) * 2.04, 0.15, Math.sin(a) * 2.04); bead.setMatrixAt(i, m4); }
      rig.add(bead);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.09, 8, 128), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, toneMapped: false })); glow.rotation.x = Math.PI / 2; glow.position.y = 0.15; rig.add(glow);

      // orbiting arm (pole at the platform edge, boom over the deck, phone looking at the centre)
      const arm = new THREE.Group(); rig.add(arm);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.5, 0.14), black); post.position.set(2.32, 1.3, 0); arm.add(post);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.3), black); foot.position.set(2.22, 0.08, 0); arm.add(foot);
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.07, 0.1), black); boom.position.set(2.0, 2.52, 0); arm.add(boom);
      const phone = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.3), [black, black, black, black, new THREE.MeshBasicMaterial({ color: 0x1b1330 }), black]);
      phone.position.set(1.58, 2.3, 0); arm.add(phone);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 24), new THREE.MeshBasicMaterial({ color: 0x9b6cff, toneMapped: false })); lens.rotation.z = Math.PI / 2; lens.position.set(1.55, 2.44, 0.07); arm.add(lens);
      const light = new THREE.PointLight(0xffe9c0, 6, 7, 1.7); light.position.set(1.5, 2.3, 0); arm.add(light);

      // banner stand
      const banner = new THREE.Group(); banner.position.set(-3.7, 0, -2.4); banner.rotation.y = 0.6; scene.add(banner);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.85, 0.06), [black, black, black, black, new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.55, metalness: 0.15 }), black]); panel.position.y = 1.55; banner.add(panel);
      const bfoot = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.5), black); bfoot.position.y = 0.05; banner.add(bfoot);

      // floor glow
      const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d')!;
      const gg = gx.createRadialGradient(128, 128, 10, 128, 128, 128); gg.addColorStop(0, 'rgba(140,90,255,.6)'); gg.addColorStop(.35, 'rgba(120,60,220,.16)'); gg.addColorStop(.7, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 256, 256);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.005; scene.add(floor);

      const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.9 ? 44 : 32; camera.updateProjectionMatrix(); };
      size(); const ro = new ResizeObserver(size); ro.observe(el);
      let visible = true; const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 }); io.observe(el);

      const paint = (t: number) => {
        for (let i = 0; i < N; i++) { col.setHSL((i / N + t * 0.06) % 1, 0.95, 0.58); bead.setColorAt(i, col); }
        if (bead.instanceColor) bead.instanceColor.needsUpdate = true;
      };
      paint(0);
      let raf = 0; const clock = new THREE.Clock();
      const frame = () => {
        raf = requestAnimationFrame(frame);
        if (!visible || document.hidden) return;
        const t = clock.getElapsedTime();
        if (!still) { arm.rotation.y = -t * 0.55; paint(t); }
        controls.update(); renderer.render(scene, camera);
      };
      if (still) { arm.rotation.y = -0.9; renderer.render(scene, camera); controls.addEventListener('change', () => renderer.render(scene, camera)); } else frame();
      if (still) { raf = 0; }

      stop = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose();
        scene.traverse((o) => { const m = o as T.Mesh; if (m.geometry) m.geometry.dispose(); const mat = m.material as T.Material | T.Material[] | undefined; if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose()); });
        renderer.dispose(); renderer.domElement.remove();
      };
    })();
    return () => { dead = true; stop(); };
  }, [onFail, still]);
  return <div ref={host} style={{ position: 'absolute', inset: 0 }} />;
}
