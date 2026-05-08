import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import './PlasmaSphere.css';

const noiseFunctions = `
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
  float snoise(vec3 v){
    const vec2 C=vec2(1.0/6.0,1.0/3.0);
    const vec4 D=vec4(0.0,0.5,1.0,2.0);
    vec3 i=floor(v+dot(v,C.yyy));
    vec3 x0=v-i+dot(i,C.xxx);
    vec3 g=step(x0.yzx,x0.xyz);
    vec3 l=1.0-g;
    vec3 i1=min(g.xyz,l.zxy);
    vec3 i2=max(g.xyz,l.zxy);
    vec3 x0_1=x0-i1+C.xxx;
    vec3 x2=x0-i2+C.yyy;
    vec3 x3=x0-D.yyy;
    i=mod289(i);
    vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
    float n_=0.142857142857;
    vec3 ns=n_*D.wyz-D.xzx;
    vec4 j=p-49.0*floor(p*ns.z*ns.z);
    vec4 x_=floor(j*ns.z);
    vec4 y_=floor(j-7.0*x_);
    vec4 x=x_*ns.x+ns.yyyy;
    vec4 y=y_*ns.x+ns.yyyy;
    vec4 h=1.0-abs(x)-abs(y);
    vec4 b0=vec4(x.xy,y.xy);
    vec4 b1=vec4(x.zw,y.zw);
    vec4 s0=floor(b0)*2.0+1.0;
    vec4 s1=floor(b1)*2.0+1.0;
    vec4 sh=-step(h,vec4(0.0));
    vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
    vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
    vec3 p0=vec3(a0.xy,h.x);
    vec3 p1=vec3(a0.zw,h.y);
    vec3 p2=vec3(a1.xy,h.z);
    vec3 p3=vec3(a1.zw,h.w);
    vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
    p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
    vec4 m=max(0.6-vec4(dot(x0,x0),dot(x0_1,x0_1),dot(x2,x2),dot(x3,x3)),0.0);
    m=m*m;
    return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x0_1),dot(p2,x2),dot(p3,x3)));
  }
  float fbm(vec3 p){
    float total=0.0,amplitude=0.5,frequency=1.0;
    for(int i=0;i<3;i++){total+=snoise(p*frequency)*amplitude;amplitude*=0.5;frequency*=2.0;}
    return total;
  }
`;

