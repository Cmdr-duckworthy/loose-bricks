// The light: the hours of the day, and a sky in five flat bands of colour, like painted card behind a model. Far things take the colour of the card behind them.
// "Up" turns as you drive round a planet, and each planet mixes in its own sky.
import * as T from 'three'

const { smoothstep, lerp } = T.MathUtils, rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255)
// Each hour: the sky low, middle and top, distant air, the light on clouds. Then sunlight and skylight
const LOOKS = {
  day: { sky: [0xdcedef, 0x9dcfe6, 0x55a5d3, 0xc3dfe8, 0xffffff], light: [0xfff4e2, 3.6, 0xcfe0ea, 0x8d9088, 2.2], dark: 0 },
  evening: { sky: [0xf6dca0, 0xb4cfc6, 0x5f97b0, 0xd9d6b4, 0xfbecc8], light: [0xffd9a0, 3.3, 0xbccbd0, 0x8a7a62, 2.1], dark: .15 },
  night: { sky: [0x2f5f7a, 0x1d4059, 0x11283c, 0x24495f, 0x5d8299], light: [0xa9c6ee, 1.2, 0x7fa0c4, 0x34485a, 1.4], dark: 1 },
  morning: { sky: [0xf5ead2, 0xc0dde2, 0x7ab5d0, 0xd8e4dc, 0xfff6e4], light: [0xffe6cc, 3, 0xc4d6de, 0x84867e, 2.1], dark: .1 }
}
const DAY = 720, TIMES = [[0, 'day', .5, -.6], [330, 'day', .4, -.6], [400, 'evening', .16, -.4], [440, 'evening', .05, -.1], [490, 'night', -.4, .24], [610, 'night', -.4, .34], [660, 'morning', .14, .05], [DAY, 'day', .5, -.6]] // when, look, height of the sun and of the moon
export const clock = { t: 20, dark: 0 }

const now = new Float32Array(27) // what every shader reads: the five colours above, the way to the sun, to the moon, up, and [how dark, how far out in space, how far the horizon dips]
for (const s of Object.values(T.ShaderLib)) if (s.uniforms.fogColor) s.uniforms.sky = { value: now }
export const skyNow = { value: now }
const SKY = `
uniform vec3 sky[9];
vec3 flatten(vec3 d){return normalize(d-sky[7]*dot(d,sky[7])+1e-5);}
vec3 skyCol(vec3 d){
  float e=dot(d,sky[7])+sky[8].z;
  return pow(e<.05?sky[0]:e<.13?mix(sky[0],sky[1],.5):e<.27?sky[1]:e<.5?mix(sky[1],sky[2],.5):sky[2],vec3(2.2));
}`
// Far things melt into the sky that is behind them, not into one flat colour
Object.assign(T.ShaderChunk, {
  fog_pars_vertex: '#ifdef USE_FOG\nvarying vec3 vFogP;\n#endif', fog_vertex: '#ifdef USE_FOG\nvFogP=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif',
  fog_pars_fragment: `#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogNear,fogFar;varying vec3 vFogP;${SKY}\n#endif`,
  fog_fragment: `#ifdef USE_FOG
  float fogD=length(vFogP),thin=1.-sky[8].y;gl_FragColor.rgb=mix(gl_FragColor.rgb,pow(sky[3],vec3(2.2)),smoothstep(fogNear*.5,fogFar*.7,fogD)*.35*thin);
  if(fogD>fogNear)gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(vFogP/fogD),smoothstep(fogNear,fogFar,fogD)); // what is close by need not know the sky\n#endif`
})

const time = { value: 0 }, white = { value: 0 }
export const heaven = new T.Mesh(new T.SphereGeometry(4000, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { sky: skyNow, time, white }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
  fragmentShader: `varying vec3 d;uniform float time,white;${SKY}
  float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  vec2 disc(vec3 n,vec3 to,float r){ // the sun and the moon are built from round-edged rows of bricks: [is there one here, how lit its stud is]
    if(dot(n,to)<.9)return vec2(0.);vec3 a=normalize(cross(sky[7],to)),b=cross(to,a);vec2 q=vec2(dot(n,a),dot(n,b))/r*7.,c=floor(q)+.5,f=fract(q)-.5;float l=length(f);
    return vec2(step(length(c),7.),.93+.07*smoothstep(.34,.3,l)-.1*smoothstep(.3,.36,l)*smoothstep(.44,.36,l)*step(f.y,.1)-.05*step(.46,max(abs(f.x),abs(f.y))));}
  void main(){
    vec3 n=normalize(d),up=sky[7],c=skyCol(n);float e=dot(n,up)+sky[8].z,out_=sky[8].y,dark=sky[8].x,night=max(dark,out_);
    vec3 deep=mix(vec3(.006,.014,.026),vec3(.012,.045,.07),smoothstep(-.6,.8,n.x*.6+n.y*.5));c=mix(c,deep,out_);
    vec3 g=floor(n*130.),f=fract(n*130.)-.5;float r=h(g);c+=step(.988,r)*smoothstep(.32,.1,length(f))*(.45+.55*fract(r*91.))*vec3(1.,.95,.85)*night*mix(smoothstep(.05,.3,e),1.,out_);
    float set=smoothstep(-.12,.02,dot(sky[5],up)+sky[8].z);vec2 S=disc(n,sky[5],.075),M=disc(n,sky[6],.06);
    if(M.x>0.&&out_<.5)c=mix(c,vec3(.82,.86,.9)*M.y*M.y,dark);
    if(S.x>0.)c=mix(c,vec3(1.,.62,.05)*S.y*S.y,set);
    gl_FragColor=vec4(mix(c,vec3(.75,.97,1.),white),2.); // 2 tells painter() that this is sky, and to leave its colour alone
  }` })); heaven.renderOrder = 1; /* after the bricks, so only the sky that shows is worked out */ heaven.frustumCulled = false

