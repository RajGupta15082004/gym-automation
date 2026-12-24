import { useEffect, useMemo, useState, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { Vector2 } from 'three';
import { useOnScreen } from '../motion.jsx';

const vertex = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// Gym photo bent by a noise field and by the pointer, lit from below by molten heat
const fragment = `
precision highp float; varying vec2 vUv;
uniform float t, force; uniform vec2 res, mouse, vel, img; uniform sampler2D map;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p=p*2.03+11.7; a*=.5; } return v; }
void main(){
  float ar = res.x/res.y; vec2 p = vec2(vUv.x*ar, vUv.y), m = vec2(mouse.x*ar, mouse.y);
  float d = distance(p, m), lens = exp(-d*d*9.);
  vec2 wave = vec2(sin(d*34. - t*5.), cos(d*34. - t*5.)) * lens * (.006 + force*.05);
  vec2 push = wave - vel*lens*.35;
  vec2 q = p*1.7 + push*5.;
  float w = fbm(q + vec2(0., -t*.12)), f = fbm(q + w*2.2 + vec2(t*.05, -t*.2));
  vec2 s = vec2(min(ar/(img.x/img.y),1.), min((img.x/img.y)/ar,1.));
  vec2 uv = (vUv-.5)*s*.94 + .5 + push + (vec2(f,w)-.5)*.02;
  float r = texture2D(map, uv + push*.35).r, g = texture2D(map, uv).g, b = texture2D(map, uv - push*.35).b;
  float lum = dot(vec3(r,g,b), vec3(.3,.6,.1));
  float glow = smoothstep(1.15, .0, distance(p, vec2(ar*.6,.28))) ;
  float heat = smoothstep(.36,.86,f) * (glow*1.25 + lens*.5);
  vec3 col = vec3(.043,.035,.031) + vec3(lum)*vec3(.34,.24,.2)*.55;
  col += mix(vec3(.45,.05,.01), vec3(1.,.36,.12), heat) * heat * 1.25;
  col += vec3(.5,.09,.02)*glow*.42;
  col *= smoothstep(0., .2, vUv.y)*.65+.35;
  gl_FragColor = vec4(col, 1.);
}`;

function Plane() {
  const map = useTexture('/img/f1.webp');
  const { size } = useThree();
  const target = useRef(new Vector2(0.6, 0.5));
  const mat = useRef(null);
  const uniforms = useMemo(() => ({ t: { value: 0 }, force: { value: 0 }, res: { value: new Vector2(1, 1) }, mouse: { value: new Vector2(0.6, 0.5) }, vel: { value: new Vector2() }, img: { value: new Vector2(1200, 900) }, map: { value: map } }), [map]);
  useEffect(() => {
    const f = (e) => target.current.set(e.clientX / innerWidth, 1 - e.clientY / innerHeight);
    addEventListener('pointermove', f, { passive: true });
    return () => removeEventListener('pointermove', f);
  }, []);
  useFrame((_, dt) => {
    const u = mat.current.uniforms, k = Math.min(1, dt * 5);
    u.t.value += Math.min(dt, 0.05);
    u.res.value.set(size.width, size.height);
    const dx = target.current.x - u.mouse.value.x, dy = target.current.y - u.mouse.value.y;
    u.mouse.value.x += dx * k; u.mouse.value.y += dy * k;
    u.vel.value.set(dx, dy);
    u.force.value += (Math.min(1, Math.hypot(dx, dy) * 3) - u.force.value) * k;
  });
  return <mesh frustumCulled={false}><planeGeometry args={[2, 2]} /><shaderMaterial ref={mat} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} depthTest={false} /></mesh>;
}

export default function HeroCanvas() {
  const [on, setOn] = useState(true);
  const box = useOnScreen(setOn);
  return <div ref={box} className="absolute inset-0"><Canvas flat linear dpr={[0.75, 1.25]} frameloop={on ? 'always' : 'never'} gl={{ antialias: false, powerPreference: 'high-performance' }}><Plane /></Canvas></div>;
}