const PlasmaSphere = ({ voiceLevel, params, onWheelSize }) => {
  const mountRef = useRef(null);
  const animationFrameRef = useRef(null);
  const pulseTime = useRef(0);
  const lerpVoice = useRef(0);

  const voiceLevelRef = useRef(voiceLevel);
  const paramsRef = useRef(params);
  const onWheelSizeRef = useRef(onWheelSize);

  voiceLevelRef.current = voiceLevel || 0;
  paramsRef.current = params || { color: '#00e5ff', size: 0.8 };
  onWheelSizeRef.current = onWheelSize;

  const plasmaMatRef = useRef(null);
  const shellVoiceMatRef = useRef(null);
  const shellFrontMatRef = useRef(null);
  const pMatRef = useRef(null);
  const mainGroupRef = useRef(null);
  const plasmaMeshRef = useRef(null);

  useEffect(() => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 2.4;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    mountRef.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableRotate = true;
    controls.enableZoom = false;
    controls.minDistance = 1.0;
    controls.maxDistance = 20;

    const handleWheel = (e) => {
      e.preventDefault();
      if (onWheelSizeRef.current) onWheelSizeRef.current(e.deltaY);
    };
    renderer.domElement.addEventListener('wheel', handleWheel, { passive: false });

    const mainGroup = new THREE.Group();
    mainGroupRef.current = mainGroup;
    scene.add(mainGroup);

    const pointLight = new THREE.PointLight(0x0088ff, 2.0, 10);
    mainGroup.add(pointLight);

    const shellGeo = new THREE.SphereGeometry(1.0, 64, 64);
    const shellVS = `
      varying vec3 vNormal, vViewPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvp = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvp.xyz;
        gl_Position = projectionMatrix * mvp;
      }
    `;
    const shellFS = `
      varying vec3 vNormal, vViewPosition;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        float fresnel = pow(1.0 - dot(normalize(vNormal), normalize(vViewPosition)), 2.5);
        gl_FragColor = vec4(uColor, fresnel * uOpacity);
      }
    `;

    const shellBackMat = new THREE.ShaderMaterial({
      vertexShader: shellVS, fragmentShader: shellFS,
      uniforms: { uColor: { value: new THREE.Color(0x000055) }, uOpacity: { value: 0.3 } },
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false
    });
    const shellFrontMat = new THREE.ShaderMaterial({
      vertexShader: shellVS, fragmentShader: shellFS,
      uniforms: {
        uColor: { value: new THREE.Color(paramsRef.current.color) },
        uOpacity: { value: 0.41 }
      },
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.FrontSide, depthWrite: false
    });
    shellFrontMatRef.current = shellFrontMat;
    mainGroup.add(new THREE.Mesh(shellGeo, shellBackMat));
    mainGroup.add(new THREE.Mesh(shellGeo, shellFrontMat));

    const shellVoiceVS = `
      uniform float uVoice;
      varying vec3 vNormal, vViewPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        float scale = 1.0 + uVoice * 0.15;
        vec4 mvp = modelViewMatrix * vec4(position * scale, 1.0);
        vViewPosition = -mvp.xyz;
        gl_Position = projectionMatrix * mvp;
      }
    `;
    const shellVoiceFS = `
      varying vec3 vNormal, vViewPosition;
      uniform vec3 uColor;
      uniform float uOpacity, uVoice;
      void main() {
        float fresnel = pow(1.0 - dot(normalize(vNormal), normalize(vViewPosition)), 2.0);
        float boost = 1.0 + uVoice * 3.0;
        gl_FragColor = vec4(uColor * boost, fresnel * uOpacity * (1.0 + uVoice * 1.0));
      }
    `;
    const shellVoiceMat = new THREE.ShaderMaterial({
      vertexShader: shellVoiceVS, fragmentShader: shellVoiceFS,
      uniforms: {
        uColor: { value: new THREE.Color(paramsRef.current.color) },
        uOpacity: { value: 0.51 },
        uVoice: { value: 0.0 }
      },
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.FrontSide, depthWrite: false
    });
    shellVoiceMatRef.current = shellVoiceMat;
    mainGroup.add(new THREE.Mesh(shellGeo, shellVoiceMat));

    const plasmaGeo = new THREE.SphereGeometry(0.998, 128, 128);
    const plasmaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime:        { value: 0 },
        uScale:       { value: 0.2 },
        uBrightness:  { value: 1.31 },
        uThreshold:   { value: 0.09 },
        uColorDeep:   { value: new THREE.Color(0x001433) },
        uColorMid:    { value: new THREE.Color(paramsRef.current.color) },
        uColorBright: { value: new THREE.Color(0x00ffe1) },
        uVoice:       { value: 0.0 },
        uPulse:       { value: 0.0 }
      },
      vertexShader: `
        uniform float uVoice, uPulse;
        varying vec3 vPosition, vNormal, vViewPosition;
        ${noiseFunctions}
        void main() {
          vPosition = position;
          vec3 displaced = position;
          float noiseVal = snoise(position * 3.0 + uPulse * 0.5);
          displaced += normal * (uVoice * 0.18 * noiseVal + uVoice * 0.08);
          vNormal = normalize(normalMatrix * normal);
          vec4 mvp = modelViewMatrix * vec4(displaced, 1.0);
          vViewPosition = -mvp.xyz;
          gl_Position = projectionMatrix * mvp;
        }
      `,
      fragmentShader: `
        uniform float uTime, uScale, uBrightness, uThreshold, uVoice, uPulse;
        uniform vec3 uColorDeep, uColorMid, uColorBright;
        varying vec3 vPosition, vNormal, vViewPosition;
        ${noiseFunctions}
        void main() {
          vec3 p = vPosition * uScale;
          float speed = 1.0 + uVoice * 5.0;
          vec3 q = vec3(
            fbm(p + vec3(0.0,  uTime * 0.05 * speed, 0.0)),
            fbm(p + vec3(5.2,  1.3, 2.8) + uTime * 0.05 * speed),
            fbm(p + vec3(2.2,  8.4, 0.5) - uTime * 0.02 * speed)
          );
          float density   = fbm(p + 2.0 * q);
          float t         = (density + 0.4) * 0.8;
          float voidMod   = uThreshold * (1.0 - uVoice * 0.7);
          float alpha     = smoothstep(voidMod, 0.7, t);
          float brightBoost = uBrightness * (1.0 + uVoice * 2.5);
          vec3 cWhite = vec3(1.0);
          vec3 color  = mix(uColorDeep,  uColorMid,    smoothstep(voidMod, 0.5, t));
          color        = mix(color,       uColorBright, smoothstep(0.5, 0.8, t));
          color        = mix(color,       cWhite,       smoothstep(0.8, 1.0, t));
          float facing     = dot(normalize(vNormal), normalize(vViewPosition));
          float depthFactor = (facing + 1.0) * 0.5;
          float finalAlpha  = alpha * (0.02 + 0.98 * depthFactor);
          gl_FragColor = vec4(color * brightBoost, finalAlpha);
        }
      `,
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    });
    plasmaMatRef.current = plasmaMat;
    const plasmaMesh = new THREE.Mesh(plasmaGeo, plasmaMat);
    plasmaMeshRef.current = plasmaMesh;
    mainGroup.add(plasmaMesh);

    const pCount = 600;
    const pPos = new Float32Array(pCount * 3);
    const pSizes = new Float32Array(pCount);
    for (let i = 0; i < pCount; i++) {
      const r = 0.95 * Math.cbrt(Math.random());
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pPos[i*3] = r * Math.sin(phi) * Math.cos(theta);
      pPos[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
      pPos[i*3+2] = r * Math.cos(phi);
      pSizes[i] = Math.random();
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSizes, 1));
    const pMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xffffff) }, uVoice: { value: 0.0 } },
      vertexShader: `
        uniform float uTime, uVoice;
        attribute float aSize;
        varying float vAlpha;
        void main() {
          vec3 pos = position;
          float vf = uVoice * 0.15;
          pos.y += sin(uTime * 0.2 + pos.x) * (0.02 + vf);
          pos.x += cos(uTime * 0.15 + pos.z) * (0.02 + vf);
          vec4 mvp = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvp;
          float baseSize = (8.0 * aSize + 4.0) * (1.0 + uVoice * 3.0);
          gl_PointSize = baseSize * (1.0 / -mvp.z);
          vAlpha = (0.8 + 0.2 * sin(uTime + aSize * 10.0)) * (1.0 + uVoice * 1.2);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          if (length(uv) > 0.5) discard;
          float glow = pow(1.0 - (length(uv) * 2.0), 1.8);
          gl_FragColor = vec4(uColor, glow * vAlpha);
        }
      `,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    });
    pMatRef.current = pMat;
    mainGroup.add(new THREE.Points(pGeo, pMat));

    let elapsed = 0;
    let lastTime = performance.now();

    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);

      const now = performance.now();
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      elapsed += delta;

      const targetV = Math.min(voiceLevelRef.current * 5.0, 1.0);
      lerpVoice.current += (targetV - lerpVoice.current) * 0.15;
      const vLevel = lerpVoice.current;

      const p = paramsRef.current;
      pulseTime.current += vLevel * 0.4;

      if (plasmaMatRef.current) {
        plasmaMatRef.current.uniforms.uTime.value = elapsed * 1.2;
        plasmaMatRef.current.uniforms.uVoice.value = vLevel;
        plasmaMatRef.current.uniforms.uPulse.value = pulseTime.current;
        plasmaMatRef.current.uniforms.uColorMid.value.set(p.color);
        plasmaMatRef.current.uniforms.uColorBright.value.set(p.color).multiplyScalar(1.5);
      }
      if (shellVoiceMatRef.current) {
        shellVoiceMatRef.current.uniforms.uVoice.value = vLevel;
        shellVoiceMatRef.current.uniforms.uColor.value.set(p.color);
      }
      if (shellFrontMatRef.current) {
        shellFrontMatRef.current.uniforms.uColor.value.set(p.color);
      }
      if (pMatRef.current) {
        pMatRef.current.uniforms.uTime.value = elapsed;
        pMatRef.current.uniforms.uVoice.value = vLevel;
      }

      const rotBoost = 1.0 + vLevel * 4.0;
      if (plasmaMeshRef.current) plasmaMeshRef.current.rotation.y = elapsed * 0.08 * rotBoost;
      if (mainGroupRef.current) {
        mainGroupRef.current.rotation.x += 0.002 * rotBoost;
        mainGroupRef.current.rotation.y += 0.005 * rotBoost;
        const targetScale = p.size + vLevel * 0.15;
        const currentScale = mainGroupRef.current.scale.x;
        mainGroupRef.current.scale.setScalar(currentScale + (targetScale - currentScale) * 0.08);
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    const currentMount = mountRef.current;

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      cancelAnimationFrame(animationFrameRef.current);
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
      renderer.dispose();
      shellGeo.dispose(); plasmaGeo.dispose(); pGeo.dispose();
      shellBackMat.dispose(); shellFrontMat.dispose();
      shellVoiceMat.dispose(); plasmaMat.dispose(); pMat.dispose();
    };
  }, []);

  return <div ref={mountRef} className="plasma-container" />;
};

export default PlasmaSphere;