const V = () => new T.Vector3(), low = V(), v = V(), tint = new T.Color(), mixed = new T.Color()
const lift = (up, y, out) => out.copy(low).addScaledVector(up, Math.tan(y)).normalize()
// up: which way is out. out: 0 on the ground, 1 in space. look: the planet's own colours. sunDir: where the shadows come from; the sun you see stands lower, on the same side
export function setSky(dt, { up, out, look, sunDir, sun, fill, scene, eye, R, flash }) {
  clock.t = (clock.t + dt) % DAY; time.value += dt; white.value = flash; let i = 0; while (clock.t >= TIMES[i + 1][0]) i++
  const [t0, a, s0, m0] = TIMES[i], [t1, b, s1, m1] = TIMES[i + 1], A = LOOKS[a], B = LOOKS[b], k = smoothstep(clock.t, t0, t1), dark = clock.dark = lerp(A.dark, B.dark, k) * (1 - out), dip = Math.sqrt(1 - Math.min(1, R / eye) ** 2)
  const bright = lerp(1, .3, dark), share = look.home ? 0 : .6; [look.haze, look.haze, look.sky, look.haze, look.cloud].forEach((h, n) => { const hour = rgb(mixed.set(A.sky[n]).lerp(tint.set(B.sky[n]), k).getHex()), own = rgb(h); for (let j = 0; j < 3; j++) now[n * 3 + j] = lerp(hour[j], own[j] * bright, n < 4 ? share : 0) })
  low.copy(sunDir).addScaledVector(up, -sunDir.dot(up)).normalize(); const drop = Math.min(.3, Math.asin(Math.min(1, dip)))
  lift(up, lerp(s0, s1, k) - drop, v).lerp(sunDir, out).normalize().toArray(now, 15); lift(up, lerp(m0, m1, k) - drop, v).toArray(now, 18); up.toArray(now, 21); now[24] = dark; now[25] = out; now[26] = Math.min(.35, dip)
  const [c0, i0, h0, g0, j0] = A.light, [c1, i1, h1, g1, j1] = B.light
  sun.color.set(c0).lerp(mixed.set(c1), k).lerp(mixed.set(0xfff6e6), out); sun.intensity = lerp(lerp(i0, i1, k), 3.6, out); fill.color.set(h0).lerp(mixed.set(h1), k).lerp(mixed.set(0xbcdcff), out); fill.groundColor.set(g0).lerp(mixed.set(g1), k); fill.intensity = lerp(lerp(j0, j1, k), 2, out) * .68; scene.environmentIntensity = .42 * (1 - dark * .6)
}

// The picture is drawn aside first, small, then given Pixel Jet's pixels, brick colours only and a dark line round what stands in front
// The palette: every brick colour in six steps, darker and lighter of itself (reds lighten towards yellow and blues towards ice, or they turn pink and lilac), then the greys and blues that far things fade through
const ink = new T.Color(), RAMP = [0xff5a1f, 0xffc42e, 0x12a08c, 0x1f6fd0, 0x1b7fd6, 0xe23b2e, 0x5fb548, 0x46a83c, 0x2e7f35, 0xe9c469, 0xf2f4f5, 0x4a5560, 0x7a4a26, 0x8d97a3, 0x9fe3f2, 0xf08a24], SHADE = new T.Color(0x101a22), GLOW = new T.Color(0xffffff), WARM = new T.Color(0xffe27a), COOL = new T.Color(0xcdf3f7)
const FAR = [...Object.values(LOOKS).flatMap(l => l.sky), 0xe3e8ea, 0xc9d2d6, 0xaab6bc, 0x87949b, 0x66737a, 0x465259, 0x2c363c, 0x7fb2cc, 0x3f7f9f]
const lut = (() => { const list = FAR.flatMap(h => [h >> 16, h >> 8 & 255, h & 255])
  for (const h of RAMP) for (const k of [-.72, -.48, -.24, 0, .25, .5]) { ink.setHex(h).lerp(k < 0 ? SHADE : ink.r > ink.b * 3 ? WARM : ink.b > ink.r * 1.5 ? COOL : GLOW, Math.abs(k)); const n = ink.getHex(); list.push(n >> 16, n >> 8 & 255, n & 255) }
  const N = 40, px = new Uint8Array(N ** 3 * 4), k = 255 / (N - 1); for (let z = 0, n = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, n += 4) { let best = 1e9, o = 0; for (let i = 0; i < list.length; i += 3) { const r = x * k - list[i], g = y * k - list[i + 1], u = z * k - list[i + 2], m = r * r + 1.6 * g * g + .8 * u * u; if (m < best) { best = m; o = i } } px[n] = list[o]; px[n + 1] = list[o + 1]; px[n + 2] = list[o + 2]; px[n + 3] = 255 }
  const t = new T.Data3DTexture(px, N, N, N); t.needsUpdate = true; return t })()
export function painter(renderer) {
  const target = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(8, 8) }), tile = { value: 0 }, page = new T.Scene(), flat = new T.Camera()
  page.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: target.texture }, z: { value: target.depthTexture }, lut: { value: lut }, tile }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `precision highp sampler3D;uniform sampler2D t,z;uniform sampler3D lut;uniform float tile;
  ivec2 in_(ivec2 p){return clamp(p,ivec2(0),textureSize(t,0)-1);}
  float far(ivec2 p){return .3*9000./(9000.-texelFetch(z,in_(p),0).r*(9000.-.3));}
  float jet(ivec2 p){return step(texelFetch(t,in_(p),0).a,.9);} // machines write alpha .5
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);vec3 c;float line=1.;bool sky;
    if(tile>0.){p=ivec2(gl_FragCoord.xy/tile)*3;sky=texelFetch(t,in_(p+1),0).a>1.5;c=vec3(0.);for(int i=0;i<9;i++)c+=min(texelFetch(t,in_(p+ivec2(i%3,i/3)),0).rgb,2.)/9.;}
    else{vec4 o=texelFetch(t,p,0);c=o.rgb;sky=o.a>1.5;float d=far(p),n=min(min(far(p+ivec2(1,0)),far(p-ivec2(1,0))),min(far(p+ivec2(0,1)),far(p-ivec2(0,1))));
      line=1.-.45*smoothstep(.12,.3,(d-n)/n)*(1.-smoothstep(30.,80.,n));
      if(jet(p)<.5&&jet(p+ivec2(1,0))+jet(p-ivec2(1,0))+jet(p+ivec2(0,1))+jet(p-ivec2(0,1))>0.)line=.12;}
    c*=line;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    c=gl_FragColor.rgb;if(!sky)c=texelFetch(lut,ivec3(clamp(c,0.,1.)*39.+.5),0).rgb;
    if(tile>0.){vec2 f=fract(gl_FragCoord.xy/tile)-.5;float l=length(f),e=1.5/tile;c*=1.+.13*smoothstep(.31+e,.31,l)-.3*smoothstep(.31-e,.33,l)*smoothstep(.47,.36,l)*step(.05,dot(f,vec2(.7,-.7)))+.2*smoothstep(.31-e,.31,l)*smoothstep(.33+e,.33,l)*step(.1,dot(f,vec2(-.7,.7)));c*=1.-.35*step(.5-1./tile,max(abs(f.x),abs(f.y)));}
    gl_FragColor=vec4(c,1.);
  }` }))); page.children[0].frustumCulled = false
  const draw = (scene, camera) => {
    renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(page, flat)
  }
  draw.fit = (w, h, studs) => { // Pixel Jet's size: 360 lines at least, or 360 across on an upright phone. With studs, every three by three pixels become one stud
    const k = h > w ? w / 360 : Math.min(w, h * 16 / 9) / 640, W = Math.round(w / k), H = Math.round(h / k), n = Math.ceil(W / 3), m = Math.ceil(H / 3); tile.value = studs ? 8 : 0
    studs ? target.setSize(n * 3, m * 3) : target.setSize(W, H); studs ? renderer.setSize(n * 8, m * 8, false) : renderer.setSize(W, H, false)
  }
  draw.warm = (scene, camera) => { renderer.setRenderTarget(target); renderer.compile(scene, camera); renderer.setRenderTarget(null) } // build every shader before it is needed, so the first splash or shot does not stutter
  return draw
}
